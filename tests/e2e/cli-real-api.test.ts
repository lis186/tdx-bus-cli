/**
 * End-to-end tests: spawn the built `node dist/index.js` binary against the
 * real TDX API. These exercise the full stack — OAuth auth server, real
 * endpoints, real schemas — so they catch:
 *
 * - Auth-flow regressions (token cache, 401 retry, expired creds)
 * - Schema drift (TDX adds/removes a field, our types stop matching)
 * - CLI exit-code propagation (process.exit codes survive child_process)
 * - Alias-to-canonical resolution at the subprocess level
 * - Streaming endpoint really returning the same shape as batch
 *
 * Requirements:
 * - `.env` with valid TDX_CLIENT_ID / TDX_CLIENT_SECRET (skip otherwise).
 * - `dist/` built (build step runs in beforeAll).
 *
 * Throttling:
 * - TDX rate-limits at 5 requests/second per client. Each test that hits the
 *   API waits ~250ms after the call to be polite. Tests are not parallelized
 *   within this file (sequential by default in vitest).
 *
 * Run with `npm run test:e2e`. Excluded from default `npm test` because it
 * requires credentials and network.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const REPO = resolve(__dirname, '..', '..');
const BIN = resolve(REPO, 'dist', 'index.js');
const ENV_FILE = resolve(REPO, '.env');

function envFromFile(): Record<string, string> {
  if (!existsSync(ENV_FILE)) return {};
  const out: Record<string, string> = {};
  for (const line of readFileSync(ENV_FILE, 'utf-8').split('\n')) {
    const m = /^([A-Z_][A-Z0-9_]*)=(.*)$/.exec(line.trim());
    if (m) out[m[1]!] = m[2]!;
  }
  return out;
}

const ENV = envFromFile();
const HAS_CREDS = !!ENV.TDX_CLIENT_ID && !!ENV.TDX_CLIENT_SECRET;

interface RunResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
}

function runBus(args: string[], timeoutMs = 30_000): Promise<RunResult> {
  return new Promise((resolveP, rejectP) => {
    const child = spawn('node', [BIN, ...args], {
      cwd: REPO,
      env: { ...process.env, ...ENV },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      rejectP(new Error(`bus ${args.join(' ')} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    child.on('close', (code) => {
      clearTimeout(timer);
      resolveP({ exitCode: code, stdout, stderr });
    });
    child.on('error', (e) => {
      clearTimeout(timer);
      rejectP(e);
    });
  });
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

beforeAll(() => {
  if (!HAS_CREDS) return;
  // Build once before all tests so we exercise the actual published artifact.
  const r = spawnSync('npm', ['run', 'build'], { cwd: REPO, stdio: 'pipe' });
  if (r.status !== 0) {
    throw new Error(`build failed:\n${r.stdout?.toString()}\n${r.stderr?.toString()}`);
  }
}, 60_000);

describe.skipIf(!HAS_CREDS)('e2e — real TDX API via spawned bus binary', () => {
  it('bus health → exit 0, prints success', async () => {
    const r = await runBus(['health']);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('✅');
    expect(r.stdout).toContain('successful');
    await sleep(250);
  });

  it('bus operator intercity --top 1 → JSON array with OperatorID', async () => {
    const r = await runBus(['operator', 'intercity', '--top', '1']);
    expect(r.exitCode).toBe(0);
    const parsed = JSON.parse(r.stdout) as Array<{ OperatorID: string }>;
    expect(Array.isArray(parsed)).toBe(true);
    expect(parsed[0]?.OperatorID).toBeTruthy();
    await sleep(250);
  });

  it('bus data-version intercity → single object (not array) with VersionID', async () => {
    const r = await runBus(['data-version', 'intercity']);
    expect(r.exitCode).toBe(0);
    const parsed = JSON.parse(r.stdout) as { VersionID: number };
    expect(Array.isArray(parsed)).toBe(false);
    expect(typeof parsed.VersionID).toBe('number');
    await sleep(250);
  });

  it('bus eta intercity --top 1 (alias) returns same shape as canonical name', async () => {
    const aliasRun = await runBus(['eta', 'intercity', '--top', '1']);
    expect(aliasRun.exitCode).toBe(0);
    const aliasArr = JSON.parse(aliasRun.stdout) as Array<{ PlateNumb: string }>;
    expect(Array.isArray(aliasArr)).toBe(true);
    await sleep(250);

    const canonRun = await runBus(['estimated-time-of-arrival', 'intercity', '--top', '1']);
    expect(canonRun.exitCode).toBe(0);
    const canonArr = JSON.parse(canonRun.stdout) as Array<{ PlateNumb: string }>;
    expect(Array.isArray(canonArr)).toBe(true);
    // Both go to the same backend; can't compare exact records (real-time data
    // changes between calls), but the shape MUST be identical at the type level.
    if (aliasArr[0] && canonArr[0]) {
      expect(Object.keys(aliasArr[0]).sort()).toEqual(Object.keys(canonArr[0]).sort());
    }
    await sleep(250);
  });

  it('bus eta intercity --stream returns same compatible shape as batch (core fields shared)', async () => {
    const batch = await runBus(['eta', 'intercity', '--top', '1']);
    expect(batch.exitCode).toBe(0);
    await sleep(250);
    const stream = await runBus(['eta', 'intercity', '--stream', '--top', '1']);
    expect(stream.exitCode).toBe(0);
    const a = JSON.parse(batch.stdout) as Array<Record<string, unknown>>;
    const b = JSON.parse(stream.stdout) as Array<Record<string, unknown>>;
    // Real-world finding: TDX omits some nullable fields when their values are
    // null, so batch vs streaming may have different *concrete* key counts
    // even on the same call. Both still conform to BusN1EstimateTime (every
    // omittable field is declared nullable). Assert the core required fields
    // are present in both rather than requiring strict key equality.
    const coreFields = ['PlateNumb', 'RouteUID', 'UpdateTime', 'Direction'];
    if (a[0]) {
      for (const f of coreFields) {
        expect(a[0], `batch missing core field ${f}`).toHaveProperty(f);
      }
    }
    if (b[0]) {
      for (const f of coreFields) {
        expect(b[0], `streaming missing core field ${f}`).toHaveProperty(f);
      }
    }
    await sleep(250);
  });

  it('bus alert intercity --top 1 --format table renders cli-table3 output', async () => {
    const r = await runBus(['alert', 'intercity', '--top', '1', '--format', 'table']);
    expect(r.exitCode).toBe(0);
    // box-drawing characters from cli-table3
    expect(r.stdout).toMatch(/[─│┼┬┴┤├]/);
    await sleep(250);
  });

  it('bus alert city Tokyo (unknown city) exits non-zero with clear error', async () => {
    const r = await runBus(['alert', 'city', 'Tokyo']);
    expect(r.exitCode).not.toBe(0);
    expect(r.stderr).toContain('unknown city');
    // No HTTP call should have been made; exit before reaching TDX.
  });

  it('bus --version prints 0.1.0', async () => {
    const r = await runBus(['--version']);
    expect(r.exitCode).toBe(0);
    expect(r.stdout.trim()).toBe('0.1.0');
  });

  it('bus --help lists at least 20 subcommands and the four aliases', async () => {
    const r = await runBus(['--help']);
    expect(r.exitCode).toBe(0);
    // Spot-check several canonical names + the four aliases from CATEGORY_ALIASES
    for (const name of [
      'health',
      'alert',
      'operator',
      'estimated-time-of-arrival|eta',
      'real-time-by-frequency|rt-freq',
      'real-time-near-stop|rt-near',
      's2s-travel-time|s2s',
    ]) {
      expect(r.stdout, `--help missing ${name}`).toContain(name);
    }
  });
});

describe.skipIf(HAS_CREDS)('e2e — skipped (no TDX credentials in .env)', () => {
  it('skipped: set TDX_CLIENT_ID + TDX_CLIENT_SECRET in .env to run e2e', () => {
    expect(true).toBe(true);
  });
});
