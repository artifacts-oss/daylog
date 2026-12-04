import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

// Security E2E suite: real server, real database. See e2e/security/README.md.
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    include: ['e2e/security/**/*.test.ts'],
    environment: 'node',
    globalSetup: ['./e2e/security/globalSetup.ts'],
    setupFiles: ['./e2e/security/setup.ts'],
    // One server and one database: run files one after another.
    fileParallelism: false,
    testTimeout: 120_000,
    hookTimeout: 300_000,
    reporters: ['default'],
  },
});
