/**
 * Hand-crafted type aliases for TDX Bus V3 PTX schemas.
 *
 * Source: /tmp/tdx-bus-swagger/spec.json (downloaded 2026-05-02)
 * https://tdx.transportdata.tw/webapi/File/Swagger/V3/2998e851-81d0-40f5-b26d-77e2f5ac4118
 *
 * Naming convention (decided Phase 2, see scripts/extract-types-from-swagger.ts):
 * - Drop the `PTX.Service.DTO.{Domain}.Specification.V{N}.` prefix.
 * - Drop the trailing version suffix (e.g. `BusRoute4` → `BusRoute`).
 * - Keep nested embedded types inline (no top-level alias for tiny shapes).
 *
 * Phase 2 implements types for these endpoints' responses (5 + 1 from Phase 1):
 *   /v2/Bus/Operator/InterCity (Phase 1, Operator)
 *   /v2/Bus/Vehicle (BusVehicleInfo)
 *   /v2/Bus/Station/InterCity (BusStation)
 *   /v2/Bus/Route/InterCity (BusRoute)
 *   /v2/Bus/EstimatedTimeOfArrival/InterCity (BusN1EstimateTime)
 *   /v2/Bus/EstimatedTimeOfArrival/Streaming/InterCity (BusN1EstimateTime, same schema)
 *
 * Phase 3-5 will append more types as endpoints are implemented.
 */

// ---------- Shared base types ----------

/** Bilingual name (Zh_tw + En). Most TDX Bus textual fields use this. */
export interface NameType {
  Zh_tw: string;
  En: string;
}

/** WGS84 geographic point. */
export interface PointType {
  PositionLon: number;
  PositionLat: number;
  GeoHash?: string;
}

// ---------- Operator (Phase 1) ----------

export interface BusOperator {
  OperatorID: string;
  OperatorName: NameType;
  OperatorCode: string;
  OperatorNo: string;
  UpdateTime: string;
}

// ---------- Vehicle ----------

export interface BusVehicleInfo {
  PlateNumb: string;
  OperatorID: string;
  OperatorCode: string;
  OperatorNo?: string | null;
  VehicleClass: number;
  VehicleType: number;
  CardReaderLayout: number;
  IsElectric: number;
  IsHybrid: number;
  IsLowFloor: number;
  HasLiftOrRamp: number;
  HasWifi: number;
  InBoxID?: string | null;
  PurchaseTime?: string | null;
  UpdateTime: string;
}

// ---------- Station ----------

export interface BusStation {
  StationUID: string;
  StationID: string;
  StationName: NameType;
  StationPosition: PointType;
  StationAddress?: string | null;
  StationGroupID: string;
  Stops: BusStationStop[];
  LocationCityCode?: string | null;
  Bearing?: string | null;
  UpdateTime: string;
  VersionID?: number;
}

/** Embedded inside BusStation.Stops. */
export interface BusStationStop {
  StopUID: string;
  StopID: string;
  StopName: NameType;
  RouteUID: string;
  RouteID: string;
  RouteName: NameType;
}

// ---------- Route ----------

export interface BusRoute {
  RouteUID: string;
  RouteID: string;
  HasSubRoutes: boolean;
  Operators: BusRouteOperator[];
  AuthorityID: string;
  ProviderID: string;
  SubRoutes: BusSubRoute[];
  BusRouteType?: number;
  RouteName: NameType;
  DepartureStopNameZh?: string;
  DepartureStopNameEn?: string;
  DestinationStopNameZh?: string;
  DestinationStopNameEn?: string;
  TicketPriceDescriptionZh?: string;
  TicketPriceDescriptionEn?: string;
  FareBufferZoneDescriptionZh?: string;
  FareBufferZoneDescriptionEn?: string;
  RouteMapImageUrl?: string;
  City?: string;
  CityCode?: string;
  UpdateTime: string;
  VersionID?: number;
}

export interface BusRouteOperator {
  OperatorID: string;
  OperatorName: NameType;
  OperatorCode?: string | null;
  OperatorNo: string;
}

export interface BusSubRoute {
  SubRouteUID: string;
  SubRouteID: string;
  OperatorIDs?: string[];
  SubRouteName: NameType;
  Headsign?: string | null;
  HeadsignEn?: string | null;
  Direction: number;
  FirstBusTime?: string | null;
  LastBusTime?: string | null;
  HolidayFirstBusTime?: string | null;
  HolidayLastBusTime?: string | null;
  SubRouteType?: number;
}

// ---------- Phase 5b: Real-time vehicle data (frequency + near-stop) ----------

/**
 * RealTimeByFrequency — A1 data: frequency-based real-time vehicle position.
 * Used by both /v2/Bus/RealTimeByFrequency/* and the Streaming variants
 * (which return identical JSON; Streaming is just TDX's internal cache hint).
 */
export interface BusA1Data {
  PlateNumb: string;
  OperatorID?: string | null;
  OperatorNo?: string | null;
  RouteUID?: string | null;
  RouteID?: string | null;
  RouteName?: NameType | null;
  SubRouteUID?: string | null;
  SubRouteID?: string | null;
  SubRouteName?: NameType | null;
  Direction?: number | null;
  BusPosition?: PointType | null;
  Speed?: number | null;
  Azimuth?: number | null;
  DutyStatus?: number | null;
  BusStatus?: number | null;
  MessageType?: number | null;
  GPSTime: string;
  TransTime?: string | null;
  SrcRecTime?: string | null;
  SrcTransTime?: string | null;
  SrcUpdateTime?: string | null;
  UpdateTime: string;
}

/**
 * RealTimeNearStop — A2 data: vehicle proximity to a specific stop.
 * Used by both /v2/Bus/RealTimeNearStop/* and the Streaming variants.
 */
export interface BusA2Data {
  PlateNumb: string;
  OperatorID?: string | null;
  OperatorNo?: string | null;
  RouteUID?: string | null;
  RouteID?: string | null;
  RouteName?: NameType | null;
  SubRouteUID?: string | null;
  SubRouteID?: string | null;
  SubRouteName?: NameType | null;
  Direction: number;
  StopUID?: string | null;
  StopID?: string | null;
  StopName?: NameType | null;
  StopSequence: number;
  MessageType?: number | null;
  DutyStatus?: number | null;
  BusStatus?: number | null;
  A2EventType?: number | null;
  GPSTime: string;
  TripStartTimeType: number;
  TripStartTime?: string | null;
  TransTime?: string | null;
  SrcRecTime?: string | null;
  SrcTransTime?: string | null;
  SrcUpdateTime?: string | null;
  UpdateTime: string;
}

// ---------- EstimatedTimeOfArrival (batch + streaming use same schema) ----------

// ---------- Phase 4c: StopOfRoute / S2STravelTime ----------

export interface BusStopOfRouteOperator {
  OperatorID: string;
  OperatorName?: NameType;
  OperatorCode?: string;
}

export interface BusStopOfRouteStop {
  StopUID: string;
  StopID: string;
  StopName: NameType;
  StopBoarding?: number | null;
  StopSequence: number;
  StopPosition: PointType;
  StationID?: string | null;
  StationGroupID?: string;
  LocationCityCode?: string | null;
}

export interface BusStopOfRoute {
  RouteUID: string;
  RouteID: string;
  RouteName: NameType;
  Operators?: BusStopOfRouteOperator[] | null;
  SubRouteUID: string;
  SubRouteID: string;
  SubRouteName: NameType;
  Direction?: number | null;
  City?: string | null;
  CityCode?: string | null;
  Stops: BusStopOfRouteStop[];
  UpdateTime: string;
  VersionID?: number;
}

export interface BusS2STravelTimeRow {
  StopUID: string;
  RunTime: number;
  StopTime: number;
}

export interface BusS2STravelTime {
  RouteUID: string;
  RouteID: string;
  SubRouteUID: string;
  SubRouteID: string;
  Direction: number;
  TravelTimes?: BusS2STravelTimeRow[];
  UpdateTime: string;
}

// ---------- Phase 4b: DailyTimeTable / Schedule / Shape ----------

export interface BusDailyTimeTable {
  BusDate: string;
  RouteUID: string;
  RouteID: string;
  RouteName: NameType;
  OperatorID: string;
  OperatorNo?: string | null;
  OperatorCode?: string | null;
  SubRouteUID?: string | null;
  SubRouteID: string;
  SubRouteName?: NameType | null;
  Direction: number;
  Timetables?: unknown[] | null;
  UpdateTime: string;
}

export interface BusSchedule {
  RouteUID: string;
  RouteID: string;
  RouteName: NameType;
  SubRouteUID: string;
  SubRouteID: string;
  SubRouteName: NameType;
  Direction: number;
  OperatorID?: string | null;
  OperatorCode?: string | null;
  OperatorNo?: string | null;
  Timetables?: unknown[] | null;
  Frequencys?: unknown[] | null;
  UpdateTime: string;
  VersionID?: number;
}

export interface BusShape {
  RouteUID: string;
  RouteID: string;
  RouteName: NameType;
  SubRouteUID: string;
  SubRouteID?: string | null;
  SubRouteName?: NameType | null;
  Direction?: number | null;
  /** WKT LineString. */
  Geometry: string;
  /** Google Maps encoded polyline. */
  EncodedPolyline: string;
  UpdateTime: string;
  VersionID?: number;
}

// ---------- Phase 4a: Route / RouteFare / RouteTPASS ----------

/**
 * Note: Route's nested fare structures (SectionFares / StageFares / ODFares)
 * are large and vary by FarePricingType. Phase 4a types them as `unknown[]`
 * to ship the surface; Phase 6 polish will refine the inner shapes once we
 * have real-API samples per pricing type.
 */
export interface BusRouteFare {
  RouteID: string;
  RouteName?: string | null;
  OperatorID: string;
  OperatorNo?: string | null;
  SubRouteID?: string | null;
  SubRouteName?: string | null;
  FarePricingType: number;
  IsFreeBus: number;
  IsForAllSubRoutes: number;
  SectionFares?: unknown[] | null;
  StageFares?: unknown[] | null;
  ODFares?: unknown[] | null;
  UpdateTime: string;
}

export interface BusRouteTPASSOperator {
  OperatorID: string;
  OperatorName?: NameType;
  OperatorCode?: string;
  TicketDescriptions?: unknown[];
}

export interface BusRouteTPASS {
  RouteID: string;
  RouteName: NameType;
  SubRouteID: string;
  SubRouteName: NameType;
  Operators: BusRouteTPASSOperator[];
  UpdateTime?: string;
  VersionID?: number;
}

// ---------- Phase 3c: RouteNetwork / DailyStopTimeTable / DisplayStopOfRoute / FirstLastTripInfo ----------

export interface BusRouteNetworkSegment {
  Sequence: number;
  FromStationID: string;
  ToStationID: string;
  Distance: number;
}

export interface BusRouteNetwork {
  RouteUID: string;
  RouteID: string;
  RouteName: NameType;
  Segments: BusRouteNetworkSegment[];
  UpdateTime: string;
  VersionID?: number;
}

export interface BusDailyStopTimeTableTimeTable {
  ArrivalTime?: string;
  DepartureTime?: string;
  TripID?: string;
}

export interface BusDailyStopTimeTableStop {
  StopUID: string;
  StopID: string;
  StopName: NameType;
  TimeTables?: BusDailyStopTimeTableTimeTable[] | null;
}

export interface BusDailyStopTimeTable {
  BusDate: string;
  RouteUID: string;
  RouteID: string;
  RouteName: NameType;
  OperatorID: string;
  OperatorCode?: string | null;
  SubRouteUID: string;
  SubRouteID: string;
  SubRouteName?: NameType | null;
  DestinationStopID: string;
  DestinationStopName?: NameType | null;
  Stops: BusDailyStopTimeTableStop[];
  UpdateTime: string;
}

export interface BusDisplayStopOfRouteStop {
  StopUID: string;
  StopID: string;
  StopName: NameType;
  StopBoarding?: number | null;
  StopSequence: number;
  StopPosition: PointType;
  StationID?: string | null;
  StationGroupID: string;
  LocationCityCode?: string | null;
}

export interface BusDisplayStopOfRoute {
  RouteUID: string;
  RouteID: string;
  RouteName: NameType;
  Direction: number;
  Stops: BusDisplayStopOfRouteStop[];
  UpdateTime: string;
  VersionID?: number;
}

export interface BusFirstLastTripInfoServiceDay {
  Sunday: number;
  Monday: number;
  Tuesday: number;
  Wednesday: number;
  Thursday: number;
  Friday: number;
  Saturday: number;
  NationalHolidays?: number;
}

export interface BusFirstLastTrip {
  ServiceDay: BusFirstLastTripInfoServiceDay;
  FirstTripDepTime: string;
  LastTripDepTime: string;
}

export interface BusFirstLastTripInfo {
  RouteUID: string;
  RouteID: string;
  RouteName: NameType;
  OperatorID: string;
  OperatorNo?: string | null;
  SubRouteUID: string;
  SubRouteID: string;
  SubRouteName: NameType;
  Direction: number;
  FirstLastTrips: BusFirstLastTrip[];
  UpdateTime: string;
  VersionID?: number;
}

// ---------- Phase 3b: StationGroup / Stop / Vehicle-City / Station-City ----------

export interface BusStationGroup {
  StationGroupUID: string;
  StationGroupID: string;
  StationGroupName: NameType;
  StationGroupPosition: PointType;
  UpdateTime: string;
  VersionID?: number;
}

export interface BusStop {
  StopUID: string;
  StopID: string;
  AuthorityID: string;
  StopName: NameType;
  StopPosition: PointType;
  StopAddress?: string | null;
  Bearing?: string | null;
  StationID?: string | null;
  StationGroupID: string;
  StopDescription?: string | null;
  City?: string | null;
  CityCode?: string | null;
  LocationCityCode?: string | null;
  UpdateTime: string;
  VersionID?: number;
}

// ---------- Phase 3a: Alert / News / DataVersion / Operator (City) ----------

export interface BusAlertScope {
  Operators?: Array<{ OperatorID: string; OperatorName: NameType }> | null;
  Stops?: Array<{ StopUID: string; StopID: string; StopName: NameType }> | null;
  Stations?: Array<{ StationUID: string; StationID: string; StationName: NameType }> | null;
  Routes?: Array<{ RouteUID: string; RouteID: string; RouteName: NameType }> | null;
  SubRoutes?: Array<{ SubRouteUID: string; SubRouteID: string; SubRouteName: NameType }> | null;
  Trips?: Array<{ RouteUID: string; SubRouteUID: string; Direction: number }> | null;
}

export interface BusAlert {
  AlertID: string;
  Title: string;
  Description: string;
  Department: string;
  Status?: number | null;
  Cause?: number | null;
  Effect?: number | null;
  Scope: BusAlertScope;
  AlertURL?: string | null;
  PublishTime?: string | null;
  StartTime: string;
  EndTime: string;
  SrcUpdateTime: string;
  UpdateTime: string;
}

export interface BusNews {
  NewsID: string;
  Language: string;
  Department?: string | null;
  Title: string;
  NewsCategory?: number | null;
  Description: string;
  ContactName?: string | null;
  ContactPhone?: string | null;
  NewsURL?: string | null;
  AttachmentURL?: string | null;
  PublishTime: string;
  StartTime: string;
  EndTime: string;
  SrcUpdateTime?: string | null;
  UpdateTime: string;
}

export interface BusVersion {
  VersionID: number;
  UpdateTime: string;
  UpdateCheckTime: string;
}

// ---------- ETA (batch + streaming use same schema) ----------

export interface BusN1EstimateTime {
  PlateNumb?: string | null;
  StopUID?: string | null;
  StopID?: string | null;
  StopName?: NameType | null;
  RouteUID?: string | null;
  RouteID?: string | null;
  RouteName?: NameType | null;
  SubRouteUID?: string | null;
  SubRouteID?: string | null;
  SubRouteName?: NameType | null;
  Direction: number;
  EstimateTime?: number | null;
  ScheduledTime?: string | null;
  StopCountDown?: number | null;
  CurrentStop?: string | null;
  DestinationStop?: string | null;
  StopSequence?: number | null;
  StopStatus?: number | null;
  MessageType?: number | null;
  NextBusTime?: string | null;
  IsLastBus?: boolean | null;
  DataTime?: string | null;
  SrcUpdateTime?: string | null;
  SrcRecTime?: string | null;
  SrcTransTime?: string | null;
  TransTime?: string | null;
  UpdateTime: string;
}
