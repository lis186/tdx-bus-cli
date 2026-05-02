import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TDXApiClient } from '../../src/services/api.js';

describe('TDXApiClient.health', () => {
  let client: TDXApiClient;

  beforeEach(() => {
    client = new TDXApiClient('id', 'secret');
  });

  it('returns healthy when getOperatorInterCity returns an array', async () => {
    vi.spyOn(client, 'getOperatorInterCity').mockResolvedValue([{ id: 1 }]);
    const r = await client.health();
    expect(r.status).toBe('healthy');
    expect(r.message).toContain('successful');
  });

  it('returns unhealthy when getOperatorInterCity throws', async () => {
    vi.spyOn(client, 'getOperatorInterCity').mockRejectedValue(new Error('boom'));
    const r = await client.health();
    expect(r.status).toBe('unhealthy');
    expect(r.message).toContain('boom');
  });

  it('returns unhealthy when response shape is not an array', async () => {
    vi.spyOn(client, 'getOperatorInterCity').mockResolvedValue({} as unknown as unknown[]);
    const r = await client.health();
    expect(r.status).toBe('unhealthy');
    expect(r.message).toContain('unexpected response shape');
  });

  it('handles non-Error rejection (string thrown)', async () => {
    vi.spyOn(client, 'getOperatorInterCity').mockRejectedValue('plain string error');
    const r = await client.health();
    expect(r.status).toBe('unhealthy');
    expect(r.message).toContain('Unknown error');
  });
});
