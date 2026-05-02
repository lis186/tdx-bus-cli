import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { TDXApiClient } from '../../src/services/api.js';
import routeFixture from '../fixtures/route-intercity.json' with { type: 'json' };
import routeFareFixture from '../fixtures/route-fare.json' with { type: 'json' };
import routeTpassFixture from '../fixtures/route-tpass.json' with { type: 'json' };

const TOKEN_URL =
  'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const BASE = 'https://tdx.transportdata.tw/api/basic';

const tokenHandler = http.post(TOKEN_URL, () =>
  HttpResponse.json({ access_token: 'mock', expires_in: 3600, token_type: 'Bearer' })
);

const handlers = [
  tokenHandler,
  http.get(`${BASE}/v2/Bus/Route/City/:city`, () => HttpResponse.json(routeFixture)),
  http.get(`${BASE}/v2/Bus/Route/City/:city/:route`, () => HttpResponse.json(routeFixture)),
  http.get(`${BASE}/v2/Bus/Route/InterCity/:route`, () => HttpResponse.json(routeFixture)),
  http.get(`${BASE}/v2/Bus/RouteFare/City/:city`, () => HttpResponse.json(routeFareFixture)),
  http.get(`${BASE}/v2/Bus/RouteFare/City/:city/:route`, () =>
    HttpResponse.json(routeFareFixture)
  ),
  http.get(`${BASE}/v2/Bus/RouteFare/InterCity`, () => HttpResponse.json(routeFareFixture)),
  http.get(`${BASE}/v2/Bus/RouteFare/InterCity/:route`, () =>
    HttpResponse.json(routeFareFixture)
  ),
  http.get(`${BASE}/v2/Bus/RouteTPASS/City/:city`, () => HttpResponse.json(routeTpassFixture)),
  http.get(`${BASE}/v2/Bus/RouteTPASS/City/:city/:route`, () =>
    HttpResponse.json(routeTpassFixture)
  ),
  http.get(`${BASE}/v2/Bus/RouteTPASS/InterCity`, () => HttpResponse.json(routeTpassFixture)),
  http.get(`${BASE}/v2/Bus/RouteTPASS/InterCity/:route`, () =>
    HttpResponse.json(routeTpassFixture)
  ),
];

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers(...handlers));
afterAll(() => server.close());

describe('Phase 4a endpoints (Route / RouteFare / RouteTPASS)', () => {
  let client: TDXApiClient;
  beforeAll(() => {
    client = new TDXApiClient('id', 'secret');
  });

  it('getRouteCity returns BusRoute[]', async () => {
    const r = await client.getRouteCity('Taipei');
    expect(r[0]?.RouteID).toBe('1822');
  });

  it('getRouteCityByName substitutes both placeholders', async () => {
    let captured: URL | undefined;
    server.use(
      http.get(`${BASE}/v2/Bus/Route/City/:city/:route`, ({ request }) => {
        captured = new URL(request.url);
        return HttpResponse.json(routeFixture);
      })
    );
    await client.getRouteCityByName('Taipei', '1822');
    expect(captured?.pathname).toBe('/api/basic/v2/Bus/Route/City/Taipei/1822');
  });

  it('getRouteInterCityByName takes routeName only', async () => {
    let captured: URL | undefined;
    server.use(
      http.get(`${BASE}/v2/Bus/Route/InterCity/:route`, ({ request }) => {
        captured = new URL(request.url);
        return HttpResponse.json(routeFixture);
      })
    );
    await client.getRouteInterCityByName('1822');
    expect(captured?.pathname).toBe('/api/basic/v2/Bus/Route/InterCity/1822');
  });

  it('getRouteFareCity returns BusRouteFare[]', async () => {
    const r = await client.getRouteFareCity('Taipei');
    expect(r[0]?.FarePricingType).toBe(1);
    expect(r[0]?.IsFreeBus).toBe(0);
  });

  it('getRouteFareCityByName works', async () => {
    const r = await client.getRouteFareCityByName('Taipei', '1822');
    expect(r[0]?.RouteID).toBe('1822');
  });

  it('getRouteFareInterCity works', async () => {
    const r = await client.getRouteFareInterCity({ top: 1 });
    expect(Array.isArray(r)).toBe(true);
  });

  it('getRouteFareInterCityByName works', async () => {
    const r = await client.getRouteFareInterCityByName('1822');
    expect(r[0]?.OperatorID).toBe('0001');
  });

  it('getRouteTPASSCity returns BusRouteTPASS[] with bilingual operator names', async () => {
    const r = await client.getRouteTPASSCity('Taipei');
    expect(r[0]?.Operators[0]?.OperatorName?.En).toBe('Kuo-Kuang eBus');
  });

  it('getRouteTPASSCityByName works', async () => {
    const r = await client.getRouteTPASSCityByName('Taipei', '1822');
    expect(r[0]?.RouteID).toBe('1822');
  });

  it('getRouteTPASSInterCity works', async () => {
    const r = await client.getRouteTPASSInterCity({ top: 1 });
    expect(Array.isArray(r)).toBe(true);
  });

  it('getRouteTPASSInterCityByName works', async () => {
    const r = await client.getRouteTPASSInterCityByName('1822');
    expect(r[0]?.RouteName.Zh_tw).toBe('1822');
  });
});
