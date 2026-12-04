import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    clearMocks: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    // e2e/security runs against a live server: `npm run test:security`.
    exclude: [...configDefaults.exclude, 'e2e/**'],
    reporters: ['default'],
    coverage: {
      reporter: ['text', 'lcov'],
      exclude: [
        'components/icons/**',
        '**/*.js',
        '**/*.jsx',
        '**/route.ts',
        '.next/**',
        'e2e/**',
        'prisma/**',
        '**/*.test.ts',
        '**/*.test.tsx',
        'pages/layout.tsx',
      ],
    },
  },
});
