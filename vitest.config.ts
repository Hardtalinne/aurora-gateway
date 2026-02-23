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
          lines: 83,
          branches: 89,
        },
        'src/application/use-cases/**': {
          lines: 85,
          branches: 85,
        },
      },
    },
  },
});
