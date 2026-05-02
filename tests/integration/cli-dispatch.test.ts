import { describe, it, expect, vi, beforeAll, afterAll, afterEach, beforeEach } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { buildAutoCommands } from '../../src/commands/auto.js';
import { Command } from 'commander';
import operatorFixture from '../fixtures/operator-intercity.json' with { type: 'json' };
import alertFixture from '../fixtures/alert-intercity.json' with { type: 'json' };
import dataVersionFixture from '../fixtures/dataversion.json' with { type: 'json' };

const TOKEN_URL =
  'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const BASE = 'https://tdx.transportdata.tw/api/basic';

const server = setupServer(
  http.post(TOKEN_URL, () =>
    HttpResponse.json({ access_token: 't', expires_in: 3600, token_type: 'Bearer' })
  ),
  http.get(`${BASE}/v2/Bus/Operator/InterCity`, () => HttpResponse.json(operatorFixture)),
  http.get(`${BASE}/v2/Bus/Operator/City/Taipei`, () => HttpResponse.json(operatorFixture)),
  http.get(`${BASE}/v2/Bus/Alert/InterCity`, () => HttpResponse.json(alertFixture)),
  http.get(`${BASE}/v2/Bus/Alert/City/Kaohsiung`, () => HttpResponse.json(alertFixture)),
  http.get(`${BASE}/v2/Bus/DataVersion/InterCity`, () => HttpResponse.json(dataVersionFixture)),
  http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/InterCity`, () => HttpResponse.json([])),
  http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/Streaming/InterCity`, () =>
    HttpResponse.json([])
  )
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

beforeEach(() => {
  process.env.TDX_CLIENT_ID = 'test-id';
  process.env.TDX_CLIENT_SECRET = 'test-secret';
});

afterEach(() => {
  delete process.env.TDX_CLIENT_ID;
  delete process.env.TDX_CLIENT_SECRET;
});

interface CapturedResult {
  exitCode: number | undefined;
  stdout: string;
  stderr: string;
}

async function runCli(argv: string[]): Promise<CapturedResult> {
  const cli = new Command();
  cli.name('bus').version('0.1.0');
  // Re-parse: in commander, exitOverride lets us catch errors instead of exit
  cli.exitOverride();
  for (const cmd of buildAutoCommands()) {
    cmd.exitOverride();
    for (const sub of cmd.commands) sub.exitOverride();
    cli.addCommand(cmd);
  }

  let exitCode: number | undefined;
  const exitSpy = vi.spyOn(process, 'exit').mockImplementation(((code?: number) => {
    if (exitCode === undefined) exitCode = code;
    return undefined as never;
  }) as never);
  const stdoutChunks: string[] = [];
  const stderrChunks: string[] = [];
  const outSpy = vi.spyOn(process.stdout, 'write').mockImplementation(((chunk: unknown) => {
    stdoutChunks.push(String(chunk));
    return true;
  }) as never);
  const errSpy = vi.spyOn(process.stderr, 'write').mockImplementation(((chunk: unknown) => {
    stderrChunks.push(String(chunk));
    return true;
  }) as never);
  const errLogSpy = vi.spyOn(console, 'error').mockImplementation((...args) => {
    stderrChunks.push(args.map(String).join(' ') + '\n');
  });

  try {
    await cli.parseAsync(argv);
  } catch {
    // commander throws on exitOverride; ignore
  } finally {
    exitSpy.mockRestore();
    outSpy.mockRestore();
    errSpy.mockRestore();
    errLogSpy.mockRestore();
  }
  return { exitCode, stdout: stdoutChunks.join(''), stderr: stderrChunks.join('') };
}

/** Strip MSW debug ANSI noise to recover the dispatcher's actual JSON output. */
function extractJson(stdout: string): unknown {
  // Find the first non-debug line that starts with `{` or `[`.
  const m = /^[ \t]*([\{\[][\s\S]*[\}\]])\s*$/m.exec(
    stdout.replace(/\[[0-9;]*m/g, '') // strip ANSI
  );
  if (!m) throw new Error(`no JSON found in stdout:\n${stdout}`);
  return JSON.parse(m[1]!);
}

describe('CLI auto-dispatch — happy path', () => {
  it('bus operator intercity → JSON output of BusOperator[]', async () => {
    const r = await runCli(['node', 'bus', 'operator', 'intercity']);
    expect(r.stdout).toContain('OperatorID');
    expect(r.stdout).toContain('0001');
    expect(extractJson(r.stdout)).toEqual(operatorFixture);
  });

  it('bus operator city Taipei resolves city + dispatches getOperatorCity', async () => {
    const r = await runCli(['node', 'bus', 'operator', 'city', 'Taipei']);
    const parsed = extractJson(r.stdout) as Array<{ OperatorID: string }>;
    expect(parsed[0]?.OperatorID).toBe('0001');
  });

  it('bus alert city 高雄 (Chinese alias) resolves to Kaohsiung', async () => {
    const r = await runCli(['node', 'bus', 'alert', 'city', '高雄']);
    expect(extractJson(r.stdout)).toEqual(alertFixture);
  });

  it('--format table renders cli-table3 output', async () => {
    const r = await runCli(['node', 'bus', 'operator', 'intercity', '--format', 'table']);
    expect(r.stdout).toContain('OperatorID');
    // cli-table3 uses box-drawing chars
    expect(r.stdout).toMatch(/[─│┼┬┴┤├]/);
  });

  it('data-version intercity returns single object (not array)', async () => {
    const r = await runCli(['node', 'bus', 'data-version', 'intercity']);
    const parsed = extractJson(r.stdout) as Record<string, unknown>;
    expect(Array.isArray(parsed)).toBe(false);
    expect(parsed.VersionID).toBeDefined();
  });

  it('eta intercity --stream picks streaming endpoint', async () => {
    let streamingCalled = 0;
    server.use(
      http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/Streaming/InterCity`, () => {
        streamingCalled++;
        return HttpResponse.json([]);
      })
    );
    await runCli(['node', 'bus', 'estimated-time-of-arrival', 'intercity', '--stream']);
    expect(streamingCalled).toBe(1);
  });

  it('--top forwards as $top OData param', async () => {
    let topValue: string | null = null;
    server.use(
      http.get(`${BASE}/v2/Bus/Operator/InterCity`, ({ request }) => {
        topValue = new URL(request.url).searchParams.get('$top');
        return HttpResponse.json([]);
      })
    );
    await runCli(['node', 'bus', 'operator', 'intercity', '--top', '5']);
    expect(topValue).toBe('5');
  });

  it('--filter forwards as $filter OData param', async () => {
    let filterValue: string | null = null;
    server.use(
      http.get(`${BASE}/v2/Bus/Operator/InterCity`, ({ request }) => {
        filterValue = new URL(request.url).searchParams.get('$filter');
        return HttpResponse.json([]);
      })
    );
    await runCli([
      'node',
      'bus',
      'operator',
      'intercity',
      '--filter',
      "OperatorID eq '0001'",
    ]);
    expect(filterValue).toBe("OperatorID eq '0001'");
  });
});

describe('CLI auto-dispatch — category aliases (Phase 6c)', () => {
  it('bus eta intercity (alias) hits the same endpoint as bus estimated-time-of-arrival intercity', async () => {
    let canonicalCalls = 0;
    server.use(
      http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/InterCity`, () => {
        canonicalCalls++;
        return HttpResponse.json([]);
      })
    );
    await runCli(['node', 'bus', 'eta', 'intercity']);
    expect(canonicalCalls).toBe(1);
  });

  it('bus rt-freq intercity (alias) dispatches RealTimeByFrequency', async () => {
    let calls = 0;
    server.use(
      http.get(`${BASE}/v2/Bus/RealTimeByFrequency/InterCity`, () => {
        calls++;
        return HttpResponse.json([]);
      })
    );
    await runCli(['node', 'bus', 'rt-freq', 'intercity']);
    expect(calls).toBe(1);
  });
});

describe('CLI auto-dispatch — error paths', () => {
  it('bus alert city Tokyo (unknown city) errors out non-zero', async () => {
    const r = await runCli(['node', 'bus', 'alert', 'city', 'Tokyo']);
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toContain('unknown city');
  });

  it('missing TDX_CLIENT_ID env triggers ConfigService error', async () => {
    delete process.env.TDX_CLIENT_ID;
    delete process.env.TDX_CLIENT_SECRET;
    const r = await runCli(['node', 'bus', 'operator', 'intercity']);
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toContain('Missing required environment variables');
  });
});
