# tdx-bus-cli

🚌 Taiwan TDX Public Transportation Bus CLI tool, powered by TDX API.

Sister project of [tdx-rail-thsr-cli](https://github.com/lis186/tdx-rail-thsr-cli).
Covers all 79 endpoints across CityBus + InterCityBus from TDX V3 Swagger.

> **Status**: 🚧 Phase 1 of 6 — scaffold + health command. Implementation in progress.

## Phase plan

| Phase | Scope |
|---|---|
| 1 | Scaffold + health command + vitest coverage gate |
| 2 | Core service layer + 5 representative endpoints + types/api.ts |
| 3 | 12 static categories (~28 endpoints) |
| 4 | 8 route/schedule categories (~26 endpoints) |
| 5 | 3 real-time categories incl. 12 streaming endpoints (~24 endpoints) |
| 6 | Polish, README full, e2e tests, publish prep |

## Quick start

_Filled in Phase 6._

```bash
# Phase 1 only:
npm install
cp .env.example .env  # then fill TDX_CLIENT_ID / TDX_CLIENT_SECRET
npm run build
node dist/index.js health
```

## Streaming reconnaissance (recorded 2026-05-02)

從 `/v2/Bus/EstimatedTimeOfArrival/Streaming/InterCity?$format=JSON&$top=1` 用 `curl -i -N` 試打：

```
HTTP/2 200
server: nginx
date: Sat, 02 May 2026 04:04:18 GMT
content-type: application/json; charset=utf-8
content-length: 648
vary: Accept-Encoding
ratelimit-limit: 5
ratelimit-remaining: 4
ratelimit-reset: 1
x-ratelimit-limit-second: 5
x-ratelimit-remaining-second: 4
last-modified: Sat, 02 May 2026 04:04:18 GMT
strict-transport-security: max-age=63072000; includeSubDomains; preload
via: kong/2.8.3

[{"PlateNumb":"KKA-9995","StopUID":"THB151897","StopID":"151897", ... ,"UpdateTime":"2026-05-02T12:04:18+08:00"}]
```

**結論**：

1. **不是 chunked transfer，不是 SSE，不是 long-polling** — 是普通 finite-length JSON response（`Content-Length: 648`）。
2. 「Streaming」是 TDX 內部命名約定（給「低延遲 / 即時刷新」的 endpoint），HTTP 層上跟其他 endpoint 完全一樣。
3. **Phase 5 不需要任何特殊 streaming 架構**：ofetch / MSW / 既有 OAuth + JSON parse 流程直接套用即可。
4. **Rate limit 5 requests/second**：Phase 4-5 在 bulk fetch 多 endpoint 時要 throttle，否則會撞 429。`x-ratelimit-*` headers 可監聽。
5. `--stream` flag 在 CLI 仍保留作為 endpoint 切換器（決定打 `/Streaming/` 還是 batch path），但 client-side 行為兩者相同。

## Known limitations

### Per-endpoint City enum subsets
Some endpoints accept only a subset of the 22-city union. Discovered cases (Phase 3b smoke, 2026-05-02):

- `/v2/Bus/StationGroup/City/{City}` — accepts ONLY the 14 small cities/counties (Hsinchu, HsinchuCounty, MiaoliCounty, ChanghuaCounty, NantouCounty, YunlinCounty, ChiayiCounty, Chiayi, PingtungCounty, YilanCounty, HualienCounty, TaitungCounty, PenghuCounty, Keelung). **Rejects 6 直轄市** (Taipei / NewTaipei / Taoyuan / Taichung / Tainan / Kaohsiung) with HTTP 400.
- `/v2/Bus/RouteNetwork/City/{City}` — accepts ONLY `Taoyuan`.
- `/v2/Bus/DailyStopTimeTable/City/{City}` — accepts ONLY `Taichung`, `Taoyuan`, `Kaohsiung`.
- `/v2/Bus/DailyTimeTable/City/{City}` — rejects `Taipei` and `NewTaipei`; accepts most other cities (`Taichung`, `Taoyuan`, `Keelung`, `Hsinchu`, `HsinchuCounty`, `MiaoliCounty`, `ChanghuaCounty`, etc.).

These were discovered by Phase 3b/3c real-API smoke (TDX returns 400 with `Message` listing accepted values, e.g. `"City: 'Taipei' is not accepted but Hsinchu, ..."`).

Phase 6 will add a per-endpoint city validator that catches these client-side instead of round-tripping. Until then, calling these methods with an unsupported city returns a TDX 400 with a helpful message listing accepted values.

## License

MIT
