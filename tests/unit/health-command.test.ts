import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { handleHealthCommand } from '../../src/commands/health.js';

const TOKEN_URL =
  'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const OPERATOR_URL =
  'https://tdx.transportdata.tw/api/basic/v2/Bus/Operator/InterCity';

const server = setupServer();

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

async function captureExit(): Promise<{ exitCode: number | undefined; output: string }> {
  let exitCode: number | undefined;
  // No-throw mock: record code, return undefined. If the SUT's catch block
  // catches process.exit's thrown error and re-exits, we'd record the second
  // exit (1) instead of the real first one.
  const exitSpy = vi.spyOn(process, 'exit').mockImplementation(((code?: number) => {
    if (exitCode === undefined) exitCode = code;
    return undefined as never;
  }) as never);
  const logs: string[] = [];
  const logSpy = vi.spyOn(console, 'log').mockImplementation((...args) => {
    logs.push(args.map(String).join(' '));
  });

  try {
    await handleHealthCommand();
  } finally {
    exitSpy.mockRestore();
    logSpy.mockRestore();
  }
  return { exitCode, output: logs.join('\n') };
}

describe('handleHealthCommand', () => {
  it('exits 0 and prints success when API healthy', async () => {
    server.use(
      http.post(TOKEN_URL, () =>
        HttpResponse.json({ access_token: 't', expires_in: 3600, token_type: 'Bearer' })
      ),
      http.get(OPERATOR_URL, () => HttpResponse.json([{ OperatorID: '1' }]))
    );
    const { exitCode, output } = await captureExit();
    expect(exitCode).toBe(0);
    expect(output).toContain('✅');
    expect(output).toContain('successful');
  });

  it('exits 1 and prints error when API call fails', async () => {
    server.use(
      http.post(TOKEN_URL, () =>
        HttpResponse.json({ access_token: 't', expires_in: 3600, token_type: 'Bearer' })
      ),
      http.get(OPERATOR_URL, () => HttpResponse.error())
    );
    const { exitCode, output } = await captureExit();
    expect(exitCode).toBe(1);
    expect(output).toContain('❌');
  });

  it('exits 1 when ConfigService throws (missing env)', async () => {
    delete process.env.TDX_CLIENT_ID;
    delete process.env.TDX_CLIENT_SECRET;
    const { exitCode, output } = await captureExit();
    expect(exitCode).toBe(1);
    expect(output).toContain('錯誤');
    expect(output).toContain('Missing required environment variables');
  });
});
