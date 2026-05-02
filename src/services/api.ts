import { $fetch } from 'ofetch';
import { TokenStore } from './token-store.js';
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

/**
 * Endpoints currently implemented in this client.
 *
 * Phase 1: 1 (Operator/InterCity for health probe).
 * Phase 2: 6 (+Vehicle, Station/InterCity, Route/InterCity, ETA/InterCity,
 *           ETA/Streaming/InterCity).
 * Phase 3-5: expand to all 79.
 *
 * tests/integration/coverage-invariant.test.ts validates this list against the
 * TDX Bus V3 Swagger (tests/fixtures/swagger-paths.json) and prints progress.
 */
export const IMPLEMENTED_ENDPOINTS: readonly string[] = [
  '/v2/Bus/Operator/InterCity',
  '/v2/Bus/Vehicle',
  '/v2/Bus/Station/InterCity',
  '/v2/Bus/Route/InterCity',
  '/v2/Bus/EstimatedTimeOfArrival/InterCity',
  '/v2/Bus/EstimatedTimeOfArrival/Streaming/InterCity',
];

const TDX_BASE_URL = 'https://tdx.transportdata.tw/api/basic';
const TDX_AUTH_URL =
  'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';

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

  // ---------- Endpoint methods ----------

  private async getJson<T>(path: string, query: Record<string, string | number> = {}): Promise<T> {
    const token = await this.tokenStore.get();
    const params = new URLSearchParams({ $format: 'JSON', ...stringifyValues(query) });
    return $fetch<T>(`${TDX_BASE_URL}${path}?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });
  }

  async getOperatorInterCity(opts: ODataOptions = {}): Promise<BusOperator[]> {
    return this.getJson<BusOperator[]>('/v2/Bus/Operator/InterCity', odataParams(opts));
  }

  async getVehicle(opts: ODataOptions = {}): Promise<BusVehicleInfo[]> {
    return this.getJson<BusVehicleInfo[]>('/v2/Bus/Vehicle', odataParams(opts));
  }

  async getStationInterCity(opts: ODataOptions = {}): Promise<BusStation[]> {
    return this.getJson<BusStation[]>('/v2/Bus/Station/InterCity', odataParams(opts));
  }

  async getRouteInterCity(opts: ODataOptions = {}): Promise<BusRoute[]> {
    return this.getJson<BusRoute[]>('/v2/Bus/Route/InterCity', odataParams(opts));
  }

  async getEtaInterCity(opts: ODataOptions = {}): Promise<BusN1EstimateTime[]> {
    return this.getJson<BusN1EstimateTime[]>(
      '/v2/Bus/EstimatedTimeOfArrival/InterCity',
      odataParams(opts)
    );
  }

  /**
   * Streaming endpoint. Despite the URL segment, response is a regular JSON
   * array with finite Content-Length (verified 2026-05-02 via curl recon, see
   * README "Streaming reconnaissance"). No special transport handling needed.
   */
  async getEtaStreamingInterCity(opts: ODataOptions = {}): Promise<BusN1EstimateTime[]> {
    return this.getJson<BusN1EstimateTime[]>(
      '/v2/Bus/EstimatedTimeOfArrival/Streaming/InterCity',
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

// ---------- OData query support ----------

export interface ODataOptions {
  filter?: string;
  top?: number;
  skip?: number;
  orderby?: string;
  select?: string;
}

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
