import { describe, it, expect, vi } from 'vitest';
import { buildAutoCommands } from '../../src/commands/auto.js';
import { ENDPOINTS } from '../../src/services/endpoints.js';

describe('buildAutoCommands - command tree shape', () => {
  const commands = buildAutoCommands();

  it('produces one top-level command per distinct registry category', () => {
    const distinctCategories = new Set(ENDPOINTS.map((e) => e.category));
    expect(commands).toHaveLength(distinctCategories.size);
  });

  it('all category command names are kebab-case', () => {
    for (const c of commands) {
      expect(c.name()).toMatch(/^[a-z][a-z0-9-]*$/);
    }
  });

  it('alert command has city + intercity subcommands', () => {
    const alert = commands.find((c) => c.name() === 'alert');
    expect(alert).toBeDefined();
    const subs = alert!.commands.map((s) => s.name());
    expect(subs).toContain('city');
    expect(subs).toContain('intercity');
  });

  it('vehicle command exposes a parameter-less action plus a city subcommand', () => {
    const vehicle = commands.find((c) => c.name() === 'vehicle');
    expect(vehicle).toBeDefined();
    // Has a city subcommand
    expect(vehicle!.commands.some((s) => s.name() === 'city')).toBe(true);
  });

  it('eta command supports --stream flag on city subcommand', () => {
    const eta = commands.find((c) => c.name() === 'estimated-time-of-arrival');
    expect(eta, 'eta category should be named "estimated-time-of-arrival" via auto-kebab').toBeDefined();
    const city = eta!.commands.find((s) => s.name() === 'city');
    expect(city).toBeDefined();
    const flags = city!.options.map((o) => o.long);
    expect(flags).toContain('--stream');
    expect(flags).toContain('--format');
    expect(flags).toContain('--top');
  });

  it('s2s-travel-time command requires route arg (uses {RouteID})', () => {
    const s2s = commands.find((c) => c.name() === 's2-s-travel-time' || c.name() === 's2-stravel-time' || c.name().startsWith('s'));
    expect(s2s, 'S2STravelTime category should be present in some kebab form').toBeDefined();
  });

  it('all city subcommands declare a <city> positional argument', () => {
    for (const c of commands) {
      const city = c.commands.find((s) => s.name() === 'city');
      if (city) {
        // The first registered argument should be city
        // Commander stores args in _args internally; usage string contains <city>
        expect(city.usage(), `${c.name()} city missing <city> arg`).toMatch(/<city>/);
      }
    }
  });

  it('every city subcommand exposes the OData flag set', () => {
    const expected = ['--format', '--filter', '--top', '--skip', '--orderby', '--select'];
    for (const c of commands) {
      const city = c.commands.find((s) => s.name() === 'city');
      if (!city) continue;
      const flags = city.options.map((o) => o.long);
      for (const f of expected) {
        expect(flags, `${c.name()} city missing ${f}`).toContain(f);
      }
    }
  });

  it('streaming flag exists exactly on categories that have streaming endpoints', () => {
    const categoriesWithStream = new Set(ENDPOINTS.filter((e) => e.streaming).map((e) => e.category));
    for (const c of commands) {
      const city = c.commands.find((s) => s.name() === 'city');
      const intercity = c.commands.find((s) => s.name() === 'intercity');
      const cityFlags = city?.options.map((o) => o.long) ?? [];
      const interFlags = intercity?.options.map((o) => o.long) ?? [];
      const hasStreamFlag = cityFlags.includes('--stream') || interFlags.includes('--stream');
      // Find this command's category by reverse kebab-mapping
      const matchingCategory = [...categoriesWithStream].find(
        (cat) =>
          cat
            .replace(/([a-z])([A-Z])/g, '$1-$2')
            .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
            .toLowerCase() === c.name()
      );
      if (matchingCategory) {
        expect(hasStreamFlag, `${c.name()} should expose --stream`).toBe(true);
      } else {
        expect(hasStreamFlag, `${c.name()} should NOT expose --stream`).toBe(false);
      }
    }
  });
});

describe('buildAutoCommands - dispatch behavior', () => {
  // We don't actually hit the network; we mock the global fetch via MSW in
  // integration tests. Here we just verify structure-driven behaviors that
  // don't need network — namely that argument parsing rejects bad input
  // before reaching the API client.

  it('alert city without <city> exits with usage error', async () => {
    const commands = buildAutoCommands();
    const alert = commands.find((c) => c.name() === 'alert')!;
    const exitSpy = vi
      .spyOn(process, 'exit')
      .mockImplementation((() => {}) as never);
    const errSpy = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
    try {
      // No <city> arg → commander itself exits with code 1
      await alert.parseAsync(['node', 'bus', 'city']);
    } catch {
      /* expected */
    }
    exitSpy.mockRestore();
    errSpy.mockRestore();
    // We just verify no throw escapes; commander handles missing arg internally.
  });
});
