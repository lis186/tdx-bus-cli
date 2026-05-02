# tdx-bus-cli

🚌 Taiwan TDX Public Transportation Bus CLI — covers all **79 endpoints** of
the [TDX Bus V3 API](https://tdx.transportdata.tw/api-service) (CityBus +
InterCityBus).

[![Tests](https://img.shields.io/badge/tests-166%20passed-brightgreen)]()
[![Coverage](https://img.shields.io/badge/coverage-98.87%25%20lines-green)]()
[![Endpoints](https://img.shields.io/badge/endpoints-79%2F79-brightgreen)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)]()
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-green)]()

Sister project of [tdx-rail-thsr-cli](https://github.com/lis186/tdx-rail-thsr-cli).
Same architecture (commands / lib / services / data / types), just much
larger API surface.

## Features

- **All 79 endpoints** wired up via a registry-driven auto-dispatcher
  (no per-category boilerplate).
- **OAuth client_credentials** with in-memory token cache + concurrency-safe
  promise lock + 401 retry.
- **22 cities** resolvable by code (`Taipei`), 中文 (`台北`, `高雄`), English
  name (`New Taipei`), or fuzzy match (`Tapei` → `Taipei`).
- **OData query support** (`$filter`, `$top`, `$skip`, `$orderby`, `$select`)
  on every endpoint.
- **Streaming** real-time endpoints transparently supported (in TDX,
  "Streaming" is just a cache-friendly URL variant; payload is regular JSON).
- **Two output formats**: pretty JSON for pipelines, `cli-table3` for humans.
- **Strict TypeScript** + 100% method coverage on the API client (verified
  by an invariant test that compares the registry × `TDXApiClient.prototype`
  × the swagger spec).

## Quick start

```bash
# 1. Install
git clone https://github.com/lis186/tdx-bus-cli.git
cd tdx-bus-cli
npm install
npm run build

# 2. Configure credentials (free from https://tdx.transportdata.tw/)
cp .env.example .env
# edit TDX_CLIENT_ID / TDX_CLIENT_SECRET

# 3. Verify
node dist/index.js health
# → ✅ TDX API connection successful

# 4. Try it
node dist/index.js operator intercity --top 3
node dist/index.js alert city 台北 --format table
node dist/index.js eta city Taipei 307 --top 5
```

After `npm link` (or `npm install -g .`), the binary is exposed as `bus`:

```bash
bus operator intercity --top 3
bus eta intercity 1822 --stream
```

## Command structure

```
bus <category-kebab> city <city> [<route>]   [--stream] [-f json|table] [OData...]
bus <category-kebab> intercity [<route>]     [--stream] [-f json|table] [OData...]
bus vehicle                                  (no-arg variant)
bus health
```

**City** can be the canonical code (`Taipei`), Chinese name (`台北市`, `台北`,
`高雄`), English name (`New Taipei`), 3-letter alias (`tpe`, `khh`), or a typo
within Levenshtein distance ≤ 2.

**`[route]`** is `RouteName` for most categories (e.g. `307`, `1822`). For
`s2s-travel-time` it's `RouteID`.

**`--stream`** picks the `/Streaming/` URL variant for ETA / RealTime*
categories. The response payload is identical (verified end-to-end); the URL
just hits TDX's lower-latency cache tier.

**Aliases**: four high-frequency long category names also accept short forms
(canonical still works; `--help` shows both):

| Canonical | Alias |
|---|---|
| `estimated-time-of-arrival` | `eta` |
| `real-time-by-frequency` | `rt-freq` |
| `real-time-near-stop` | `rt-near` |
| `s2s-travel-time` | `s2s` |

```bash
bus eta intercity 1822 --top 5         # same as `bus estimated-time-of-arrival ...`
bus rt-freq city Taipei 307 --stream   # same as `bus real-time-by-frequency ...`
```

Other categories already have short canonical names (`alert`, `news`,
`route`, `stop`, etc.) and don't need aliases.

### All 23 categories

| `bus <command>` | Endpoints | Notes |
|---|---:|---|
| `alert` | 2 | 服務異動公告 |
| `data-version` | 2 | 資料版本（單一物件，非陣列） |
| `news` | 2 | 業者新聞 |
| `operator` | 2 | 營運業者清單 |
| `station` | 2 | 站位（StationGroup 上層） |
| `station-group` | 2 | 站位群組 |
| `stop` | 2 | 站牌（路線單向上的牌位） |
| `vehicle` | 2 | 車輛資料；無參數變體存在 |
| `route` | 4 | 路線基本資料 |
| `route-fare` | 4 | 路線票價 |
| `route-tpass` | 4 | 行政院通行證費率 |
| `route-network` | 2 | 路線拓撲（City only） |
| `display-stop-of-route` | 2 | 站牌顯示用 (City only) |
| `daily-stop-time-table` | 2 | 站別每日時刻表 (City only) |
| `daily-time-table` | 4 | 每日班表 |
| `schedule` | 4 | 路線班表 |
| `shape` | 4 | 路線軌跡 |
| `stop-of-route` | 4 | 路線停靠站 |
| `first-last-trip-info` | 3 | 頭末班車（InterCity 無 ByName） |
| `s2s-travel-time` | 2 | 站對站旅行時間（用 `<RouteID>`，alias `s2s`） |
| `estimated-time-of-arrival` | 8 | 預估到站；`--stream` 有 4 變體 |
| `real-time-by-frequency` | 8 | 即時班次（A1）；`--stream` 有 4 變體 |
| `real-time-near-stop` | 8 | 即時站牌動態（A2）；`--stream` 有 4 變體 |

Total: **79 endpoints**.

## OData examples

```bash
# top N
bus operator intercity --top 5

# filter
bus operator intercity --filter "OperatorID eq '0001'"

# select fields
bus stop intercity --select "StopUID,StopName" --top 10

# order
bus operator intercity --orderby "OperatorID desc" --top 10

# combine
bus alert city Taipei \
    --filter "Status eq 1" \
    --orderby "PublishTime desc" \
    --top 20 \
    --format table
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
3. **不需要任何特殊 streaming 架構**：ofetch / 既有 OAuth + JSON parse 流程直接套用即可。
4. **Rate limit 5 requests/second**：bulk fetch 多 endpoint 時要 throttle，否則會撞 429。`x-ratelimit-*` headers 可監聽。
5. `--stream` flag 在 CLI 仍保留作為 endpoint 切換器（決定打 `/Streaming/` 還是 batch path），但 client-side 行為兩者相同。

## Known limitations

### Per-endpoint City enum subsets

Some endpoints accept only a subset of the 22-city union. Discovered cases (Phase 3b smoke, 2026-05-02):

- `/v2/Bus/StationGroup/City/{City}` — accepts ONLY the 14 small cities/counties (Hsinchu, HsinchuCounty, MiaoliCounty, ChanghuaCounty, NantouCounty, YunlinCounty, ChiayiCounty, Chiayi, PingtungCounty, YilanCounty, HualienCounty, TaitungCounty, PenghuCounty, Keelung). **Rejects 6 直轄市** (Taipei / NewTaipei / Taoyuan / Taichung / Tainan / Kaohsiung) with HTTP 400.
- `/v2/Bus/RouteNetwork/City/{City}` — accepts ONLY `Taoyuan`.
- `/v2/Bus/DailyStopTimeTable/City/{City}` — accepts ONLY `Taichung`, `Taoyuan`, `Kaohsiung`.
- `/v2/Bus/DailyTimeTable/City/{City}` — rejects `Taipei` and `NewTaipei`; accepts most other cities (`Taichung`, `Taoyuan`, `Keelung`, `Hsinchu`, `HsinchuCounty`, `MiaoliCounty`, `ChanghuaCounty`, etc.).

These were discovered by Phase 3b/3c real-API smoke (TDX returns 400 with `Message` listing accepted values, e.g. `"City: 'Taipei' is not accepted but Hsinchu, ..."`).

A future enhancement may add a per-endpoint city validator that catches these client-side instead of round-tripping. Until then, calling these methods with an unsupported city returns a TDX 400 with a helpful message listing accepted values — `tdx-bus-cli` surfaces it as `error: TDX API error: 400 ...`.

## Architecture

```
src/
├── index.ts                  # entry: dotenv + cli.parse(argv)
├── cli.ts                    # Command tree assembly (health + auto)
├── commands/
│   ├── health.ts             # bus health
│   └── auto.ts               # registry-driven dispatcher (23 categories)
├── lib/
│   ├── city-resolver.ts      # 22-city fuzzy match
│   └── output-formatter.ts   # JSON / cli-table3 rendering
├── services/
│   ├── api.ts                # TDXApiClient: 79 methods + 401 retry + OData
│   ├── token-store.ts        # Promise-locked OAuth cache
│   ├── config.ts             # .env reader
│   └── endpoints.ts          # 79-entry declarative registry (single source of truth)
├── types/
│   └── api.ts                # 35+ hand-crafted PTX schema interfaces
└── data/
    └── cities.ts             # 22 cities × { code, zh, en, aliases }

scripts/
└── extract-types-from-swagger.ts   # build-time helper (NOT runtime)
```

### Key invariants enforced by tests

`tests/integration/coverage-invariant.test.ts` runs three checks every CI:

1. **Registry × Swagger parity** — every `ENDPOINTS[i].path` exists in
   `tests/fixtures/swagger-paths.json`, and every swagger path appears in
   `ENDPOINTS`. Catches drift if a swagger update adds new endpoints.
2. **Registry × Prototype parity** — every method named in
   `IMPLEMENTED_METHODS` exists as a function on `TDXApiClient.prototype`,
   AND every prototype method matching a registry method name is registered
   in `IMPLEMENTED_METHODS`. Catches typos and forgotten registrations.
3. **Final gate** — `IMPLEMENTED_METHODS.size === 79`. Currently passing.

## Development

```bash
npm run dev -- operator intercity --top 1   # tsx hot-run, no build
npm run build                                # tsc → dist/
npm run typecheck                            # strict tsc --noEmit
npm test                                     # vitest run
npm run test:watch                           # vitest watch
npm run test:coverage                        # vitest + v8 coverage gate
```

### Testing strategy

- **Fixtures**: `tests/fixtures/*.json` — hand-crafted minimal samples per
  schema, plus `swagger-paths.json` (the 79-path reference set).
- **Unit tests**: `tests/unit/*.test.ts` — pure logic
  (city-resolver, output-formatter, token-store, config, cli, auto).
- **Integration tests**: `tests/integration/api-phase*.test.ts` per phase +
  `cli-dispatch.test.ts` for end-to-end CLI behaviour, all driven by
  [MSW v2](https://mswjs.io/) intercepting the OAuth + endpoint URLs.
- **Coverage gate**: vitest `thresholds` configured per directory (locked at
  Phase 1, never relaxed):
  - global: `90% lines / 85% branches / 90% funcs / 90% stmts`
  - `src/lib/**`: `95 / 90 / 95 / 95`
  - `src/services/**`: `90 / 85 / 90 / 90`
  - `src/commands/**`: `85 / 80 / 85 / 85`
- **CI build fails** if any threshold isn't met.

## Reference

- [TDX Open Data Platform](https://tdx.transportdata.tw/)
- [TDX Bus V3 Swagger](https://tdx.transportdata.tw/webapi/File/Swagger/V3/2998e851-81d0-40f5-b26d-77e2f5ac4118)
- [tdx-rail-thsr-cli](https://github.com/lis186/tdx-rail-thsr-cli) — sister project for THSR

## License

MIT
