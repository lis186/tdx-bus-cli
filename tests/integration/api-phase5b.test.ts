import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { TDXApiClient } from '../../src/services/api.js';
import frequencyFixture from '../fixtures/realtime-frequency-intercity.json' with { type: 'json' };
import nearStopFixture from '../fixtures/realtime-nearstop-intercity.json' with { type: 'json' };

const TOKEN_URL =
  'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const BASE = 'https://tdx.transportdata.tw/api/basic';

const tokenHandler = http.post(TOKEN_URL, () =>
  HttpResponse.json({ access_token: 'mock', expires_in: 3600, token_type: 'Bearer' })
);

const handlers = [
  tokenHandler,
  // RealTimeByFrequency: 8 endpoints
  http.get(`${BASE}/v2/Bus/RealTimeByFrequency/City/:city`, () =>
    HttpResponse.json(frequencyFixture)
  ),
  http.get(`${BASE}/v2/Bus/RealTimeByFrequency/City/:city/:route`, () =>
    HttpResponse.json(frequencyFixture)
  ),
  http.get(`${BASE}/v2/Bus/RealTimeByFrequency/InterCity`, () =>
    HttpResponse.json(frequencyFixture)
  ),
  http.get(`${BASE}/v2/Bus/RealTimeByFrequency/InterCity/:route`, () =>
    HttpResponse.json(frequencyFixture)
  ),
  http.get(`${BASE}/v2/Bus/RealTimeByFrequency/Streaming/City/:city`, () =>
    HttpResponse.json(frequencyFixture)
  ),
  http.get(`${BASE}/v2/Bus/RealTimeByFrequency/Streaming/City/:city/:route`, () =>
    HttpResponse.json(frequencyFixture)
  ),
  http.get(`${BASE}/v2/Bus/RealTimeByFrequency/Streaming/InterCity`, () =>
    HttpResponse.json(frequencyFixture)
  ),
  http.get(`${BASE}/v2/Bus/RealTimeByFrequency/Streaming/InterCity/:route`, () =>
    HttpResponse.json(frequencyFixture)
  ),
  // RealTimeNearStop: 8 endpoints
  http.get(`${BASE}/v2/Bus/RealTimeNearStop/City/:city`, () =>
    HttpResponse.json(nearStopFixture)
  ),
  http.get(`${BASE}/v2/Bus/RealTimeNearStop/City/:city/:route`, () =>
    HttpResponse.json(nearStopFixture)
  ),
  http.get(`${BASE}/v2/Bus/RealTimeNearStop/InterCity`, () =>
    HttpResponse.json(nearStopFixture)
  ),
  http.get(`${BASE}/v2/Bus/RealTimeNearStop/InterCity/:route`, () =>
    HttpResponse.json(nearStopFixture)
  ),
  http.get(`${BASE}/v2/Bus/RealTimeNearStop/Streaming/City/:city`, () =>
    HttpResponse.json(nearStopFixture)
  ),
  http.get(`${BASE}/v2/Bus/RealTimeNearStop/Streaming/City/:city/:route`, () =>
    HttpResponse.json(nearStopFixture)
  ),
  http.get(`${BASE}/v2/Bus/RealTimeNearStop/Streaming/InterCity`, () =>
    HttpResponse.json(nearStopFixture)
  ),
  http.get(`${BASE}/v2/Bus/RealTimeNearStop/Streaming/InterCity/:route`, () =>
    HttpResponse.json(nearStopFixture)
  ),
];

const server = setupServer(...handlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers(...handlers));
afterAll(() => server.close());

describe('Phase 5b: RealTimeByFrequency endpoints (8) — A1 data', () => {
  const client = new TDXApiClient('id', 'secret');

  it('getRealTimeByFrequencyCity returns BusA1Data[] with BusPosition + Speed', async () => {
    const r = await client.getRealTimeByFrequencyCity('Taipei');
    expect(r[0]?.PlateNumb).toBe('KKA-9995');
    expect(r[0]?.BusPosition?.PositionLat).toBe(25.045);
    expect(r[0]?.Speed).toBe(42.5);
  });

  it('getRealTimeByFrequencyCityByName builds path with both placeholders', async () => {
    const captured: URL[] = [];
    server.use(
      http.get(
        `${BASE}/v2/Bus/RealTimeByFrequency/City/Taipei/307`,
        ({ request }) => {
          captured.push(new URL(request.url));
          return HttpResponse.json(frequencyFixture);
        }
      )
    );
    await client.getRealTimeByFrequencyCityByName('Taipei', '307');
    expect(captured[0]!.pathname).toBe('/api/basic/v2/Bus/RealTimeByFrequency/City/Taipei/307');
  });

  it('getRealTimeByFrequencyInterCity (no params)', async () => {
    const r = await client.getRealTimeByFrequencyInterCity();
    expect(r[0]?.RouteName?.Zh_tw).toBe('1822');
  });

  it('getRealTimeByFrequencyInterCityByName encodes route name', async () => {
    const captured: URL[] = [];
    server.use(
      http.get(`${BASE}/v2/Bus/RealTimeByFrequency/InterCity/1822`, ({ request }) => {
        captured.push(new URL(request.url));
        return HttpResponse.json(frequencyFixture);
      })
    );
    await client.getRealTimeByFrequencyInterCityByName('1822');
    expect(captured[0]!.pathname).toBe('/api/basic/v2/Bus/RealTimeByFrequency/InterCity/1822');
  });

  it('streaming variant returns same shape (TDX Streaming is regular JSON)', async () => {
    const batch = await client.getRealTimeByFrequencyInterCity();
    const stream = await client.getRealTimeByFrequencyStreamingInterCity();
    expect(stream).toEqual(batch);
  });

  it('all 4 streaming variants resolve and return BusA1Data[]', async () => {
    const r1 = await client.getRealTimeByFrequencyStreamingCity('Taipei');
    const r2 = await client.getRealTimeByFrequencyStreamingCityByName('Taipei', '307');
    const r3 = await client.getRealTimeByFrequencyStreamingInterCity();
    const r4 = await client.getRealTimeByFrequencyStreamingInterCityByName('1822');
    for (const r of [r1, r2, r3, r4]) {
      expect(r[0]?.PlateNumb).toBe('KKA-9995');
    }
  });
});

describe('Phase 5b: RealTimeNearStop endpoints (8) — A2 data', () => {
  const client = new TDXApiClient('id', 'secret');

  it('getRealTimeNearStopCity returns BusA2Data[] with StopName + StopSequence', async () => {
    const r = await client.getRealTimeNearStopCity('Taipei');
    expect(r[0]?.StopName?.En).toBe('Nangang Bus Station');
    expect(r[0]?.StopSequence).toBe(12);
    expect(r[0]?.A2EventType).toBe(1);
  });

  it('getRealTimeNearStopCityByName builds path with both placeholders', async () => {
    const captured: URL[] = [];
    server.use(
      http.get(`${BASE}/v2/Bus/RealTimeNearStop/City/Taipei/307`, ({ request }) => {
        captured.push(new URL(request.url));
        return HttpResponse.json(nearStopFixture);
      })
    );
    await client.getRealTimeNearStopCityByName('Taipei', '307');
    expect(captured[0]!.pathname).toBe('/api/basic/v2/Bus/RealTimeNearStop/City/Taipei/307');
  });

  it('getRealTimeNearStopInterCity (no params)', async () => {
    const r = await client.getRealTimeNearStopInterCity();
    expect(r[0]?.TripStartTimeType).toBe(0);
  });

  it('getRealTimeNearStopInterCityByName encodes route name', async () => {
    const captured: URL[] = [];
    server.use(
      http.get(`${BASE}/v2/Bus/RealTimeNearStop/InterCity/1822`, ({ request }) => {
        captured.push(new URL(request.url));
        return HttpResponse.json(nearStopFixture);
      })
    );
    const r = await client.getRealTimeNearStopInterCityByName('1822');
    expect(r[0]?.PlateNumb).toBe('KKA-9995');
    expect(captured[0]!.pathname).toBe('/api/basic/v2/Bus/RealTimeNearStop/InterCity/1822');
  });

  it('all 4 streaming variants resolve and return BusA2Data[]', async () => {
    const r1 = await client.getRealTimeNearStopStreamingCity('Taipei');
    const r2 = await client.getRealTimeNearStopStreamingCityByName('Taipei', '307');
    const r3 = await client.getRealTimeNearStopStreamingInterCity();
    const r4 = await client.getRealTimeNearStopStreamingInterCityByName('1822');
    for (const r of [r1, r2, r3, r4]) {
      expect(r[0]?.PlateNumb).toBe('KKA-9995');
    }
  });

  it('streaming variant returns same shape as batch', async () => {
    const batch = await client.getRealTimeNearStopInterCity();
    const stream = await client.getRealTimeNearStopStreamingInterCity();
    expect(stream).toEqual(batch);
  });
});

describe('Phase 5b: full 79-endpoint coverage milestone', () => {
  it('IMPLEMENTED_METHODS now contains all 79 registry entries', async () => {
    const { ENDPOINTS, IMPLEMENTED_METHODS } = await import('../../src/services/endpoints.js');
    expect(IMPLEMENTED_METHODS.size).toBe(79);
    for (const e of ENDPOINTS) {
      expect(IMPLEMENTED_METHODS.has(e.method), `missing: ${e.method}`).toBe(true);
    }
  });
});
