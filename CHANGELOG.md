# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-05-03

Initial release. All 79 endpoints of TDX Public Transportation Bus V3 API
implemented and verified end-to-end against the live TDX service.

### Added
- **API client** (`src/services/api.ts`) — `TDXApiClient` with all 79
  endpoint methods, OAuth2 client_credentials flow, in-memory token cache
  with promise-locked refresh, and 401 retry path.
- **Endpoint registry** (`src/services/endpoints.ts`) — 79-entry single
  source of truth (path × method × scope × params × streaming) plus typed
  `MethodName` string-literal union and `CATEGORY_ALIASES` map.
- **CLI** — registry-driven auto-dispatcher exposing 23 top-level
  commands (`bus alert city <city>`, `bus eta intercity 1822 --stream`,
  …) plus health probe; supports JSON or `cli-table3` output, OData query
  flags (`--filter`, `--top`, `--skip`, `--orderby`, `--select`), and
  short-form aliases for high-frequency categories (`eta`, `rt-freq`,
  `rt-near`, `s2s`).
- **City resolver** — 22-city union (6 直轄市 + 16 縣市) with bilingual
  labels, alias table, and fuzzy match (Levenshtein ≤ 2).
- **Hand-crafted PTX schema types** — 35+ TypeScript interfaces matching
  the swagger schemas (`BusOperator`, `BusStation`, `BusRoute`,
  `BusN1EstimateTime`, `BusA1Data`, `BusA2Data`, …).
- **Tests** — 178 unit + integration tests via vitest + MSW; 9 e2e tests
  spawning the built binary against the real TDX API. Coverage 99% lines
  / 94.5% branches with per-directory thresholds enforced in CI.
- **Coverage invariant** — automated check that the registry, swagger
  fixture, and `TDXApiClient.prototype` stay in sync (registry × swagger
  × prototype parity).

### Known limitations
- Some endpoints accept only a subset of the 22-city enum (e.g.
  `RouteNetwork/City/Taoyuan` only); see README "Known limitations".
- TDX rate-limits at 5 requests/second per client; no built-in
  throttling — callers doing bulk fetches must sleep between calls.
- Streaming endpoints are regular finite-length JSON (verified
  2026-05-02), not chunked / SSE; the `--stream` flag is a URL switch,
  not a transport mode.
