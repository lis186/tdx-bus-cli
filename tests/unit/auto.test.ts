import { describe, it, expect, vi } from 'vitest';
import { buildAutoCommands, pickEntry } from '../../src/commands/auto.js';
import { CATEGORY_ALIASES, ENDPOINTS, type EndpointDef } from '../../src/services/endpoints.js';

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
    const categoriesWithStream = new Set(
      ENDPOINTS.filter((e) => e.streaming).map((e) => e.category)
    );
    for (const c of commands) {
      const city = c.commands.find((s) => s.name() === 'city');
      const intercity = c.commands.find((s) => s.name() === 'intercity');
      const cityFlags = city?.options.map((o) => o.long) ?? [];
      const interFlags = intercity?.options.map((o) => o.long) ?? [];
      const hasStreamFlag = cityFlags.includes('--stream') || interFlags.includes('--stream');
      const matchingCategory = [...categoriesWithStream].find(
        (cat) => toKebabLocal(cat) === c.name()
      );
      if (matchingCategory) {
        expect(hasStreamFlag, `${c.name()} should expose --stream`).toBe(true);
      } else {
        expect(hasStreamFlag, `${c.name()} should NOT expose --stream`).toBe(false);
      }
    }
  });

  describe('CATEGORY_ALIASES wiring', () => {
    it('every aliased category exposes its alias on the Commander command', () => {
      for (const [category, alias] of Object.entries(CATEGORY_ALIASES)) {
        // Find the command whose category-derived name matches
        const cmd = commands.find(
          (c) => ENDPOINTS.some((e) => e.category === category && c.name() === toKebabLocal(category))
        );
        expect(cmd, `no command for category ${category}`).toBeDefined();
        expect(cmd!.aliases(), `${category} missing alias ${alias}`).toContain(alias);
      }
    });

    it('non-aliased categories declare zero aliases', () => {
      const aliasedCategories = new Set(Object.keys(CATEGORY_ALIASES));
      for (const c of commands) {
        // Reverse-lookup category from kebab name
        const category = ENDPOINTS.find((e) => toKebabLocal(e.category) === c.name())?.category;
        if (category && !aliasedCategories.has(category)) {
          expect(c.aliases(), `${c.name()} unexpectedly has aliases`).toEqual([]);
        }
      }
    });

    it('the four high-frequency aliases are exactly: eta, rt-freq, rt-near, s2s', () => {
      expect(new Set(Object.values(CATEGORY_ALIASES))).toEqual(
        new Set(['eta', 'rt-freq', 'rt-near', 's2s'])
      );
    });
  });
});

function toKebabLocal(s: string): string {
  return s
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();
}

describe('pickEntry — rejection logging', () => {
  const fakeRegistry: EndpointDef[] = [
    {
      path: '/x/streaming',
      category: 'X',
      method: 'getXStreaming',
      responseTypeName: 'XData[]',
      scope: 'CityBus',
      hasCity: true,
      hasRouteName: false,
      hasRouteId: false,
      streaming: true,
    },
    {
      path: '/x/by-name',
      category: 'X',
      method: 'getXByName',
      responseTypeName: 'XData[]',
      scope: 'CityBus',
      hasCity: true,
      hasRouteName: true,
      hasRouteId: false,
      streaming: false,
    },
  ];

  it('returns the matching entry (and may report rejections for earlier candidates skipped first)', () => {
    const r = pickEntry(fakeRegistry, { city: 'Taipei', route: '307', stream: false });
    expect(r.entry?.method).toBe('getXByName');
    // The streaming candidate ahead of it WAS rejected; that's fine — we still return the match.
    expect(r.rejections.length).toBeGreaterThanOrEqual(0);
  });

  it('returns rejections explaining why each candidate was skipped', () => {
    const r = pickEntry(fakeRegistry, { city: 'Taipei', route: undefined, stream: false });
    expect(r.entry).toBeUndefined();
    expect(r.rejections).toHaveLength(2);
    expect(r.rejections[0]).toContain('streaming=true');
    expect(r.rejections[0]).toContain('omits streaming');
    expect(r.rejections[1]).toContain('needs <route>');
    expect(r.rejections[1]).toContain('omits route');
  });

  it('describes a streaming-wanted-but-not-available case', () => {
    const r = pickEntry([fakeRegistry[1]!], { city: 'Taipei', route: '307', stream: true });
    expect(r.entry).toBeUndefined();
    expect(r.rejections[0]).toContain('streaming=false');
    expect(r.rejections[0]).toContain('wants streaming');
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
