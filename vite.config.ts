import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const api = 'http://localhost:5174';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': api, '/data': api },
  },
  optimizeDeps: { exclude: ['@imgly/background-removal'] },
  test: { environment: 'node' },
});
