import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { offline } from './pwa';

export default defineConfig({
  // 주소의 하위 폴더에 올려도 열리게 상대 주소로 만든다
  base: './',
  plugins: [react(), offline()],
  server: { port: 5180 },
  test: { include: ['src/**/*.test.{ts,tsx}'], environment: 'node', testTimeout: 15000, setupFiles: ['./vitest.setup.ts'] },
});
