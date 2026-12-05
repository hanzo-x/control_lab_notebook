import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    exclude: ['node_modules/**', 'e2e/**', '.next/**'],
    // Các test giao diện khai báo jsdom ở dòng đầu file; test còn lại chạy trong Node.
    environment: 'node',
    testTimeout: 20000,
  },
});
