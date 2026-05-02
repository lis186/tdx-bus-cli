import { $fetch } from 'ofetch';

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
 * Phase 1 registers 1; Phase 2-5 expand to all 79.
 * tests/integration/coverage-invariant.test.ts validates this list against the
 * TDX Bus V3 Swagger (tests/fixtures/swagger-paths.json) and prints progress.
 */
export const IMPLEMENTED_ENDPOINTS: readonly string[] = [
  '/v2/Bus/Operator/InterCity',
];

export class TDXApiClient {
  private baseUrl = 'https://tdx.transportdata.tw/api/basic';
  private authUrl = 'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
  private accessToken: string | null = null;
  private tokenExpiresAt: number | null = null;

  constructor(private readonly clientId: string, private readonly clientSecret: string) {}

  async getAccessToken(): Promise<string> {
    if (this.accessToken && this.tokenExpiresAt && Date.now() < this.tokenExpiresAt) {
      return this.accessToken;
    }

    const response = await $fetch<TokenResponse>(this.authUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: this.clientId,
        client_secret: this.clientSecret,
      }).toString(),
    });

    this.accessToken = response.access_token;
    this.tokenExpiresAt = Date.now() + response.expires_in * 1000 - 60_000;
    return this.accessToken;
  }

  async getOperatorInterCity(): Promise<unknown[]> {
    const token = await this.getAccessToken();
    return $fetch<unknown[]>(`${this.baseUrl}/v2/Bus/Operator/InterCity?$format=JSON&$top=1`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });
  }

  async health(): Promise<HealthResult> {
    try {
      const result = await this.getOperatorInterCity();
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
