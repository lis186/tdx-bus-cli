import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ConfigService } from '../../src/services/config.js';

describe('ConfigService', () => {
  const original = { id: process.env.TDX_CLIENT_ID, secret: process.env.TDX_CLIENT_SECRET };

  beforeEach(() => {
    delete process.env.TDX_CLIENT_ID;
    delete process.env.TDX_CLIENT_SECRET;
  });

  afterEach(() => {
    if (original.id !== undefined) process.env.TDX_CLIENT_ID = original.id;
    if (original.secret !== undefined) process.env.TDX_CLIENT_SECRET = original.secret;
  });

  it('throws when TDX_CLIENT_ID missing', () => {
    process.env.TDX_CLIENT_SECRET = 's';
    expect(() => new ConfigService()).toThrow(/Missing required environment variables/);
  });

  it('throws when TDX_CLIENT_SECRET missing', () => {
    process.env.TDX_CLIENT_ID = 'i';
    expect(() => new ConfigService()).toThrow(/Missing required environment variables/);
  });

  it('throws when both missing', () => {
    expect(() => new ConfigService()).toThrow();
  });

  it('reads env vars when both set', () => {
    process.env.TDX_CLIENT_ID = 'my-id';
    process.env.TDX_CLIENT_SECRET = 'my-secret';
    const c = new ConfigService();
    expect(c.getClientId()).toBe('my-id');
    expect(c.getClientSecret()).toBe('my-secret');
    expect(c.isConfigured()).toBe(true);
  });
});
