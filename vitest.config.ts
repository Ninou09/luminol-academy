import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Next preserves JSX for its own compiler; Vitest must compile it for React.
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: {
    alias: {
      'server-only': fileURLToPath(
        new URL('./test/server-only.ts', import.meta.url),
      ),
    },
  },
  test: {
    include: [
      'tests/integration/**/*.test.ts',
      'packages/**/*.test.ts',
      'apps/web/**/*.test.ts',
      'apps/portal/**/*.test.{ts,tsx}',
      'apps/admin/**/*.test.ts',
      'scripts/**/*.test.mjs',
    ],
    environment: 'node',
  },
});
