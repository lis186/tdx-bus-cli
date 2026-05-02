import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { TDXApiClient } from '../../src/services/api.js';
import routeNetworkFixture from '../fixtures/route-network.json' with { type: 'json' };
import dailyStopTtFixture from '../fixtures/daily-stop-timetable.json' with { type: 'json' };
import displayStopOfRouteFixture from '../fixtures/display-stop-of-route.json' with { type: 'json' };
import firstLastTripFixture from '../fixtures/first-last-trip.json' with { type: 'json' };

const TOKEN_URL =
  'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const BASE = 'https://tdx.transportdata.tw/api/basic';

const tokenHandler = http.post(TOKEN_URL, () =>
  HttpResponse.json({ access_token: 'mock', expires_in: 3600, token_type: 'Bearer' })
);

const handlers = [
  tokenHandler,
  http.get(`${BASE}/v2/Bus/RouteNetwork/City/:city`, () =>
    HttpResponse.json(routeNetworkFixture)
  ),
  http.get(`${BASE}/v2/Bus/RouteNetwork/City/:city/:route`, () =>
    HttpResponse.json(routeNetworkFixture)
  ),
  http.get(`${BASE}/v2/Bus/DailyStopTimeTable/City/:city`, () =>
    HttpResponse.json(dailyStopTtFixture)
  ),
  http.get(`${BASE}/v2/Bus/DailyStopTimeTable/City/:city/:route`, () =>
    HttpResponse.json(dailyStopTtFixture)
  ),
  http.get(`${BASE}/v2/Bus/DisplayStopOfRoute/City/:city`, () =>
    HttpResponse.json(displayStopOfRouteFixture)
  ),
  http.get(`${BASE}/v2/Bus/DisplayStopOfRoute/City/:city/:route`, () =>
    HttpResponse.json(displayStopOfRouteFixture)
  ),
  http.get(`${BASE}/v2/Bus/FirstLastTripInfo/City/:city`, () =>
    HttpResponse.json(firstLastTripFixture)
  ),
  http.get(`${BASE}/v2/Bus/FirstLastTripInfo/City/:city/:route`, () =>
    HttpResponse.json(firstLastTripFixture)
  ),
  http.get(`${BASE}/v2/Bus/FirstLastTripInfo/InterCity`, () =>
    HttpResponse.json(firstLastTripFixture)
  ),
];

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers(...handlers));
afterAll(() => server.close());

describe('Phase 3c endpoints (RouteNetwork / DailyStopTimeTable / DisplayStopOfRoute / FirstLastTripInfo)', () => {
  let client: TDXApiClient;
  beforeAll(() => {
    client = new TDXApiClient('id', 'secret');
  });

  it('getRouteNetworkCity returns BusRouteNetwork[] with Segments', async () => {
    const r = await client.getRouteNetworkCity('Taipei');
    expect(r[0]?.Segments).toHaveLength(2);
    expect(r[0]?.Segments[0]?.Distance).toBe(0.42);
  });

  it('getRouteNetworkCityByName substitutes both {City} and {RouteName}', async () => {
    let captured: URL | undefined;
    server.use(
      http.get(`${BASE}/v2/Bus/RouteNetwork/City/:city/:route`, ({ request }) => {
        captured = new URL(request.url);
        return HttpResponse.json(routeNetworkFixture);
      })
    );
    await client.getRouteNetworkCityByName('Taipei', '307');
    expect(captured?.pathname).toBe('/api/basic/v2/Bus/RouteNetwork/City/Taipei/307');
  });

  it('getDailyStopTimeTableCity returns array with nested TimeTables', async () => {
    const r = await client.getDailyStopTimeTableCity('Taipei');
    expect(r[0]?.Stops[0]?.TimeTables).toHaveLength(2);
    expect(r[0]?.Stops[0]?.TimeTables?.[0]?.DepartureTime).toBe('06:00');
  });

  it('getDailyStopTimeTableCityByName encodes route name with special chars', async () => {
    let captured: URL | undefined;
    server.use(
      http.get(`${BASE}/v2/Bus/DailyStopTimeTable/City/:city/:route`, ({ request }) => {
        captured = new URL(request.url);
        return HttpResponse.json(dailyStopTtFixture);
      })
    );
    // route names can contain Chinese (e.g. "藍26"); ensure encoding
    await client.getDailyStopTimeTableCityByName('Taipei', '藍26');
    expect(captured?.pathname).toBe(
      `/api/basic/v2/Bus/DailyStopTimeTable/City/Taipei/${encodeURIComponent('藍26')}`
    );
  });

  it('getDisplayStopOfRouteCity returns BusDisplayStopOfRoute[] with Stops', async () => {
    const r = await client.getDisplayStopOfRouteCity('Taipei');
    expect(r[0]?.Direction).toBe(0);
    expect(r[0]?.Stops[0]?.StopName.Zh_tw).toBe('臺北車站');
    expect(r[0]?.Stops[0]?.StopPosition.PositionLat).toBeGreaterThan(0);
  });

  it('getDisplayStopOfRouteCityByName works', async () => {
    const r = await client.getDisplayStopOfRouteCityByName('Taipei', '307');
    expect(r[0]?.RouteID).toBe('307');
  });

  it('getFirstLastTripInfoCity returns BusFirstLastTripInfo[] with weekday + holiday rules', async () => {
    const r = await client.getFirstLastTripInfoCity('Taipei');
    expect(r[0]?.FirstLastTrips).toHaveLength(2);
    const weekday = r[0]?.FirstLastTrips[0];
    expect(weekday?.ServiceDay.Monday).toBe(1);
    expect(weekday?.ServiceDay.Sunday).toBe(0);
    expect(weekday?.FirstTripDepTime).toBe('05:30');
  });

  it('getFirstLastTripInfoCityByName works', async () => {
    const r = await client.getFirstLastTripInfoCityByName('Taipei', '307');
    expect(r[0]?.RouteID).toBe('307');
  });

  it('getFirstLastTripInfoInterCity returns BusFirstLastTripInfo[]', async () => {
    const r = await client.getFirstLastTripInfoInterCity({ top: 1 });
    expect(r[0]?.SubRouteName.Zh_tw).toBe('307');
  });
});
