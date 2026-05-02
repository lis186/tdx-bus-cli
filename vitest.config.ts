import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    // e2e tests spawn the built binary against real TDX API; they need
    // credentials + network and respect TDX's 5 req/sec rate limit. Run
    // them via `npm run test:e2e`, not as part of the default suite.
    exclude: ['**/node_modules/**', '**/dist/**', 'tests/e2e/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.ts'],
      exclude: [
        'src/index.ts',
        'src/types/**',
        'src/data/cities.ts',
      ],
      thresholds: {
        lines: 90,
        branches: 85,
        functions: 90,
        statements: 90,
        'src/lib/**': { lines: 95, branches: 90, functions: 95, statements: 95 },
        'src/services/**': { lines: 90, branches: 85, functions: 90, statements: 90 },
        'src/commands/**': { lines: 85, branches: 80, functions: 85, statements: 85 },
      },
    },
  },
});
