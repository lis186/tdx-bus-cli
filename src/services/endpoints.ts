/**
 * Declarative registry of all 79 TDX Bus V3 endpoints.
 *
 * Auto-generated from swagger spec on 2026-05-02 by:
 *   /tmp/tdx-bus-swagger/spec.json (https://tdx.transportdata.tw/webapi/File/Swagger/V3/2998e851-81d0-40f5-b26d-77e2f5ac4118)
 *
 * Single source of truth for: path string, method name on TDXApiClient,
 * response shape (documentation only — not type-enforced), scope, path
 * parameters. To regenerate after a swagger update, see
 * scripts/extract-types-from-swagger.ts (planned for build-time).
 *
 * IMPLEMENTED_METHODS below is updated manually as each Phase ships methods.
 */

export type Scope = 'CityBus' | 'InterCityBus' | 'Both';

export interface EndpointDef {
  readonly path: string;
  readonly category: string;
  readonly method: string;
  readonly responseTypeName: string;
  readonly scope: Scope;
  readonly hasCity: boolean;
  readonly hasRouteName: boolean;
  readonly hasRouteId: boolean;
  readonly streaming: boolean;
}

export const ENDPOINTS = [
  { path: "/v2/Bus/Alert/City/{City}", category: "Alert", method: "getAlertCity", responseTypeName: "BusAlert[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Alert/InterCity", category: "Alert", method: "getAlertInterCity", responseTypeName: "BusAlert[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/DailyStopTimeTable/City/{City}", category: "DailyStopTimeTable", method: "getDailyStopTimeTableCity", responseTypeName: "BusDailyStopTimeTable[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/DailyStopTimeTable/City/{City}/{RouteName}", category: "DailyStopTimeTable", method: "getDailyStopTimeTableCityByName", responseTypeName: "BusDailyStopTimeTable[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/DailyTimeTable/City/{City}", category: "DailyTimeTable", method: "getDailyTimeTableCity", responseTypeName: "BusDailyTimeTable[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/DailyTimeTable/City/{City}/{RouteName}", category: "DailyTimeTable", method: "getDailyTimeTableCityByName", responseTypeName: "BusDailyTimeTable[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/DailyTimeTable/InterCity", category: "DailyTimeTable", method: "getDailyTimeTableInterCity", responseTypeName: "BusDailyTimeTable[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/DailyTimeTable/InterCity/{RouteName}", category: "DailyTimeTable", method: "getDailyTimeTableInterCityByName", responseTypeName: "BusDailyTimeTable[]", scope: "InterCityBus", hasCity: false, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/DataVersion/City/{City}", category: "DataVersion", method: "getDataVersionCity", responseTypeName: "BusVersion", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/DataVersion/InterCity", category: "DataVersion", method: "getDataVersionInterCity", responseTypeName: "BusVersion", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/DisplayStopOfRoute/City/{City}", category: "DisplayStopOfRoute", method: "getDisplayStopOfRouteCity", responseTypeName: "BusDisplayStopOfRoute[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/DisplayStopOfRoute/City/{City}/{RouteName}", category: "DisplayStopOfRoute", method: "getDisplayStopOfRouteCityByName", responseTypeName: "BusDisplayStopOfRoute[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/EstimatedTimeOfArrival/City/{City}", category: "EstimatedTimeOfArrival", method: "getEstimatedTimeOfArrivalCity", responseTypeName: "BusN1EstimateTime[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/EstimatedTimeOfArrival/City/{City}/{RouteName}", category: "EstimatedTimeOfArrival", method: "getEstimatedTimeOfArrivalCityByName", responseTypeName: "BusN1EstimateTime[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/EstimatedTimeOfArrival/InterCity", category: "EstimatedTimeOfArrival", method: "getEstimatedTimeOfArrivalInterCity", responseTypeName: "BusN1EstimateTime[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/EstimatedTimeOfArrival/InterCity/{RouteName}", category: "EstimatedTimeOfArrival", method: "getEstimatedTimeOfArrivalInterCityByName", responseTypeName: "BusN1EstimateTime[]", scope: "InterCityBus", hasCity: false, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/EstimatedTimeOfArrival/Streaming/City/{City}", category: "EstimatedTimeOfArrival", method: "getEstimatedTimeOfArrivalStreamingCity", responseTypeName: "BusN1EstimateTime[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: true },
  { path: "/v2/Bus/EstimatedTimeOfArrival/Streaming/City/{City}/{RouteName}", category: "EstimatedTimeOfArrival", method: "getEstimatedTimeOfArrivalStreamingCityByName", responseTypeName: "BusN1EstimateTime[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: true },
  { path: "/v2/Bus/EstimatedTimeOfArrival/Streaming/InterCity", category: "EstimatedTimeOfArrival", method: "getEstimatedTimeOfArrivalStreamingInterCity", responseTypeName: "BusN1EstimateTime[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: true },
  { path: "/v2/Bus/EstimatedTimeOfArrival/Streaming/InterCity/{RouteName}", category: "EstimatedTimeOfArrival", method: "getEstimatedTimeOfArrivalStreamingInterCityByName", responseTypeName: "BusN1EstimateTime[]", scope: "InterCityBus", hasCity: false, hasRouteName: true, hasRouteId: false, streaming: true },
  { path: "/v2/Bus/FirstLastTripInfo/City/{City}", category: "FirstLastTripInfo", method: "getFirstLastTripInfoCity", responseTypeName: "BusFirstLastTripInfo[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/FirstLastTripInfo/City/{City}/{RouteName}", category: "FirstLastTripInfo", method: "getFirstLastTripInfoCityByName", responseTypeName: "BusFirstLastTripInfo[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/FirstLastTripInfo/InterCity", category: "FirstLastTripInfo", method: "getFirstLastTripInfoInterCity", responseTypeName: "BusFirstLastTripInfo[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/News/City/{City}", category: "News", method: "getNewsCity", responseTypeName: "BusNews[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/News/InterCity", category: "News", method: "getNewsInterCity", responseTypeName: "BusNews[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Operator/City/{City}", category: "Operator", method: "getOperatorCity", responseTypeName: "Operator[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Operator/InterCity", category: "Operator", method: "getOperatorInterCity", responseTypeName: "Operator[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RealTimeByFrequency/City/{City}", category: "RealTimeByFrequency", method: "getRealTimeByFrequencyCity", responseTypeName: "BusA1Data[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RealTimeByFrequency/City/{City}/{RouteName}", category: "RealTimeByFrequency", method: "getRealTimeByFrequencyCityByName", responseTypeName: "BusA1Data[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RealTimeByFrequency/InterCity", category: "RealTimeByFrequency", method: "getRealTimeByFrequencyInterCity", responseTypeName: "BusA1Data[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RealTimeByFrequency/InterCity/{RouteName}", category: "RealTimeByFrequency", method: "getRealTimeByFrequencyInterCityByName", responseTypeName: "BusA1Data[]", scope: "InterCityBus", hasCity: false, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RealTimeByFrequency/Streaming/City/{City}", category: "RealTimeByFrequency", method: "getRealTimeByFrequencyStreamingCity", responseTypeName: "BusA1Data[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: true },
  { path: "/v2/Bus/RealTimeByFrequency/Streaming/City/{City}/{RouteName}", category: "RealTimeByFrequency", method: "getRealTimeByFrequencyStreamingCityByName", responseTypeName: "BusA1Data[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: true },
  { path: "/v2/Bus/RealTimeByFrequency/Streaming/InterCity", category: "RealTimeByFrequency", method: "getRealTimeByFrequencyStreamingInterCity", responseTypeName: "BusA1Data[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: true },
  { path: "/v2/Bus/RealTimeByFrequency/Streaming/InterCity/{RouteName}", category: "RealTimeByFrequency", method: "getRealTimeByFrequencyStreamingInterCityByName", responseTypeName: "BusA1Data[]", scope: "InterCityBus", hasCity: false, hasRouteName: true, hasRouteId: false, streaming: true },
  { path: "/v2/Bus/RealTimeNearStop/City/{City}", category: "RealTimeNearStop", method: "getRealTimeNearStopCity", responseTypeName: "BusA2Data[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RealTimeNearStop/City/{City}/{RouteName}", category: "RealTimeNearStop", method: "getRealTimeNearStopCityByName", responseTypeName: "BusA2Data[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RealTimeNearStop/InterCity", category: "RealTimeNearStop", method: "getRealTimeNearStopInterCity", responseTypeName: "BusA2Data[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RealTimeNearStop/InterCity/{RouteName}", category: "RealTimeNearStop", method: "getRealTimeNearStopInterCityByName", responseTypeName: "BusA2Data[]", scope: "InterCityBus", hasCity: false, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RealTimeNearStop/Streaming/City/{City}", category: "RealTimeNearStop", method: "getRealTimeNearStopStreamingCity", responseTypeName: "BusA2Data[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: true },
  { path: "/v2/Bus/RealTimeNearStop/Streaming/City/{City}/{RouteName}", category: "RealTimeNearStop", method: "getRealTimeNearStopStreamingCityByName", responseTypeName: "BusA2Data[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: true },
  { path: "/v2/Bus/RealTimeNearStop/Streaming/InterCity", category: "RealTimeNearStop", method: "getRealTimeNearStopStreamingInterCity", responseTypeName: "BusA2Data[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: true },
  { path: "/v2/Bus/RealTimeNearStop/Streaming/InterCity/{RouteName}", category: "RealTimeNearStop", method: "getRealTimeNearStopStreamingInterCityByName", responseTypeName: "BusA2Data[]", scope: "InterCityBus", hasCity: false, hasRouteName: true, hasRouteId: false, streaming: true },
  { path: "/v2/Bus/Route/City/{City}", category: "Route", method: "getRouteCity", responseTypeName: "BusRoute[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Route/City/{City}/{RouteName}", category: "Route", method: "getRouteCityByName", responseTypeName: "BusRoute[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Route/InterCity", category: "Route", method: "getRouteInterCity", responseTypeName: "BusRoute[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Route/InterCity/{RouteName}", category: "Route", method: "getRouteInterCityByName", responseTypeName: "BusRoute[]", scope: "InterCityBus", hasCity: false, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RouteFare/City/{City}", category: "RouteFare", method: "getRouteFareCity", responseTypeName: "BusRouteFare[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RouteFare/City/{City}/{RouteName}", category: "RouteFare", method: "getRouteFareCityByName", responseTypeName: "BusRouteFare[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RouteFare/InterCity", category: "RouteFare", method: "getRouteFareInterCity", responseTypeName: "BusRouteFare[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RouteFare/InterCity/{RouteName}", category: "RouteFare", method: "getRouteFareInterCityByName", responseTypeName: "BusRouteFare[]", scope: "InterCityBus", hasCity: false, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RouteNetwork/City/{City}", category: "RouteNetwork", method: "getRouteNetworkCity", responseTypeName: "BusRouteNetwork[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RouteNetwork/City/{City}/{RouteName}", category: "RouteNetwork", method: "getRouteNetworkCityByName", responseTypeName: "BusRouteNetwork[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RouteTPASS/City/{City}", category: "RouteTPASS", method: "getRouteTPASSCity", responseTypeName: "BusRouteTPASS[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RouteTPASS/City/{City}/{RouteName}", category: "RouteTPASS", method: "getRouteTPASSCityByName", responseTypeName: "BusRouteTPASS[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RouteTPASS/InterCity", category: "RouteTPASS", method: "getRouteTPASSInterCity", responseTypeName: "BusRouteTPASS[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/RouteTPASS/InterCity/{RouteName}", category: "RouteTPASS", method: "getRouteTPASSInterCityByName", responseTypeName: "BusRouteTPASS[]", scope: "InterCityBus", hasCity: false, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/S2STravelTime/City/{City}/{RouteID}", category: "S2STravelTime", method: "getS2STravelTimeCityById", responseTypeName: "BusS2STravelTime[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: true, streaming: false },
  { path: "/v2/Bus/S2STravelTime/InterCity/{RouteID}", category: "S2STravelTime", method: "getS2STravelTimeInterCityById", responseTypeName: "BusS2STravelTime[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: true, streaming: false },
  { path: "/v2/Bus/Schedule/City/{City}", category: "Schedule", method: "getScheduleCity", responseTypeName: "BusSchedule[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Schedule/City/{City}/{RouteName}", category: "Schedule", method: "getScheduleCityByName", responseTypeName: "BusSchedule[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Schedule/InterCity", category: "Schedule", method: "getScheduleInterCity", responseTypeName: "BusSchedule[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Schedule/InterCity/{RouteName}", category: "Schedule", method: "getScheduleInterCityByName", responseTypeName: "BusSchedule[]", scope: "InterCityBus", hasCity: false, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Shape/City/{City}", category: "Shape", method: "getShapeCity", responseTypeName: "BusShape[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Shape/City/{City}/{RouteName}", category: "Shape", method: "getShapeCityByName", responseTypeName: "BusShape[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Shape/InterCity", category: "Shape", method: "getShapeInterCity", responseTypeName: "BusShape[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Shape/InterCity/{RouteName}", category: "Shape", method: "getShapeInterCityByName", responseTypeName: "BusShape[]", scope: "InterCityBus", hasCity: false, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Station/City/{City}", category: "Station", method: "getStationCity", responseTypeName: "BusStation[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Station/InterCity", category: "Station", method: "getStationInterCity", responseTypeName: "BusStation[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/StationGroup/City/{City}", category: "StationGroup", method: "getStationGroupCity", responseTypeName: "BusStationGroup[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/StationGroup/InterCity", category: "StationGroup", method: "getStationGroupInterCity", responseTypeName: "BusStationGroup[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Stop/City/{City}", category: "Stop", method: "getStopCity", responseTypeName: "BusStop[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Stop/InterCity", category: "Stop", method: "getStopInterCity", responseTypeName: "BusStop[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/StopOfRoute/City/{City}", category: "StopOfRoute", method: "getStopOfRouteCity", responseTypeName: "BusStopOfRoute[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/StopOfRoute/City/{City}/{RouteName}", category: "StopOfRoute", method: "getStopOfRouteCityByName", responseTypeName: "BusStopOfRoute[]", scope: "CityBus", hasCity: true, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/StopOfRoute/InterCity", category: "StopOfRoute", method: "getStopOfRouteInterCity", responseTypeName: "BusStopOfRoute[]", scope: "InterCityBus", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/StopOfRoute/InterCity/{RouteName}", category: "StopOfRoute", method: "getStopOfRouteInterCityByName", responseTypeName: "BusStopOfRoute[]", scope: "InterCityBus", hasCity: false, hasRouteName: true, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Vehicle", category: "Vehicle", method: "getVehicle", responseTypeName: "BusVehicleInfo[]", scope: "Both", hasCity: false, hasRouteName: false, hasRouteId: false, streaming: false },
  { path: "/v2/Bus/Vehicle/City/{City}", category: "Vehicle", method: "getVehicleCity", responseTypeName: "BusVehicleInfo[]", scope: "CityBus", hasCity: true, hasRouteName: false, hasRouteId: false, streaming: false },
] as const satisfies readonly EndpointDef[];

export type MethodName = (typeof ENDPOINTS)[number]['method'];

/**
 * Category-level CLI aliases for commands that have unwieldy auto-derived
 * kebab names. The canonical command name (e.g. `estimated-time-of-arrival`)
 * still tracks the swagger category 1:1 — necessary for the registry × swagger
 * invariant — but power users can type the alias instead.
 *
 * Decision (Phase 6c, 2026-05-03): only the four high-frequency families get
 * aliases. Short canonical names (`alert`, `news`, `route`, `stop`, etc.)
 * don't need them. See README "Command structure" for rationale.
 */
export const CATEGORY_ALIASES: Readonly<Record<string, string>> = {
  EstimatedTimeOfArrival: 'eta',
  RealTimeByFrequency: 'rt-freq',
  RealTimeNearStop: 'rt-near',
  S2STravelTime: 's2s',
};

const ENDPOINT_BY_METHOD: Record<string, EndpointDef> = Object.fromEntries(
  ENDPOINTS.map((e) => [e.method, e])
);

/** Look up endpoint metadata by method name (compile-time-checked when MethodName is used). */
export function endpoint(method: MethodName): EndpointDef {
  const e = ENDPOINT_BY_METHOD[method];
  if (!e) throw new Error(`Unknown endpoint method: ${method}`);
  return e;
}

/**
 * Methods that have a real implementation on TDXApiClient.
 * Update this set in each Phase as methods land.
 *
 * Phase 1 (1): getOperatorInterCity
 * Phase 2 (+5): getVehicle, getStationInterCity, getRouteInterCity,
 *   getEstimatedTimeOfArrivalInterCity, getEstimatedTimeOfArrivalStreamingInterCity
 */
export const IMPLEMENTED_METHODS = new Set<MethodName>([
  // Phase 1 (1)
  'getOperatorInterCity',
  // Phase 2 (+5)
  'getVehicle',
  'getStationInterCity',
  'getRouteInterCity',
  'getEstimatedTimeOfArrivalInterCity',
  'getEstimatedTimeOfArrivalStreamingInterCity',
  // Phase 3a (+7)
  'getAlertCity',
  'getAlertInterCity',
  'getNewsCity',
  'getNewsInterCity',
  'getDataVersionCity',
  'getDataVersionInterCity',
  'getOperatorCity',
  // Phase 3b (+6)
  'getStationCity',
  'getStationGroupCity',
  'getStationGroupInterCity',
  'getStopCity',
  'getStopInterCity',
  'getVehicleCity',
  // Phase 3c (+9)
  'getRouteNetworkCity',
  'getRouteNetworkCityByName',
  'getDailyStopTimeTableCity',
  'getDailyStopTimeTableCityByName',
  'getDisplayStopOfRouteCity',
  'getDisplayStopOfRouteCityByName',
  'getFirstLastTripInfoCity',
  'getFirstLastTripInfoCityByName',
  'getFirstLastTripInfoInterCity',
  // Phase 4a (+11)
  'getRouteCity',
  'getRouteCityByName',
  'getRouteInterCityByName',
  'getRouteFareCity',
  'getRouteFareCityByName',
  'getRouteFareInterCity',
  'getRouteFareInterCityByName',
  'getRouteTPASSCity',
  'getRouteTPASSCityByName',
  'getRouteTPASSInterCity',
  'getRouteTPASSInterCityByName',
  // Phase 4b (+12)
  'getDailyTimeTableCity',
  'getDailyTimeTableCityByName',
  'getDailyTimeTableInterCity',
  'getDailyTimeTableInterCityByName',
  'getScheduleCity',
  'getScheduleCityByName',
  'getScheduleInterCity',
  'getScheduleInterCityByName',
  'getShapeCity',
  'getShapeCityByName',
  'getShapeInterCity',
  'getShapeInterCityByName',
  // Phase 4c (+6)
  'getStopOfRouteCity',
  'getStopOfRouteCityByName',
  'getStopOfRouteInterCity',
  'getStopOfRouteInterCityByName',
  'getS2STravelTimeCityById',
  'getS2STravelTimeInterCityById',
  // Phase 5a (+6)
  'getEstimatedTimeOfArrivalCity',
  'getEstimatedTimeOfArrivalCityByName',
  'getEstimatedTimeOfArrivalInterCityByName',
  'getEstimatedTimeOfArrivalStreamingCity',
  'getEstimatedTimeOfArrivalStreamingCityByName',
  'getEstimatedTimeOfArrivalStreamingInterCityByName',
  // Phase 5b (+16) — full 79/79
  'getRealTimeByFrequencyCity',
  'getRealTimeByFrequencyCityByName',
  'getRealTimeByFrequencyInterCity',
  'getRealTimeByFrequencyInterCityByName',
  'getRealTimeByFrequencyStreamingCity',
  'getRealTimeByFrequencyStreamingCityByName',
  'getRealTimeByFrequencyStreamingInterCity',
  'getRealTimeByFrequencyStreamingInterCityByName',
  'getRealTimeNearStopCity',
  'getRealTimeNearStopCityByName',
  'getRealTimeNearStopInterCity',
  'getRealTimeNearStopInterCityByName',
  'getRealTimeNearStopStreamingCity',
  'getRealTimeNearStopStreamingCityByName',
  'getRealTimeNearStopStreamingInterCity',
  'getRealTimeNearStopStreamingInterCityByName',
]);

/** Derived: paths of currently-implemented endpoints. */
export const IMPLEMENTED_ENDPOINTS: readonly string[] = ENDPOINTS
  .filter((e) => IMPLEMENTED_METHODS.has(e.method))
  .map((e) => e.path);

