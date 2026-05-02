import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { TDXApiClient } from '../../src/services/api.js';
import dttFixture from '../fixtures/daily-time-table.json' with { type: 'json' };
import scheduleFixture from '../fixtures/schedule.json' with { type: 'json' };
import shapeFixture from '../fixtures/shape.json' with { type: 'json' };

const TOKEN_URL =
  'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const BASE = 'https://tdx.transportdata.tw/api/basic';

const tokenHandler = http.post(TOKEN_URL, () =>
  HttpResponse.json({ access_token: 'mock', expires_in: 3600, token_type: 'Bearer' })
);

const handlers = [
  tokenHandler,
  // DailyTimeTable
  http.get(`${BASE}/v2/Bus/DailyTimeTable/City/:city`, () => HttpResponse.json(dttFixture)),
  http.get(`${BASE}/v2/Bus/DailyTimeTable/City/:city/:route`, () => HttpResponse.json(dttFixture)),
  http.get(`${BASE}/v2/Bus/DailyTimeTable/InterCity`, () => HttpResponse.json(dttFixture)),
  http.get(`${BASE}/v2/Bus/DailyTimeTable/InterCity/:route`, () => HttpResponse.json(dttFixture)),
  // Schedule
  http.get(`${BASE}/v2/Bus/Schedule/City/:city`, () => HttpResponse.json(scheduleFixture)),
  http.get(`${BASE}/v2/Bus/Schedule/City/:city/:route`, () => HttpResponse.json(scheduleFixture)),
  http.get(`${BASE}/v2/Bus/Schedule/InterCity`, () => HttpResponse.json(scheduleFixture)),
  http.get(`${BASE}/v2/Bus/Schedule/InterCity/:route`, () => HttpResponse.json(scheduleFixture)),
  // Shape
  http.get(`${BASE}/v2/Bus/Shape/City/:city`, () => HttpResponse.json(shapeFixture)),
  http.get(`${BASE}/v2/Bus/Shape/City/:city/:route`, () => HttpResponse.json(shapeFixture)),
  http.get(`${BASE}/v2/Bus/Shape/InterCity`, () => HttpResponse.json(shapeFixture)),
  http.get(`${BASE}/v2/Bus/Shape/InterCity/:route`, () => HttpResponse.json(shapeFixture)),
];

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers(...handlers));
afterAll(() => server.close());

describe('Phase 4b endpoints (DailyTimeTable / Schedule / Shape)', () => {
  let client: TDXApiClient;
  beforeAll(() => {
    client = new TDXApiClient('id', 'secret');
  });

  it('getDailyTimeTableCity returns BusDailyTimeTable[]', async () => {
    const r = await client.getDailyTimeTableCity('Taipei');
    expect(r[0]?.BusDate).toBe('2026-05-02');
    expect(r[0]?.Direction).toBe(0);
  });

  it('getDailyTimeTableCityByName works', async () => {
    const r = await client.getDailyTimeTableCityByName('Taipei', '307');
    expect(r[0]?.RouteID).toBe('307');
  });

  it('getDailyTimeTableInterCity works', async () => {
    const r = await client.getDailyTimeTableInterCity({ top: 1 });
    expect(Array.isArray(r)).toBe(true);
  });

  it('getDailyTimeTableInterCityByName works', async () => {
    const r = await client.getDailyTimeTableInterCityByName('1822');
    expect(r[0]?.OperatorID).toBe('0001');
  });

  it('getScheduleCity returns BusSchedule[] with Frequencys', async () => {
    const r = await client.getScheduleCity('Taipei');
    expect(Array.isArray(r[0]?.Frequencys)).toBe(true);
    expect(r[0]?.RouteID).toBe('307');
  });

  it('getScheduleCityByName works', async () => {
    const r = await client.getScheduleCityByName('Taipei', '307');
    expect(r[0]?.RouteID).toBe('307');
  });

  it('getScheduleInterCity works', async () => {
    const r = await client.getScheduleInterCity({ top: 1 });
    expect(r[0]?.RouteName.En).toBe('307');
  });

  it('getScheduleInterCityByName works', async () => {
    const r = await client.getScheduleInterCityByName('307');
    expect(r[0]?.SubRouteID).toBe('30700');
  });

  it('getShapeCity returns BusShape[] with WKT geometry + encoded polyline', async () => {
    const r = await client.getShapeCity('Taipei');
    expect(r[0]?.Geometry).toContain('LINESTRING');
    expect(r[0]?.EncodedPolyline).toBeTruthy();
  });

  it('getShapeCityByName works', async () => {
    const r = await client.getShapeCityByName('Taipei', '307');
    expect(r[0]?.RouteID).toBe('307');
  });

  it('getShapeInterCity works', async () => {
    const r = await client.getShapeInterCity({ top: 1 });
    expect(r[0]?.Direction).toBe(0);
  });

  it('getShapeInterCityByName works', async () => {
    const r = await client.getShapeInterCityByName('307');
    expect(r[0]?.EncodedPolyline).toBeTruthy();
  });
});
