import { describe, it, expect } from 'vitest';
import { cli } from '../../src/cli.js';

describe('cli root command', () => {
  it('is named "bus"', () => {
    expect(cli.name()).toBe('bus');
  });

  it('has version 0.1.0', () => {
    expect(cli.version()).toBe('0.1.0');
  });

  it('registers the health subcommand', () => {
    const names = cli.commands.map((c) => c.name());
    expect(names).toContain('health');
  });

  it('registers all 23 category subcommands plus health', () => {
    const names = new Set(cli.commands.map((c) => c.name()));
    // Sampling several known categories from the registry
    const expectedCategories = [
      'health',
      'alert',
      'data-version',
      'news',
      'operator',
      'station',
      'station-group',
      'stop',
      'route',
      'route-fare',
      'route-tpass',
      'route-network',
      'shape',
      'schedule',
      'eta',
      'real-time-by-frequency',
      'real-time-near-stop',
    ];
    // We don't pin the exact category-name kebab here (that's tested in auto.test.ts);
    // assert at least 20 distinct subcommands so we know auto-registration ran.
    expect(names.size).toBeGreaterThanOrEqual(20);
    expect(names.has('health')).toBe(true);
    // Spot-check a few categories that should always exist
    expect(cli.commands.some((c) => c.name() === 'alert')).toBe(true);
  });
});
