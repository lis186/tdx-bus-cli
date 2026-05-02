import { describe, it, expect, vi } from 'vitest';
import { TokenStore } from '../../src/services/token-store.js';

describe('TokenStore', () => {
  it('caches token within expiry window', async () => {
    const fetchToken = vi.fn(async () => ({ access_token: 'tok', expires_in: 3600 }));
    const store = new TokenStore(fetchToken);
    expect(await store.get()).toBe('tok');
    expect(await store.get()).toBe('tok');
    expect(fetchToken).toHaveBeenCalledTimes(1);
  });

  it('refreshes when token expires (60s grace)', async () => {
    let n = 0;
    const fetchToken = vi.fn(async () => ({ access_token: `tok-${++n}`, expires_in: 0 }));
    const store = new TokenStore(fetchToken);
    expect(await store.get()).toBe('tok-1');
    expect(await store.get()).toBe('tok-2');
    expect(fetchToken).toHaveBeenCalledTimes(2);
  });

  it('coalesces N concurrent calls into one fetch (promise lock)', async () => {
    let pending: ((v: { access_token: string; expires_in: number }) => void) | null = null;
    const fetchToken = vi.fn(
      () =>
        new Promise<{ access_token: string; expires_in: number }>((resolve) => {
          pending = resolve;
        })
    );
    const store = new TokenStore(fetchToken);
    const p1 = store.get();
    const p2 = store.get();
    const p3 = store.get();
    expect(fetchToken).toHaveBeenCalledTimes(1);
    pending!({ access_token: 'tok-shared', expires_in: 3600 });
    const [a, b, c] = await Promise.all([p1, p2, p3]);
    expect(a).toBe('tok-shared');
    expect(b).toBe('tok-shared');
    expect(c).toBe('tok-shared');
    expect(fetchToken).toHaveBeenCalledTimes(1);
  });

  it('clears in-flight on fetch error so next call retries', async () => {
    let attempt = 0;
    const fetchToken = vi.fn(async () => {
      attempt++;
      if (attempt === 1) throw new Error('boom');
      return { access_token: 'recover', expires_in: 3600 };
    });
    const store = new TokenStore(fetchToken);
    await expect(store.get()).rejects.toThrow('boom');
    expect(await store.get()).toBe('recover');
    expect(fetchToken).toHaveBeenCalledTimes(2);
  });

  it('invalidate() forces re-fetch on next get', async () => {
    const fetchToken = vi.fn(async () => ({ access_token: 'tok', expires_in: 3600 }));
    const store = new TokenStore(fetchToken);
    await store.get();
    store.invalidate();
    await store.get();
    expect(fetchToken).toHaveBeenCalledTimes(2);
  });
});
