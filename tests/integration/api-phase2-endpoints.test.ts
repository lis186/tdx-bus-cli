import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { TDXApiClient } from '../../src/services/api.js';
import vehicleFixture from '../fixtures/vehicle.json' with { type: 'json' };
import stationFixture from '../fixtures/station-intercity.json' with { type: 'json' };
import routeFixture from '../fixtures/route-intercity.json' with { type: 'json' };
import etaFixture from '../fixtures/eta-intercity.json' with { type: 'json' };

const TOKEN_URL =
  'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const BASE = 'https://tdx.transportdata.tw/api/basic';

const tokenHandler = http.post(TOKEN_URL, () =>
  HttpResponse.json({ access_token: 'mock', expires_in: 3600, token_type: 'Bearer' })
);

const server = setupServer(
  tokenHandler,
  http.get(`${BASE}/v2/Bus/Vehicle`, () => HttpResponse.json(vehicleFixture)),
  http.get(`${BASE}/v2/Bus/Station/InterCity`, () => HttpResponse.json(stationFixture)),
  http.get(`${BASE}/v2/Bus/Route/InterCity`, () => HttpResponse.json(routeFixture)),
  http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/InterCity`, () =>
    HttpResponse.json(etaFixture)
  ),
  http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/Streaming/InterCity`, () =>
    HttpResponse.json(etaFixture)
  )
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers(tokenHandler,
  http.get(`${BASE}/v2/Bus/Vehicle`, () => HttpResponse.json(vehicleFixture)),
  http.get(`${BASE}/v2/Bus/Station/InterCity`, () => HttpResponse.json(stationFixture)),
  http.get(`${BASE}/v2/Bus/Route/InterCity`, () => HttpResponse.json(routeFixture)),
  http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/InterCity`, () =>
    HttpResponse.json(etaFixture)
  ),
  http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/Streaming/InterCity`, () =>
    HttpResponse.json(etaFixture)
  )
));
afterAll(() => server.close());

describe('Phase 2 endpoints', () => {
  let client: TDXApiClient;
  beforeAll(() => {
    client = new TDXApiClient('id', 'secret');
  });

  it('getVehicle returns BusVehicleInfo[]', async () => {
    const r = await client.getVehicle();
    expect(Array.isArray(r)).toBe(true);
    expect(r[0]?.PlateNumb).toBe('KKA-9995');
    expect(r[0]?.IsLowFloor).toBe(1);
  });

  it('getStationInterCity returns BusStation[] with bilingual names', async () => {
    const r = await client.getStationInterCity();
    expect(r[0]?.StationName.Zh_tw).toBe('臺北轉運站');
    expect(r[0]?.StationName.En).toBe('Taipei Bus Station');
    expect(r[0]?.StationPosition.PositionLat).toBeGreaterThan(0);
  });

  it('getRouteInterCity returns BusRoute[] with nested SubRoutes + Operators', async () => {
    const r = await client.getRouteInterCity();
    expect(r[0]?.HasSubRoutes).toBe(true);
    expect(r[0]?.Operators[0]?.OperatorName.En).toBe('Kuo-Kuang eBus');
    expect(r[0]?.SubRoutes[0]?.Direction).toBe(0);
  });

  it('getEstimatedTimeOfArrivalInterCity returns BusN1EstimateTime[] with nullable EstimateTime', async () => {
    const r = await client.getEstimatedTimeOfArrivalInterCity();
    expect(r[0]?.PlateNumb).toBe('KKA-9995');
    expect(r[0]?.EstimateTime).toBe(3085);
  });

  it('getEstimatedTimeOfArrivalStreamingInterCity returns same shape as batch (proves streaming claim)', async () => {
    const batch = await client.getEstimatedTimeOfArrivalInterCity();
    const stream = await client.getEstimatedTimeOfArrivalStreamingInterCity();
    expect(stream).toEqual(batch);
  });

  it('passes OData query params via $top / $filter / $orderby / $select / $skip', async () => {
    const captured: URL[] = [];
    server.use(
      http.get(`${BASE}/v2/Bus/Operator/InterCity`, ({ request }) => {
        captured.push(new URL(request.url));
        return HttpResponse.json([]);
      })
    );
    await client.getOperatorInterCity({
      filter: "OperatorID eq '0001'",
      top: 10,
      skip: 5,
      orderby: 'UpdateTime desc',
      select: 'OperatorID,OperatorName',
    });
    expect(captured).toHaveLength(1);
    const u = captured[0]!;
    expect(u.searchParams.get('$format')).toBe('JSON');
    expect(u.searchParams.get('$filter')).toBe("OperatorID eq '0001'");
    expect(u.searchParams.get('$top')).toBe('10');
    expect(u.searchParams.get('$skip')).toBe('5');
    expect(u.searchParams.get('$orderby')).toBe('UpdateTime desc');
    expect(u.searchParams.get('$select')).toBe('OperatorID,OperatorName');
  });

  it('on 401, invalidates token and retries once with fresh token', async () => {
    let tokenCalls = 0;
    let getCalls = 0;
    server.use(
      http.post(TOKEN_URL, () => {
        tokenCalls++;
        return HttpResponse.json({
          access_token: `tok-${tokenCalls}`,
          expires_in: 3600,
          token_type: 'Bearer',
        });
      }),
      http.get(`${BASE}/v2/Bus/Vehicle`, ({ request }) => {
        getCalls++;
        const auth = request.headers.get('Authorization');
        // First call sees stale token — return 401. Second call (after invalidate)
        // gets a fresh token and succeeds.
        if (auth?.endsWith('tok-1')) {
          return new HttpResponse(null, { status: 401 });
        }
        return HttpResponse.json(vehicleFixture);
      })
    );

    const fresh = new TDXApiClient('id', 'secret');
    const r = await fresh.getVehicle();
    expect(Array.isArray(r)).toBe(true);
    expect(r[0]?.PlateNumb).toBe('KKA-9995');
    expect(getCalls).toBe(2);
    expect(tokenCalls).toBe(2);
  });

  it('does not retry indefinitely on persistent 401 (one retry max)', async () => {
    let getCalls = 0;
    server.use(
      http.post(TOKEN_URL, () =>
        HttpResponse.json({ access_token: 't', expires_in: 3600, token_type: 'Bearer' })
      ),
      http.get(`${BASE}/v2/Bus/Vehicle`, () => {
        getCalls++;
        return new HttpResponse(null, { status: 401 });
      })
    );
    const fresh = new TDXApiClient('id', 'secret');
    await expect(fresh.getVehicle()).rejects.toThrow();
    expect(getCalls).toBe(2); // original + one retry, no third
  });

  it('omits OData params not provided', async () => {
    const captured: URL[] = [];
    server.use(
      http.get(`${BASE}/v2/Bus/Vehicle`, ({ request }) => {
        captured.push(new URL(request.url));
        return HttpResponse.json([]);
      })
    );
    await client.getVehicle();
    const u = captured[0]!;
    expect(u.searchParams.has('$filter')).toBe(false);
    expect(u.searchParams.has('$top')).toBe(false);
    expect(u.searchParams.get('$format')).toBe('JSON');
  });
});
