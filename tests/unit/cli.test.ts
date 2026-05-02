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

  it('has global format/quiet/verbose options', () => {
    const optionFlags = cli.options.map((o) => o.long);
    expect(optionFlags).toContain('--format');
    expect(optionFlags).toContain('--quiet');
    expect(optionFlags).toContain('--verbose');
  });
});
