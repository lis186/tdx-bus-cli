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

// ---------- EstimatedTimeOfArrival (batch + streaming use same schema) ----------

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
