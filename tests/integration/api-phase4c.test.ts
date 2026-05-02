import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { TDXApiClient } from '../../src/services/api.js';
import sorFixture from '../fixtures/stop-of-route.json' with { type: 'json' };
import s2sFixture from '../fixtures/s2s-travel-time.json' with { type: 'json' };

const TOKEN_URL =
  'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const BASE = 'https://tdx.transportdata.tw/api/basic';

const tokenHandler = http.post(TOKEN_URL, () =>
  HttpResponse.json({ access_token: 'mock', expires_in: 3600, token_type: 'Bearer' })
);

const handlers = [
  tokenHandler,
  http.get(`${BASE}/v2/Bus/StopOfRoute/City/:city`, () => HttpResponse.json(sorFixture)),
  http.get(`${BASE}/v2/Bus/StopOfRoute/City/:city/:route`, () => HttpResponse.json(sorFixture)),
  http.get(`${BASE}/v2/Bus/StopOfRoute/InterCity`, () => HttpResponse.json(sorFixture)),
  http.get(`${BASE}/v2/Bus/StopOfRoute/InterCity/:route`, () => HttpResponse.json(sorFixture)),
  http.get(`${BASE}/v2/Bus/S2STravelTime/City/:city/:route`, () => HttpResponse.json(s2sFixture)),
  http.get(`${BASE}/v2/Bus/S2STravelTime/InterCity/:route`, () => HttpResponse.json(s2sFixture)),
];

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers(...handlers));
afterAll(() => server.close());

describe('Phase 4c endpoints (StopOfRoute / S2STravelTime)', () => {
  let client: TDXApiClient;
  beforeAll(() => {
    client = new TDXApiClient('id', 'secret');
  });

  it('getStopOfRouteCity returns BusStopOfRoute[] with nested Stops', async () => {
    const r = await client.getStopOfRouteCity('Taipei');
    expect(r[0]?.Stops).toHaveLength(1);
    expect(r[0]?.Stops[0]?.StopName.Zh_tw).toBe('臺北車站');
    expect(r[0]?.Operators?.[0]?.OperatorName?.En).toBe('Kuo-Kuang eBus');
  });

  it('getStopOfRouteCityByName works', async () => {
    const r = await client.getStopOfRouteCityByName('Taipei', '307');
    expect(r[0]?.RouteID).toBe('307');
  });

  it('getStopOfRouteInterCity works', async () => {
    const r = await client.getStopOfRouteInterCity({ top: 1 });
    expect(Array.isArray(r)).toBe(true);
  });

  it('getStopOfRouteInterCityByName works', async () => {
    const r = await client.getStopOfRouteInterCityByName('1822');
    expect(r[0]?.SubRouteID).toBe('30700');
  });

  it('getS2STravelTimeCityById substitutes RouteID placeholder', async () => {
    let captured: URL | undefined;
    server.use(
      http.get(`${BASE}/v2/Bus/S2STravelTime/City/:city/:route`, ({ request, params }) => {
        captured = new URL(request.url);
        expect(params['route']).toBe('TPE_307');
        return HttpResponse.json(s2sFixture);
      })
    );
    const r = await client.getS2STravelTimeCityById('Taipei', 'TPE_307');
    expect(captured?.pathname).toBe('/api/basic/v2/Bus/S2STravelTime/City/Taipei/TPE_307');
    expect(r[0]?.TravelTimes?.[0]?.StopTime).toBe(30);
  });

  it('getS2STravelTimeInterCityById works', async () => {
    let captured: URL | undefined;
    server.use(
      http.get(`${BASE}/v2/Bus/S2STravelTime/InterCity/:route`, ({ request }) => {
        captured = new URL(request.url);
        return HttpResponse.json(s2sFixture);
      })
    );
    await client.getS2STravelTimeInterCityById('THB1822');
    expect(captured?.pathname).toBe('/api/basic/v2/Bus/S2STravelTime/InterCity/THB1822');
  });
});
