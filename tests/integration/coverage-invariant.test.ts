import { describe, it, expect } from 'vitest';
import { IMPLEMENTED_ENDPOINTS } from '../../src/services/api.js';
import swaggerPaths from '../fixtures/swagger-paths.json' with { type: 'json' };

/**
 * Pre-mortem S4 mitigation: enforce that every implemented endpoint corresponds
 * to a real path in the TDX Bus V3 Swagger spec, and report progress toward the
 * 79-endpoint full-coverage invariant.
 *
 * - First test catches typos / drifted paths in IMPLEMENTED_ENDPOINTS.
 * - Second test prints current coverage; pinned to swagger.total = 79.
 * - Third test (it.skip) becomes the Phase 6 final gate.
 */
describe('endpoint coverage invariant (vs TDX Bus Swagger V3)', () => {
  const expected = new Set<string>(swaggerPaths.paths);

  it('every IMPLEMENTED_ENDPOINTS entry exists in swagger spec', () => {
    for (const ep of IMPLEMENTED_ENDPOINTS) {
      expect(expected.has(ep), `${ep} not in swagger paths`).toBe(true);
    }
  });

  it('reports current coverage progress (pinned to 79 total)', () => {
    const total = expected.size;
    const done = IMPLEMENTED_ENDPOINTS.length;
    // eslint-disable-next-line no-console
    console.log(
      `Coverage: ${done}/${total} endpoints (${((done / total) * 100).toFixed(1)}%)`
    );
    expect(total).toBe(79);
  });

  it.skip('[Phase 6 final gate] all 79 endpoints implemented', () => {
    expect(IMPLEMENTED_ENDPOINTS.length).toBe(79);
    for (const p of expected) {
      expect(IMPLEMENTED_ENDPOINTS.includes(p), `missing endpoint: ${p}`).toBe(true);
    }
  });
});
