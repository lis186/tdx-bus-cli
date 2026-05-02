import { Command } from 'commander';
import { CATEGORY_ALIASES, ENDPOINTS, type EndpointDef, type MethodName } from '../services/endpoints.js';
import { TDXApiClient, type ODataOptions } from '../services/api.js';
import { ConfigService } from '../services/config.js';
import { resolveCity } from '../lib/city-resolver.js';
import { formatOutput, type OutputFormat } from '../lib/output-formatter.js';

/**
 * Build a Commander command per TDX Bus category, dispatching to the right
 * TDXApiClient method based on registry metadata.
 *
 * Tree shape:
 *   bus <category-kebab> city <City> [<route>]   [--stream] [-f json|table] [OData...]
 *   bus <category-kebab> intercity [<route>]     [--stream] [-f json|table] [OData...]
 *   bus vehicle                                  (special: no-arg variant exists)
 *
 * `route` maps to {RouteName} for most categories; for S2STravelTime it
 * maps to {RouteID}. The dispatcher picks the correct registry entry based
 * on which placeholders the request actually fills.
 */
export function buildAutoCommands(): Command[] {
  const byCategory = groupBy(ENDPOINTS, (e) => e.category);
  return Object.entries(byCategory).map(([cat, entries]) => buildCategoryCommand(cat, entries));
}

function buildCategoryCommand(category: string, entries: EndpointDef[]): Command {
  const cmd = new Command(toKebab(category));
  cmd.description(`${category} endpoints`);
  const alias = CATEGORY_ALIASES[category];
  if (alias) cmd.alias(alias);

  const cityEntries = entries.filter((e) => e.hasCity);
  const intercityEntries = entries.filter((e) => !e.hasCity && e.scope === 'InterCityBus');
  const bothEntries = entries.filter((e) => e.scope === 'Both');
  const hasStreaming = entries.some((e) => e.streaming);
  const hasRouteParam = entries.some((e) => e.hasRouteName || e.hasRouteId);

  if (cityEntries.length > 0) {
    const sub = cmd
      .command('city <city>' + (hasRouteParam ? ' [route]' : ''))
      .description('Query a specific city');
    if (hasStreaming) sub.option('--stream', 'use Streaming endpoint variant');
    addODataFlags(sub);
    sub.action(async function (this: Command) {
      const opts = this.opts() as CommandOpts;
      const args = this.processedArgs;
      const city = args[0] as string;
      const route = hasRouteParam ? (args[1] as string | undefined) : undefined;
      await runDispatch(cityEntries, { city, route, stream: opts.stream }, opts);
    });
  }

  if (intercityEntries.length > 0) {
    const sub = cmd
      .command('intercity' + (hasRouteParam ? ' [route]' : ''))
      .description('Query the inter-city (highway) network');
    if (hasStreaming) sub.option('--stream', 'use Streaming endpoint variant');
    addODataFlags(sub);
    sub.action(async function (this: Command) {
      const opts = this.opts() as CommandOpts;
      const route = hasRouteParam ? (this.processedArgs[0] as string | undefined) : undefined;
      await runDispatch(intercityEntries, { route, stream: opts.stream }, opts);
    });
  }

  if (bothEntries.length > 0) {
    // Currently only Vehicle: parameter-less variant exists alongside city variant.
    addODataFlags(cmd);
    cmd.action(async function (this: Command) {
      const opts = this.opts() as CommandOpts;
      await runDispatch(bothEntries, {}, opts);
    });
  }

  return cmd;
}

interface CommandOpts {
  format?: OutputFormat;
  filter?: string;
  top?: string;
  skip?: string;
  orderby?: string;
  select?: string;
  stream?: boolean;
}

interface DispatchInput {
  city?: string;
  route?: string;
  stream?: boolean;
}

async function runDispatch(
  candidates: EndpointDef[],
  input: DispatchInput,
  opts: CommandOpts
): Promise<void> {
  try {
    const { entry, rejections } = pickEntry(candidates, input);
    if (!entry) {
      console.error('error: no matching endpoint for these arguments');
      for (const r of rejections) console.error(`  - ${r}`);
      process.exit(2);
    }

    const config = new ConfigService();
    const client = new TDXApiClient(config.getClientId(), config.getClientSecret());

    const args = buildMethodArgs(entry, input, toODataOptions(opts));
    const result = await client.invoke(entry.method as MethodName, args);
    const format = opts.format ?? 'json';
    process.stdout.write(formatOutput(result, format) + '\n');
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    console.error(`error: ${msg}`);
    process.exit(1);
  }
}

export interface PickEntryResult {
  entry?: EndpointDef;
  rejections: string[];
}

/**
 * Find the registry entry matching the user's input among `candidates`,
 * returning rejections for each candidate that didn't fit. Exported so unit
 * tests can verify the rejection-logging contract without going through the
 * full CLI dispatch path.
 */
export function pickEntry(candidates: EndpointDef[], input: DispatchInput): PickEntryResult {
  const wantsRoute = input.route !== undefined;
  const wantsStream = input.stream === true;
  const rejections: string[] = [];
  for (const e of candidates) {
    if (wantsStream !== e.streaming) {
      rejections.push(
        `${e.method}: streaming=${e.streaming}, request ${wantsStream ? 'wants' : 'omits'} streaming`
      );
      continue;
    }
    const eHasRoute = e.hasRouteName || e.hasRouteId;
    if (wantsRoute !== eHasRoute) {
      rejections.push(
        `${e.method}: needs ${eHasRoute ? '<route>' : 'no route'}, request ${wantsRoute ? 'has' : 'omits'} route`
      );
      continue;
    }
    return { entry: e, rejections };
  }
  return { rejections };
}

function buildMethodArgs(
  entry: EndpointDef,
  input: DispatchInput,
  odata: ODataOptions
): unknown[] {
  const args: unknown[] = [];
  if (entry.hasCity) {
    if (!input.city) throw new Error('this endpoint requires a city argument');
    const m = resolveCity(input.city);
    if (!m) throw new Error(`unknown city: "${input.city}" (try "Taipei" or "台北")`);
    args.push(m.code);
  }
  if (entry.hasRouteName || entry.hasRouteId) {
    if (!input.route) throw new Error('this endpoint requires a route argument');
    args.push(input.route);
  }
  args.push(odata);
  return args;
}

function addODataFlags(cmd: Command): void {
  cmd
    .option('-f, --format <fmt>', 'output format: json (default) | table', 'json')
    .option('--filter <expr>', 'OData $filter expression')
    .option('--top <n>', 'OData $top (max records)')
    .option('--skip <n>', 'OData $skip (offset)')
    .option('--orderby <field>', 'OData $orderby')
    .option('--select <fields>', 'OData $select');
}

function toODataOptions(opts: CommandOpts): ODataOptions {
  const out: ODataOptions = {};
  if (opts.filter) out.filter = opts.filter;
  if (opts.top) out.top = Number(opts.top);
  if (opts.skip) out.skip = Number(opts.skip);
  if (opts.orderby) out.orderby = opts.orderby;
  if (opts.select) out.select = opts.select;
  return out;
}

function groupBy<T, K extends string>(arr: readonly T[], key: (v: T) => K): Record<K, T[]> {
  const out = {} as Record<K, T[]>;
  for (const v of arr) {
    const k = key(v);
    (out[k] ??= []).push(v);
  }
  return out;
}

function toKebab(s: string): string {
  return s
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();
}
