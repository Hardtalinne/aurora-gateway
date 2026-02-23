import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: ['src/main/**', 'src/**/*.d.ts'],
      thresholds: {
        'src/domain/**': {
          lines: 84,
          branches: 88,
          functions: 78,
          statements: 84,
        },
        'src/application/use-cases/**': {
          lines: 85,
          branches: 85,
          functions: 85,
          statements: 85,
        },
      },
    },
  },
});
