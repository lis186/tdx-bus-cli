import { $fetch, FetchError } from 'ofetch';
import { TokenStore } from './token-store.js';
import { endpoint, IMPLEMENTED_ENDPOINTS, IMPLEMENTED_METHODS, type MethodName } from './endpoints.js';
export type { MethodName } from './endpoints.js';
import type { CityCode } from '../data/cities.js';
import type {
  BusA1Data,
  BusA2Data,
  BusAlert,
  BusDailyStopTimeTable,
  BusDailyTimeTable,
  BusDisplayStopOfRoute,
  BusFirstLastTripInfo,
  BusN1EstimateTime,
  BusNews,
  BusOperator,
  BusRoute,
  BusRouteFare,
  BusRouteNetwork,
  BusRouteTPASS,
  BusS2STravelTime,
  BusSchedule,
  BusShape,
  BusStation,
  BusStationGroup,
  BusStop,
  BusStopOfRoute,
  BusVehicleInfo,
  BusVersion,
} from '../types/api.js';

export interface TokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
}

export interface HealthResult {
  status: 'healthy' | 'unhealthy';
  message: string;
}

/** Re-exported for the coverage-invariant test and external observers. */
export { IMPLEMENTED_ENDPOINTS, IMPLEMENTED_METHODS };

const TDX_BASE_URL = 'https://tdx.transportdata.tw/api/basic';
const TDX_AUTH_URL =
  'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';

export interface ODataOptions {
  filter?: string;
  top?: number;
  skip?: number;
  orderby?: string;
  select?: string;
}

export class TDXApiClient {
  private readonly tokenStore: TokenStore;

  constructor(private readonly clientId: string, private readonly clientSecret: string) {
    this.tokenStore = new TokenStore(() => this.fetchToken());
  }

  // ---------- OAuth ----------

  private async fetchToken(): Promise<{ access_token: string; expires_in: number }> {
    const response = await $fetch<TokenResponse>(TDX_AUTH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: this.clientId,
        client_secret: this.clientSecret,
      }).toString(),
    });
    return { access_token: response.access_token, expires_in: response.expires_in };
  }

  async getAccessToken(): Promise<string> {
    return this.tokenStore.get();
  }

  // ---------- Generic GET helper ----------

  /**
   * GET a JSON endpoint with OData params and OAuth bearer.
   *
   * On 401 (token rejected mid-flight, e.g. server-side revocation or stale
   * cache), invalidate token and retry once. Pre-mortem mitigation against
   * stale-token edge cases not caught by 60s pre-expiry refresh.
   */
  private async getJson<T>(
    path: string,
    query: Record<string, string | number> = {},
    retried = false
  ): Promise<T> {
    const token = await this.tokenStore.get();
    const params = new URLSearchParams({ $format: 'JSON', ...stringifyValues(query) });
    try {
      return await $fetch<T>(`${TDX_BASE_URL}${path}?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
    } catch (e) {
      if (!retried && isUnauthorized(e)) {
        this.tokenStore.invalidate();
        return this.getJson<T>(path, query, true);
      }
      throw e;
    }
  }

  /** Substitute {placeholder} segments in a registry path. */
  private buildPath(method: MethodName, params: Record<string, string> = {}): string {
    let path = endpoint(method).path;
    for (const [k, v] of Object.entries(params)) {
      path = path.replace(`{${k}}`, encodeURIComponent(v));
    }
    return path;
  }

  // ---------- Endpoint methods (paths sourced from registry, no duplication) ----------

  async getOperatorInterCity(opts: ODataOptions = {}): Promise<BusOperator[]> {
    return this.getJson<BusOperator[]>(endpoint('getOperatorInterCity').path, odataParams(opts));
  }

  async getVehicle(opts: ODataOptions = {}): Promise<BusVehicleInfo[]> {
    return this.getJson<BusVehicleInfo[]>(endpoint('getVehicle').path, odataParams(opts));
  }

  async getStationInterCity(opts: ODataOptions = {}): Promise<BusStation[]> {
    return this.getJson<BusStation[]>(endpoint('getStationInterCity').path, odataParams(opts));
  }

  async getRouteInterCity(opts: ODataOptions = {}): Promise<BusRoute[]> {
    return this.getJson<BusRoute[]>(endpoint('getRouteInterCity').path, odataParams(opts));
  }

  async getEstimatedTimeOfArrivalInterCity(opts: ODataOptions = {}): Promise<BusN1EstimateTime[]> {
    return this.getJson<BusN1EstimateTime[]>(
      endpoint('getEstimatedTimeOfArrivalInterCity').path,
      odataParams(opts)
    );
  }

  /**
   * Streaming endpoint. Despite the URL segment, response is a regular JSON
   * array with finite Content-Length (verified 2026-05-02 via curl recon, see
   * README "Streaming reconnaissance"). Same shape as batch ETA.
   */
  async getEstimatedTimeOfArrivalStreamingInterCity(
    opts: ODataOptions = {}
  ): Promise<BusN1EstimateTime[]> {
    return this.getJson<BusN1EstimateTime[]>(
      endpoint('getEstimatedTimeOfArrivalStreamingInterCity').path,
      odataParams(opts)
    );
  }

  // ---------- Phase 3a: Alert / News / DataVersion / Operator (City) ----------

  async getAlertCity(city: CityCode, opts: ODataOptions = {}): Promise<BusAlert[]> {
    return this.getJson<BusAlert[]>(this.buildPath('getAlertCity', { City: city }), odataParams(opts));
  }

  async getAlertInterCity(opts: ODataOptions = {}): Promise<BusAlert[]> {
    return this.getJson<BusAlert[]>(endpoint('getAlertInterCity').path, odataParams(opts));
  }

  async getNewsCity(city: CityCode, opts: ODataOptions = {}): Promise<BusNews[]> {
    return this.getJson<BusNews[]>(this.buildPath('getNewsCity', { City: city }), odataParams(opts));
  }

  async getNewsInterCity(opts: ODataOptions = {}): Promise<BusNews[]> {
    return this.getJson<BusNews[]>(endpoint('getNewsInterCity').path, odataParams(opts));
  }

  async getDataVersionCity(city: CityCode, opts: ODataOptions = {}): Promise<BusVersion> {
    return this.getJson<BusVersion>(
      this.buildPath('getDataVersionCity', { City: city }),
      odataParams(opts)
    );
  }

  async getDataVersionInterCity(opts: ODataOptions = {}): Promise<BusVersion> {
    return this.getJson<BusVersion>(endpoint('getDataVersionInterCity').path, odataParams(opts));
  }

  async getOperatorCity(city: CityCode, opts: ODataOptions = {}): Promise<BusOperator[]> {
    return this.getJson<BusOperator[]>(
      this.buildPath('getOperatorCity', { City: city }),
      odataParams(opts)
    );
  }

  // ---------- Phase 3b: Station-City / StationGroup / Stop / Vehicle-City ----------

  async getStationCity(city: CityCode, opts: ODataOptions = {}): Promise<BusStation[]> {
    return this.getJson<BusStation[]>(
      this.buildPath('getStationCity', { City: city }),
      odataParams(opts)
    );
  }

  async getStationGroupCity(city: CityCode, opts: ODataOptions = {}): Promise<BusStationGroup[]> {
    return this.getJson<BusStationGroup[]>(
      this.buildPath('getStationGroupCity', { City: city }),
      odataParams(opts)
    );
  }

  async getStationGroupInterCity(opts: ODataOptions = {}): Promise<BusStationGroup[]> {
    return this.getJson<BusStationGroup[]>(
      endpoint('getStationGroupInterCity').path,
      odataParams(opts)
    );
  }

  async getStopCity(city: CityCode, opts: ODataOptions = {}): Promise<BusStop[]> {
    return this.getJson<BusStop[]>(this.buildPath('getStopCity', { City: city }), odataParams(opts));
  }

  async getStopInterCity(opts: ODataOptions = {}): Promise<BusStop[]> {
    return this.getJson<BusStop[]>(endpoint('getStopInterCity').path, odataParams(opts));
  }

  async getVehicleCity(city: CityCode, opts: ODataOptions = {}): Promise<BusVehicleInfo[]> {
    return this.getJson<BusVehicleInfo[]>(
      this.buildPath('getVehicleCity', { City: city }),
      odataParams(opts)
    );
  }

  // ---------- Phase 3c: RouteNetwork / DailyStopTimeTable / DisplayStopOfRoute / FirstLastTripInfo ----------

  async getRouteNetworkCity(city: CityCode, opts: ODataOptions = {}): Promise<BusRouteNetwork[]> {
    return this.getJson<BusRouteNetwork[]>(
      this.buildPath('getRouteNetworkCity', { City: city }),
      odataParams(opts)
    );
  }

  async getRouteNetworkCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusRouteNetwork[]> {
    return this.getJson<BusRouteNetwork[]>(
      this.buildPath('getRouteNetworkCityByName', { City: city, RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getDailyStopTimeTableCity(
    city: CityCode,
    opts: ODataOptions = {}
  ): Promise<BusDailyStopTimeTable[]> {
    return this.getJson<BusDailyStopTimeTable[]>(
      this.buildPath('getDailyStopTimeTableCity', { City: city }),
      odataParams(opts)
    );
  }

  async getDailyStopTimeTableCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusDailyStopTimeTable[]> {
    return this.getJson<BusDailyStopTimeTable[]>(
      this.buildPath('getDailyStopTimeTableCityByName', { City: city, RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getDisplayStopOfRouteCity(
    city: CityCode,
    opts: ODataOptions = {}
  ): Promise<BusDisplayStopOfRoute[]> {
    return this.getJson<BusDisplayStopOfRoute[]>(
      this.buildPath('getDisplayStopOfRouteCity', { City: city }),
      odataParams(opts)
    );
  }

  async getDisplayStopOfRouteCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusDisplayStopOfRoute[]> {
    return this.getJson<BusDisplayStopOfRoute[]>(
      this.buildPath('getDisplayStopOfRouteCityByName', { City: city, RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getFirstLastTripInfoCity(
    city: CityCode,
    opts: ODataOptions = {}
  ): Promise<BusFirstLastTripInfo[]> {
    return this.getJson<BusFirstLastTripInfo[]>(
      this.buildPath('getFirstLastTripInfoCity', { City: city }),
      odataParams(opts)
    );
  }

  async getFirstLastTripInfoCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusFirstLastTripInfo[]> {
    return this.getJson<BusFirstLastTripInfo[]>(
      this.buildPath('getFirstLastTripInfoCityByName', { City: city, RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getFirstLastTripInfoInterCity(opts: ODataOptions = {}): Promise<BusFirstLastTripInfo[]> {
    return this.getJson<BusFirstLastTripInfo[]>(
      endpoint('getFirstLastTripInfoInterCity').path,
      odataParams(opts)
    );
  }

  // ---------- Phase 4a: Route (City variants) / RouteFare / RouteTPASS ----------

  async getRouteCity(city: CityCode, opts: ODataOptions = {}): Promise<BusRoute[]> {
    return this.getJson<BusRoute[]>(
      this.buildPath('getRouteCity', { City: city }),
      odataParams(opts)
    );
  }

  async getRouteCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusRoute[]> {
    return this.getJson<BusRoute[]>(
      this.buildPath('getRouteCityByName', { City: city, RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getRouteInterCityByName(routeName: string, opts: ODataOptions = {}): Promise<BusRoute[]> {
    return this.getJson<BusRoute[]>(
      this.buildPath('getRouteInterCityByName', { RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getRouteFareCity(city: CityCode, opts: ODataOptions = {}): Promise<BusRouteFare[]> {
    return this.getJson<BusRouteFare[]>(
      this.buildPath('getRouteFareCity', { City: city }),
      odataParams(opts)
    );
  }

  async getRouteFareCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusRouteFare[]> {
    return this.getJson<BusRouteFare[]>(
      this.buildPath('getRouteFareCityByName', { City: city, RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getRouteFareInterCity(opts: ODataOptions = {}): Promise<BusRouteFare[]> {
    return this.getJson<BusRouteFare[]>(
      endpoint('getRouteFareInterCity').path,
      odataParams(opts)
    );
  }

  async getRouteFareInterCityByName(
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusRouteFare[]> {
    return this.getJson<BusRouteFare[]>(
      this.buildPath('getRouteFareInterCityByName', { RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getRouteTPASSCity(city: CityCode, opts: ODataOptions = {}): Promise<BusRouteTPASS[]> {
    return this.getJson<BusRouteTPASS[]>(
      this.buildPath('getRouteTPASSCity', { City: city }),
      odataParams(opts)
    );
  }

  async getRouteTPASSCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusRouteTPASS[]> {
    return this.getJson<BusRouteTPASS[]>(
      this.buildPath('getRouteTPASSCityByName', { City: city, RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getRouteTPASSInterCity(opts: ODataOptions = {}): Promise<BusRouteTPASS[]> {
    return this.getJson<BusRouteTPASS[]>(
      endpoint('getRouteTPASSInterCity').path,
      odataParams(opts)
    );
  }

  async getRouteTPASSInterCityByName(
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusRouteTPASS[]> {
    return this.getJson<BusRouteTPASS[]>(
      this.buildPath('getRouteTPASSInterCityByName', { RouteName: routeName }),
      odataParams(opts)
    );
  }

  // ---------- Phase 4b: DailyTimeTable / Schedule / Shape ----------

  async getDailyTimeTableCity(
    city: CityCode,
    opts: ODataOptions = {}
  ): Promise<BusDailyTimeTable[]> {
    return this.getJson<BusDailyTimeTable[]>(
      this.buildPath('getDailyTimeTableCity', { City: city }),
      odataParams(opts)
    );
  }

  async getDailyTimeTableCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusDailyTimeTable[]> {
    return this.getJson<BusDailyTimeTable[]>(
      this.buildPath('getDailyTimeTableCityByName', { City: city, RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getDailyTimeTableInterCity(opts: ODataOptions = {}): Promise<BusDailyTimeTable[]> {
    return this.getJson<BusDailyTimeTable[]>(
      endpoint('getDailyTimeTableInterCity').path,
      odataParams(opts)
    );
  }

  async getDailyTimeTableInterCityByName(
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusDailyTimeTable[]> {
    return this.getJson<BusDailyTimeTable[]>(
      this.buildPath('getDailyTimeTableInterCityByName', { RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getScheduleCity(city: CityCode, opts: ODataOptions = {}): Promise<BusSchedule[]> {
    return this.getJson<BusSchedule[]>(
      this.buildPath('getScheduleCity', { City: city }),
      odataParams(opts)
    );
  }

  async getScheduleCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusSchedule[]> {
    return this.getJson<BusSchedule[]>(
      this.buildPath('getScheduleCityByName', { City: city, RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getScheduleInterCity(opts: ODataOptions = {}): Promise<BusSchedule[]> {
    return this.getJson<BusSchedule[]>(endpoint('getScheduleInterCity').path, odataParams(opts));
  }

  async getScheduleInterCityByName(
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusSchedule[]> {
    return this.getJson<BusSchedule[]>(
      this.buildPath('getScheduleInterCityByName', { RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getShapeCity(city: CityCode, opts: ODataOptions = {}): Promise<BusShape[]> {
    return this.getJson<BusShape[]>(
      this.buildPath('getShapeCity', { City: city }),
      odataParams(opts)
    );
  }

  async getShapeCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusShape[]> {
    return this.getJson<BusShape[]>(
      this.buildPath('getShapeCityByName', { City: city, RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getShapeInterCity(opts: ODataOptions = {}): Promise<BusShape[]> {
    return this.getJson<BusShape[]>(endpoint('getShapeInterCity').path, odataParams(opts));
  }

  async getShapeInterCityByName(
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusShape[]> {
    return this.getJson<BusShape[]>(
      this.buildPath('getShapeInterCityByName', { RouteName: routeName }),
      odataParams(opts)
    );
  }

  // ---------- Phase 4c: StopOfRoute / S2STravelTime ----------

  async getStopOfRouteCity(city: CityCode, opts: ODataOptions = {}): Promise<BusStopOfRoute[]> {
    return this.getJson<BusStopOfRoute[]>(
      this.buildPath('getStopOfRouteCity', { City: city }),
      odataParams(opts)
    );
  }

  async getStopOfRouteCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusStopOfRoute[]> {
    return this.getJson<BusStopOfRoute[]>(
      this.buildPath('getStopOfRouteCityByName', { City: city, RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getStopOfRouteInterCity(opts: ODataOptions = {}): Promise<BusStopOfRoute[]> {
    return this.getJson<BusStopOfRoute[]>(
      endpoint('getStopOfRouteInterCity').path,
      odataParams(opts)
    );
  }

  async getStopOfRouteInterCityByName(
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusStopOfRoute[]> {
    return this.getJson<BusStopOfRoute[]>(
      this.buildPath('getStopOfRouteInterCityByName', { RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getS2STravelTimeCityById(
    city: CityCode,
    routeId: string,
    opts: ODataOptions = {}
  ): Promise<BusS2STravelTime[]> {
    return this.getJson<BusS2STravelTime[]>(
      this.buildPath('getS2STravelTimeCityById', { City: city, RouteID: routeId }),
      odataParams(opts)
    );
  }

  async getS2STravelTimeInterCityById(
    routeId: string,
    opts: ODataOptions = {}
  ): Promise<BusS2STravelTime[]> {
    return this.getJson<BusS2STravelTime[]>(
      this.buildPath('getS2STravelTimeInterCityById', { RouteID: routeId }),
      odataParams(opts)
    );
  }

  // ---------- Phase 5a: ETA City variants + Streaming + InterCity-ByName ----------

  async getEstimatedTimeOfArrivalCity(
    city: CityCode,
    opts: ODataOptions = {}
  ): Promise<BusN1EstimateTime[]> {
    return this.getJson<BusN1EstimateTime[]>(
      this.buildPath('getEstimatedTimeOfArrivalCity', { City: city }),
      odataParams(opts)
    );
  }

  async getEstimatedTimeOfArrivalCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusN1EstimateTime[]> {
    return this.getJson<BusN1EstimateTime[]>(
      this.buildPath('getEstimatedTimeOfArrivalCityByName', { City: city, RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getEstimatedTimeOfArrivalInterCityByName(
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusN1EstimateTime[]> {
    return this.getJson<BusN1EstimateTime[]>(
      this.buildPath('getEstimatedTimeOfArrivalInterCityByName', { RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getEstimatedTimeOfArrivalStreamingCity(
    city: CityCode,
    opts: ODataOptions = {}
  ): Promise<BusN1EstimateTime[]> {
    return this.getJson<BusN1EstimateTime[]>(
      this.buildPath('getEstimatedTimeOfArrivalStreamingCity', { City: city }),
      odataParams(opts)
    );
  }

  async getEstimatedTimeOfArrivalStreamingCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusN1EstimateTime[]> {
    return this.getJson<BusN1EstimateTime[]>(
      this.buildPath('getEstimatedTimeOfArrivalStreamingCityByName', {
        City: city,
        RouteName: routeName,
      }),
      odataParams(opts)
    );
  }

  async getEstimatedTimeOfArrivalStreamingInterCityByName(
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusN1EstimateTime[]> {
    return this.getJson<BusN1EstimateTime[]>(
      this.buildPath('getEstimatedTimeOfArrivalStreamingInterCityByName', { RouteName: routeName }),
      odataParams(opts)
    );
  }

  // ---------- Phase 5b: RealTimeByFrequency + RealTimeNearStop (16 endpoints, full 79/79) ----------

  async getRealTimeByFrequencyCity(city: CityCode, opts: ODataOptions = {}): Promise<BusA1Data[]> {
    return this.getJson<BusA1Data[]>(
      this.buildPath('getRealTimeByFrequencyCity', { City: city }),
      odataParams(opts)
    );
  }

  async getRealTimeByFrequencyCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusA1Data[]> {
    return this.getJson<BusA1Data[]>(
      this.buildPath('getRealTimeByFrequencyCityByName', { City: city, RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getRealTimeByFrequencyInterCity(opts: ODataOptions = {}): Promise<BusA1Data[]> {
    return this.getJson<BusA1Data[]>(
      endpoint('getRealTimeByFrequencyInterCity').path,
      odataParams(opts)
    );
  }

  async getRealTimeByFrequencyInterCityByName(
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusA1Data[]> {
    return this.getJson<BusA1Data[]>(
      this.buildPath('getRealTimeByFrequencyInterCityByName', { RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getRealTimeByFrequencyStreamingCity(
    city: CityCode,
    opts: ODataOptions = {}
  ): Promise<BusA1Data[]> {
    return this.getJson<BusA1Data[]>(
      this.buildPath('getRealTimeByFrequencyStreamingCity', { City: city }),
      odataParams(opts)
    );
  }

  async getRealTimeByFrequencyStreamingCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusA1Data[]> {
    return this.getJson<BusA1Data[]>(
      this.buildPath('getRealTimeByFrequencyStreamingCityByName', {
        City: city,
        RouteName: routeName,
      }),
      odataParams(opts)
    );
  }

  async getRealTimeByFrequencyStreamingInterCity(opts: ODataOptions = {}): Promise<BusA1Data[]> {
    return this.getJson<BusA1Data[]>(
      endpoint('getRealTimeByFrequencyStreamingInterCity').path,
      odataParams(opts)
    );
  }

  async getRealTimeByFrequencyStreamingInterCityByName(
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusA1Data[]> {
    return this.getJson<BusA1Data[]>(
      this.buildPath('getRealTimeByFrequencyStreamingInterCityByName', { RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getRealTimeNearStopCity(city: CityCode, opts: ODataOptions = {}): Promise<BusA2Data[]> {
    return this.getJson<BusA2Data[]>(
      this.buildPath('getRealTimeNearStopCity', { City: city }),
      odataParams(opts)
    );
  }

  async getRealTimeNearStopCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusA2Data[]> {
    return this.getJson<BusA2Data[]>(
      this.buildPath('getRealTimeNearStopCityByName', { City: city, RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getRealTimeNearStopInterCity(opts: ODataOptions = {}): Promise<BusA2Data[]> {
    return this.getJson<BusA2Data[]>(
      endpoint('getRealTimeNearStopInterCity').path,
      odataParams(opts)
    );
  }

  async getRealTimeNearStopInterCityByName(
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusA2Data[]> {
    return this.getJson<BusA2Data[]>(
      this.buildPath('getRealTimeNearStopInterCityByName', { RouteName: routeName }),
      odataParams(opts)
    );
  }

  async getRealTimeNearStopStreamingCity(
    city: CityCode,
    opts: ODataOptions = {}
  ): Promise<BusA2Data[]> {
    return this.getJson<BusA2Data[]>(
      this.buildPath('getRealTimeNearStopStreamingCity', { City: city }),
      odataParams(opts)
    );
  }

  async getRealTimeNearStopStreamingCityByName(
    city: CityCode,
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusA2Data[]> {
    return this.getJson<BusA2Data[]>(
      this.buildPath('getRealTimeNearStopStreamingCityByName', {
        City: city,
        RouteName: routeName,
      }),
      odataParams(opts)
    );
  }

  async getRealTimeNearStopStreamingInterCity(opts: ODataOptions = {}): Promise<BusA2Data[]> {
    return this.getJson<BusA2Data[]>(
      endpoint('getRealTimeNearStopStreamingInterCity').path,
      odataParams(opts)
    );
  }

  async getRealTimeNearStopStreamingInterCityByName(
    routeName: string,
    opts: ODataOptions = {}
  ): Promise<BusA2Data[]> {
    return this.getJson<BusA2Data[]>(
      this.buildPath('getRealTimeNearStopStreamingInterCityByName', { RouteName: routeName }),
      odataParams(opts)
    );
  }

  // ---------- Dynamic dispatch (used by CLI auto-dispatcher) ----------

  /**
   * Invoke an endpoint method by its registry name. Type-narrowed against
   * MethodName so typos fail at compile time; runtime guard catches the
   * registry/prototype drift scenario (already covered by the
   * coverage-invariant test, but defense-in-depth is cheap here).
   *
   * Replaces the previous stringly-typed `(client as unknown as Record<...>)`
   * cast in src/commands/auto.ts. Per Phase 6c expert review (TJ +
   * Mitchell + Sindre all flagged the cast as the one smell).
   */
  async invoke<T = unknown>(method: MethodName, args: unknown[]): Promise<T> {
    const fn = (this as unknown as Record<MethodName, unknown>)[method];
    if (typeof fn !== 'function') {
      throw new Error(`method ${method} not implemented on TDXApiClient`);
    }
    return (fn as (...a: unknown[]) => Promise<T>).apply(this, args);
  }

  // ---------- Health ----------

  async health(): Promise<HealthResult> {
    try {
      const result = await this.getOperatorInterCity({ top: 1 });
      if (Array.isArray(result)) {
        return { status: 'healthy', message: 'TDX API connection successful' };
      }
      return { status: 'unhealthy', message: 'TDX API returned unexpected response shape' };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      return { status: 'unhealthy', message: `TDX API error: ${msg}` };
    }
  }
}

// ---------- Helpers ----------

function odataParams(opts: ODataOptions): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  if (opts.filter !== undefined) out.$filter = opts.filter;
  if (opts.top !== undefined) out.$top = opts.top;
  if (opts.skip !== undefined) out.$skip = opts.skip;
  if (opts.orderby !== undefined) out.$orderby = opts.orderby;
  if (opts.select !== undefined) out.$select = opts.select;
  return out;
}

function stringifyValues(o: Record<string, string | number>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(o)) out[k] = String(v);
  return out;
}

function isUnauthorized(e: unknown): boolean {
  return e instanceof FetchError && e.response?.status === 401;
}
