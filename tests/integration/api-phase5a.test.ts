import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { TDXApiClient } from '../../src/services/api.js';
import etaFixture from '../fixtures/eta-intercity.json' with { type: 'json' };

const TOKEN_URL =
  'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const BASE = 'https://tdx.transportdata.tw/api/basic';

const tokenHandler = http.post(TOKEN_URL, () =>
  HttpResponse.json({ access_token: 'mock', expires_in: 3600, token_type: 'Bearer' })
);

const handlers = [
  tokenHandler,
  http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/City/:city`, () => HttpResponse.json(etaFixture)),
  http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/City/:city/:route`, () =>
    HttpResponse.json(etaFixture)
  ),
  http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/InterCity/:route`, () =>
    HttpResponse.json(etaFixture)
  ),
  http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/Streaming/City/:city`, () =>
    HttpResponse.json(etaFixture)
  ),
  http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/Streaming/City/:city/:route`, () =>
    HttpResponse.json(etaFixture)
  ),
  http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/Streaming/InterCity/:route`, () =>
    HttpResponse.json(etaFixture)
  ),
];

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers(...handlers));
afterAll(() => server.close());

describe('Phase 5a endpoints (ETA City + Streaming + ByName)', () => {
  let client: TDXApiClient;
  beforeAll(() => {
    client = new TDXApiClient('id', 'secret');
  });

  it('getEstimatedTimeOfArrivalCity hits /City/{City}', async () => {
    const r = await client.getEstimatedTimeOfArrivalCity('Taipei');
    expect(r[0]?.PlateNumb).toBe('KKA-9995');
  });

  it('getEstimatedTimeOfArrivalCityByName hits /City/{City}/{RouteName}', async () => {
    let captured: URL | undefined;
    server.use(
      http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/City/:city/:route`, ({ request }) => {
        captured = new URL(request.url);
        return HttpResponse.json(etaFixture);
      })
    );
    await client.getEstimatedTimeOfArrivalCityByName('Taipei', '307');
    expect(captured?.pathname).toBe('/api/basic/v2/Bus/EstimatedTimeOfArrival/City/Taipei/307');
  });

  it('getEstimatedTimeOfArrivalInterCityByName works', async () => {
    const r = await client.getEstimatedTimeOfArrivalInterCityByName('1822');
    expect(r[0]?.RouteID).toBe('1122');
  });

  it('getEstimatedTimeOfArrivalStreamingCity returns same shape as batch', async () => {
    const r = await client.getEstimatedTimeOfArrivalStreamingCity('Taipei');
    expect(r[0]?.EstimateTime).toBe(3085);
  });

  it('getEstimatedTimeOfArrivalStreamingCityByName works', async () => {
    let captured: URL | undefined;
    server.use(
      http.get(`${BASE}/v2/Bus/EstimatedTimeOfArrival/Streaming/City/:city/:route`, ({ request }) => {
        captured = new URL(request.url);
        return HttpResponse.json(etaFixture);
      })
    );
    await client.getEstimatedTimeOfArrivalStreamingCityByName('Taipei', '307');
    expect(captured?.pathname).toBe(
      '/api/basic/v2/Bus/EstimatedTimeOfArrival/Streaming/City/Taipei/307'
    );
  });

  it('getEstimatedTimeOfArrivalStreamingInterCityByName works', async () => {
    const r = await client.getEstimatedTimeOfArrivalStreamingInterCityByName('1822');
    expect(Array.isArray(r)).toBe(true);
  });
});
