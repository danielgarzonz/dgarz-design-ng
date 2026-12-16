import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    environmentOptions: { jsdom: { pretendToBeVisual: true } },
    include: ['src/components/**/*.test.ts', 'src/js/**/*.test.js'],
    restoreMocks: true,
  },
});
