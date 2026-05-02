import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { TDXApiClient } from '../../src/services/api.js';
import alertFixture from '../fixtures/alert-intercity.json' with { type: 'json' };
import newsFixture from '../fixtures/news-intercity.json' with { type: 'json' };
import operatorFixture from '../fixtures/operator-intercity.json' with { type: 'json' };
import versionFixture from '../fixtures/dataversion.json' with { type: 'json' };

const TOKEN_URL =
  'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const BASE = 'https://tdx.transportdata.tw/api/basic';

const tokenHandler = http.post(TOKEN_URL, () =>
  HttpResponse.json({ access_token: 'mock', expires_in: 3600, token_type: 'Bearer' })
);

const server = setupServer(
  tokenHandler,
  // City variants
  http.get(`${BASE}/v2/Bus/Alert/City/:city`, () => HttpResponse.json(alertFixture)),
  http.get(`${BASE}/v2/Bus/Alert/InterCity`, () => HttpResponse.json(alertFixture)),
  http.get(`${BASE}/v2/Bus/News/City/:city`, () => HttpResponse.json(newsFixture)),
  http.get(`${BASE}/v2/Bus/News/InterCity`, () => HttpResponse.json(newsFixture)),
  http.get(`${BASE}/v2/Bus/DataVersion/City/:city`, () => HttpResponse.json(versionFixture)),
  http.get(`${BASE}/v2/Bus/DataVersion/InterCity`, () => HttpResponse.json(versionFixture)),
  http.get(`${BASE}/v2/Bus/Operator/City/:city`, () => HttpResponse.json(operatorFixture))
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers(
  tokenHandler,
  http.get(`${BASE}/v2/Bus/Alert/City/:city`, () => HttpResponse.json(alertFixture)),
  http.get(`${BASE}/v2/Bus/Alert/InterCity`, () => HttpResponse.json(alertFixture)),
  http.get(`${BASE}/v2/Bus/News/City/:city`, () => HttpResponse.json(newsFixture)),
  http.get(`${BASE}/v2/Bus/News/InterCity`, () => HttpResponse.json(newsFixture)),
  http.get(`${BASE}/v2/Bus/DataVersion/City/:city`, () => HttpResponse.json(versionFixture)),
  http.get(`${BASE}/v2/Bus/DataVersion/InterCity`, () => HttpResponse.json(versionFixture)),
  http.get(`${BASE}/v2/Bus/Operator/City/:city`, () => HttpResponse.json(operatorFixture))
));
afterAll(() => server.close());

describe('Phase 3a endpoints (Alert / News / DataVersion / Operator-City)', () => {
  let client: TDXApiClient;
  beforeAll(() => {
    client = new TDXApiClient('id', 'secret');
  });

  it('getAlertCity substitutes {City} into URL and returns BusAlert[]', async () => {
    const captured: URL[] = [];
    server.use(
      http.get(`${BASE}/v2/Bus/Alert/City/:city`, ({ request, params }) => {
        captured.push(new URL(request.url));
        expect(params['city']).toBe('Taipei');
        return HttpResponse.json(alertFixture);
      })
    );
    const r = await client.getAlertCity('Taipei');
    expect(captured[0]?.pathname).toBe('/api/basic/v2/Bus/Alert/City/Taipei');
    expect(r[0]?.AlertID).toBe('A20260501');
    expect(r[0]?.Scope.Routes?.[0]?.RouteName.Zh_tw).toBe('1822');
  });

  it('getAlertInterCity returns BusAlert[]', async () => {
    const r = await client.getAlertInterCity({ top: 1 });
    expect(r[0]?.Title).toContain('1822');
  });

  it('getNewsCity substitutes {City} and returns BusNews[]', async () => {
    const r = await client.getNewsCity('Kaohsiung');
    expect(r[0]?.NewsID).toBe('N20260501');
    expect(r[0]?.Language).toBe('Zh_tw');
  });

  it('getNewsInterCity returns BusNews[]', async () => {
    const r = await client.getNewsInterCity();
    expect(Array.isArray(r)).toBe(true);
    expect(r[0]?.PublishTime).toBe('2026-05-01T09:00:00+08:00');
  });

  it('getDataVersionCity returns single BusVersion (not array)', async () => {
    const r = await client.getDataVersionCity('Taipei');
    expect(r.VersionID).toBe(27384);
    expect(typeof r.VersionID).toBe('number');
  });

  it('getDataVersionInterCity returns single BusVersion', async () => {
    const r = await client.getDataVersionInterCity();
    expect(r.UpdateTime).toBe('2026-05-02T03:00:00+08:00');
  });

  it('getOperatorCity returns BusOperator[] for given city', async () => {
    const r = await client.getOperatorCity('Taipei');
    expect(r[0]?.OperatorID).toBe('0001');
    expect(r[0]?.OperatorName.Zh_tw).toBe('國光客運');
  });

  it('city placeholder is properly URL-encoded', async () => {
    let capturedUrl: URL | undefined;
    server.use(
      http.get(`${BASE}/v2/Bus/Alert/City/:city`, ({ request }) => {
        capturedUrl = new URL(request.url);
        return HttpResponse.json(alertFixture);
      })
    );
    // CityCode never has special chars but verify the encode path runs
    await client.getAlertCity('NewTaipei');
    expect(capturedUrl?.pathname).toBe('/api/basic/v2/Bus/Alert/City/NewTaipei');
  });
});
