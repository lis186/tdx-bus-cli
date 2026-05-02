/**
 * In-memory OAuth token cache with promise lock to prevent concurrent
 * fetches from causing N parallel auth requests on cold start.
 *
 * Pre-mortem S2 (Phase 1 Node-CLI domain pitfall): without a lock, awaiting
 * code calling `getToken()` N times in parallel triggers N auth requests; TDX
 * tracks abuse and may rate-limit the client.
 *
 * Refresh window: tokens are pre-refreshed 60s before stated expiry to avoid
 * latent 401 from clock skew.
 */
export class TokenStore {
  private accessToken: string | null = null;
  private expiresAt: number | null = null;
  private inFlight: Promise<string> | null = null;

  constructor(private readonly fetchToken: () => Promise<{ access_token: string; expires_in: number }>) {}

  async get(): Promise<string> {
    if (this.accessToken && this.expiresAt && Date.now() < this.expiresAt) {
      return this.accessToken;
    }
    if (this.inFlight) return this.inFlight;

    this.inFlight = (async (): Promise<string> => {
      try {
        const r = await this.fetchToken();
        this.accessToken = r.access_token;
        this.expiresAt = Date.now() + r.expires_in * 1000 - 60_000;
        return this.accessToken;
      } finally {
        this.inFlight = null;
      }
    })();
    return this.inFlight;
  }

  /** Force-clear cache (e.g. on 401). */
  invalidate(): void {
    this.accessToken = null;
    this.expiresAt = null;
  }
}
