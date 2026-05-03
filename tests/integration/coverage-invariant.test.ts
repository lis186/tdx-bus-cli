import { describe, it, expect } from 'vitest';
import { TDXApiClient } from '../../src/services/api.js';
import {
  ENDPOINTS,
  IMPLEMENTED_METHODS,
  IMPLEMENTED_ENDPOINTS,
} from '../../src/services/endpoints.js';
import { buildAutoCommands, pickEntry } from '../../src/commands/auto.js';
import swaggerPaths from '../fixtures/swagger-paths.json' with { type: 'json' };

function toKebab(s: string): string {
  return s
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();
}

/**
 * Pre-mortem S4 mitigation: enforce that the registry, swagger spec, and
 * TDXApiClient method surface stay aligned across all 79 endpoints.
 *
 * Three invariants:
 *  - Registry parity:  every ENDPOINTS[i].path exists in swagger spec, and
 *    every swagger path exists in ENDPOINTS (bidirectional).
 *  - Method parity:    every method name in IMPLEMENTED_METHODS exists as a
 *    function on TDXApiClient.prototype.
 *  - Path consistency: IMPLEMENTED_ENDPOINTS == registry's filter on
 *    IMPLEMENTED_METHODS.
 *
 * The Phase 6 final gate (it.skip below) flips on once all 79 are implemented.
 */
describe('endpoint coverage invariant (registry × swagger × prototype)', () => {
  const swaggerSet = new Set<string>(swaggerPaths.paths);
  const registryPaths = new Set(ENDPOINTS.map((e) => e.path));

  it('registry has exactly 79 entries', () => {
    expect(ENDPOINTS).toHaveLength(79);
  });

  it('every registry path exists in swagger spec', () => {
    for (const e of ENDPOINTS) {
      expect(swaggerSet.has(e.path), `registry path missing in swagger: ${e.path}`).toBe(true);
    }
  });

  it('every swagger path exists in registry (no omission)', () => {
    for (const p of swaggerSet) {
      expect(registryPaths.has(p), `swagger path missing in registry: ${p}`).toBe(true);
    }
  });

  it('all method names in registry are unique', () => {
    const methods = ENDPOINTS.map((e) => e.method);
    expect(new Set(methods).size).toBe(methods.length);
  });

  it('endpoint() lookup throws on unknown method (defensive)', async () => {
    const { endpoint } = await import('../../src/services/endpoints.js');
    expect(() => endpoint('getNonExistent' as never)).toThrow(/Unknown endpoint method/);
  });

  it('every IMPLEMENTED_METHODS entry exists as a function on TDXApiClient.prototype', () => {
    const proto = TDXApiClient.prototype as unknown as Record<string, unknown>;
    for (const m of IMPLEMENTED_METHODS) {
      expect(typeof proto[m], `method ${m} not found on TDXApiClient`).toBe('function');
    }
  });

  it('every prototype method matching a registry endpoint name is registered in IMPLEMENTED_METHODS (drift guard)', () => {
    const proto = TDXApiClient.prototype as unknown as Record<string, unknown>;
    const protoMethodNames = Object.getOwnPropertyNames(TDXApiClient.prototype).filter(
      (n) => n !== 'constructor' && typeof proto[n] === 'function'
    );
    const registryMethodNames = new Set(ENDPOINTS.map((e) => e.method));
    const protoEndpointMethods = protoMethodNames.filter((n) => registryMethodNames.has(n));
    for (const m of protoEndpointMethods) {
      expect(
        IMPLEMENTED_METHODS.has(m as never),
        `prototype method "${m}" matches a registry endpoint but is missing from IMPLEMENTED_METHODS — drift detected`
      ).toBe(true);
    }
  });

  it('IMPLEMENTED_ENDPOINTS is the derived projection of IMPLEMENTED_METHODS', () => {
    const expected = ENDPOINTS.filter((e) => IMPLEMENTED_METHODS.has(e.method)).map((e) => e.path);
    expect([...IMPLEMENTED_ENDPOINTS].sort()).toEqual([...expected].sort());
  });

  it('reports current coverage progress (pinned to 79 total)', () => {
    const total = swaggerSet.size;
    const done = IMPLEMENTED_ENDPOINTS.length;
    // eslint-disable-next-line no-console
    console.log(
      `Coverage: ${done}/${total} endpoints (${((done / total) * 100).toFixed(1)}%)`
    );
    expect(total).toBe(79);
  });

  it('[final gate] all 79 endpoints implemented', () => {
    expect(IMPLEMENTED_METHODS.size).toBe(79);
    for (const e of ENDPOINTS) {
      expect(IMPLEMENTED_METHODS.has(e.method), `missing method: ${e.method}`).toBe(true);
    }
  });
});

/**
 * Fourth invariant: every registry endpoint is reachable from a concrete CLI
 * invocation. Catches the case where someone refactors auto.ts (e.g. changes
 * pickEntry's filter logic, forgets the `Both` scope branch, or breaks the
 * city/intercity grouping) and silently orphans endpoints.
 *
 * For each ENDPOINTS entry, derive the (category, scope, route, stream)
 * arguments a user would supply and verify pickEntry returns that exact
 * entry from the matching candidate set. Also verify the kebab-cased
 * category command actually exists in buildAutoCommands().
 */
describe('CLI reachability invariant — every endpoint dispatchable from auto.ts', () => {
  const commands = buildAutoCommands();

  it('every category in the registry has a matching CLI command', () => {
    const distinctCategories = new Set(ENDPOINTS.map((e) => e.category));
    for (const cat of distinctCategories) {
      const cmd = commands.find((c) => c.name() === toKebab(cat));
      expect(cmd, `no CLI command named "${toKebab(cat)}" for category ${cat}`).toBeDefined();
    }
  });

  it('every endpoint dispatches to itself when given canonical CLI inputs', () => {
    const orphans: Array<{ method: string; reason: string }> = [];
    for (const e of ENDPOINTS) {
      let candidates;
      if (e.hasCity) {
        candidates = ENDPOINTS.filter((x) => x.category === e.category && x.hasCity);
      } else if (e.scope === 'InterCityBus') {
        candidates = ENDPOINTS.filter(
          (x) => x.category === e.category && !x.hasCity && x.scope === 'InterCityBus'
        );
      } else if (e.scope === 'Both') {
        candidates = ENDPOINTS.filter((x) => x.category === e.category && x.scope === 'Both');
      } else {
        orphans.push({ method: e.method, reason: `no matching subcommand for scope=${e.scope}` });
        continue;
      }

      const input = {
        city: e.hasCity ? 'Taipei' : undefined,
        route: e.hasRouteName || e.hasRouteId ? '307' : undefined,
        stream: e.streaming || undefined,
      };
      const result = pickEntry(candidates, input);
      if (result.entry?.method !== e.method) {
        orphans.push({
          method: e.method,
          reason: `pickEntry returned ${result.entry?.method ?? 'NONE'}; rejections: ${result.rejections.join('; ')}`,
        });
      }
    }
    expect(orphans, `${orphans.length} unreachable endpoints:\n${orphans.map((o) => `  ${o.method}: ${o.reason}`).join('\n')}`).toEqual([]);
  });

  it('reachability count matches IMPLEMENTED_METHODS count (79/79)', () => {
    let reachable = 0;
    for (const e of ENDPOINTS) {
      let candidates;
      if (e.hasCity) {
        candidates = ENDPOINTS.filter((x) => x.category === e.category && x.hasCity);
      } else if (e.scope === 'InterCityBus') {
        candidates = ENDPOINTS.filter(
          (x) => x.category === e.category && !x.hasCity && x.scope === 'InterCityBus'
        );
      } else if (e.scope === 'Both') {
        candidates = ENDPOINTS.filter((x) => x.category === e.category && x.scope === 'Both');
      } else {
        continue;
      }
      const input = {
        city: e.hasCity ? 'Taipei' : undefined,
        route: e.hasRouteName || e.hasRouteId ? '307' : undefined,
        stream: e.streaming || undefined,
      };
      if (pickEntry(candidates, input).entry?.method === e.method) reachable++;
    }
    expect(reachable).toBe(79);
    expect(reachable).toBe(IMPLEMENTED_METHODS.size);
  });
});
