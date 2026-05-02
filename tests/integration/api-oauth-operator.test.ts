import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { TDXApiClient } from '../../src/services/api.js';
import operatorFixture from '../fixtures/operator-intercity.json' with { type: 'json' };

const TOKEN_URL =
  'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const OPERATOR_URL =
  'https://tdx.transportdata.tw/api/basic/v2/Bus/Operator/InterCity';

const server = setupServer(
  http.post(TOKEN_URL, () =>
    HttpResponse.json({
      access_token: 'mock-token',
      expires_in: 3600,
      token_type: 'Bearer',
    })
  ),
  http.get(OPERATOR_URL, () => HttpResponse.json(operatorFixture))
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('TDXApiClient OAuth + Operator/InterCity integration', () => {
  it('fetches token and queries Operator/InterCity', async () => {
    const client = new TDXApiClient('test-id', 'test-secret');
    const result = await client.getOperatorInterCity();
    expect(Array.isArray(result)).toBe(true);
    expect((result as Array<{ OperatorID: string }>)[0]?.OperatorID).toBe('0001');
  });

  it('caches token between calls (no second auth request)', async () => {
    let authCount = 0;
    server.use(
      http.post(TOKEN_URL, () => {
        authCount++;
        return HttpResponse.json({
          access_token: 't',
          expires_in: 3600,
          token_type: 'Bearer',
        });
      }),
      http.get(OPERATOR_URL, () => HttpResponse.json(operatorFixture))
    );
    const client = new TDXApiClient('id', 'secret');
    await client.getAccessToken();
    await client.getAccessToken();
    expect(authCount).toBe(1);
  });

  it('refreshes token after expiry', async () => {
    let authCount = 0;
    server.use(
      http.post(TOKEN_URL, () => {
        authCount++;
        return HttpResponse.json({
          access_token: `token-${authCount}`,
          expires_in: 0, // immediate expiry (< 60s grace)
          token_type: 'Bearer',
        });
      })
    );
    const client = new TDXApiClient('id', 'secret');
    await client.getAccessToken();
    await client.getAccessToken();
    expect(authCount).toBe(2);
  });

  it('health() returns healthy through real OAuth + endpoint flow', async () => {
    const client = new TDXApiClient('id', 'secret');
    const r = await client.health();
    expect(r.status).toBe('healthy');
  });
});
