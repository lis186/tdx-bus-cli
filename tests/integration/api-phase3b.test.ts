import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { TDXApiClient } from '../../src/services/api.js';
import stationFixture from '../fixtures/station-intercity.json' with { type: 'json' };
import stationGroupFixture from '../fixtures/stationgroup.json' with { type: 'json' };
import stopFixture from '../fixtures/stop.json' with { type: 'json' };
import vehicleFixture from '../fixtures/vehicle.json' with { type: 'json' };

const TOKEN_URL =
  'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const BASE = 'https://tdx.transportdata.tw/api/basic';

const tokenHandler = http.post(TOKEN_URL, () =>
  HttpResponse.json({ access_token: 'mock', expires_in: 3600, token_type: 'Bearer' })
);

const handlers = [
  tokenHandler,
  http.get(`${BASE}/v2/Bus/Station/City/:city`, () => HttpResponse.json(stationFixture)),
  http.get(`${BASE}/v2/Bus/StationGroup/City/:city`, () => HttpResponse.json(stationGroupFixture)),
  http.get(`${BASE}/v2/Bus/StationGroup/InterCity`, () => HttpResponse.json(stationGroupFixture)),
  http.get(`${BASE}/v2/Bus/Stop/City/:city`, () => HttpResponse.json(stopFixture)),
  http.get(`${BASE}/v2/Bus/Stop/InterCity`, () => HttpResponse.json(stopFixture)),
  http.get(`${BASE}/v2/Bus/Vehicle/City/:city`, () => HttpResponse.json(vehicleFixture)),
];

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers(...handlers));
afterAll(() => server.close());

describe('Phase 3b endpoints (Station-City / StationGroup / Stop / Vehicle-City)', () => {
  let client: TDXApiClient;
  beforeAll(() => {
    client = new TDXApiClient('id', 'secret');
  });

  it('getStationCity hits /v2/Bus/Station/City/{City} and returns BusStation[]', async () => {
    let captured: URL | undefined;
    server.use(
      http.get(`${BASE}/v2/Bus/Station/City/:city`, ({ request, params }) => {
        captured = new URL(request.url);
        expect(params['city']).toBe('Taipei');
        return HttpResponse.json(stationFixture);
      })
    );
    const r = await client.getStationCity('Taipei');
    expect(captured?.pathname).toBe('/api/basic/v2/Bus/Station/City/Taipei');
    expect(r[0]?.StationName.Zh_tw).toBe('臺北轉運站');
  });

  it('getStationGroupCity returns BusStationGroup[] with bilingual name + position', async () => {
    const r = await client.getStationGroupCity('Taipei');
    expect(r[0]?.StationGroupName.En).toBe('Taipei Main Station');
    expect(r[0]?.StationGroupPosition.PositionLat).toBeCloseTo(25.0478, 3);
  });

  it('getStationGroupInterCity returns BusStationGroup[]', async () => {
    const r = await client.getStationGroupInterCity({ top: 1 });
    expect(r[0]?.StationGroupID).toBe('G000001');
  });

  it('getStopCity returns BusStop[] with optional CityCode + position', async () => {
    const r = await client.getStopCity('Taipei');
    expect(r[0]?.StopUID).toBe('TPE100001');
    expect(r[0]?.CityCode).toBe('TPE');
    expect(r[0]?.StopPosition.PositionLat).toBeGreaterThan(0);
  });

  it('getStopInterCity returns BusStop[]', async () => {
    const r = await client.getStopInterCity();
    expect(Array.isArray(r)).toBe(true);
    expect(r[0]?.StopName.Zh_tw).toContain('臺北');
  });

  it('getVehicleCity hits /v2/Bus/Vehicle/City/{City}', async () => {
    let captured: URL | undefined;
    server.use(
      http.get(`${BASE}/v2/Bus/Vehicle/City/:city`, ({ request }) => {
        captured = new URL(request.url);
        return HttpResponse.json(vehicleFixture);
      })
    );
    const r = await client.getVehicleCity('Kaohsiung');
    expect(captured?.pathname).toBe('/api/basic/v2/Bus/Vehicle/City/Kaohsiung');
    expect(r[0]?.PlateNumb).toBe('KKA-9995');
  });
});
