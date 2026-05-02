import { $fetch, FetchError } from 'ofetch';
import { TokenStore } from './token-store.js';
import { endpoint, IMPLEMENTED_ENDPOINTS, IMPLEMENTED_METHODS } from './endpoints.js';
import type {
  BusN1EstimateTime,
  BusOperator,
  BusRoute,
  BusStation,
  BusVehicleInfo,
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
