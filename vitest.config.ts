import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['utils/**/*.test.ts', 'entrypoints/**/*.test.ts', 'entrypoints/**/*.test.tsx'],
    exclude: ['node_modules/**', '.uroboros/**', '.output/**'],
  },
});
