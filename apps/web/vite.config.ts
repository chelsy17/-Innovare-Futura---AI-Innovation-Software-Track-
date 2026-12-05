import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API = 'http://localhost:4000';

// The browser only ever talks to Vite (localhost:5173). Vite forwards API, image and
// socket traffic to the API, so the session cookie is same-origin and "just works".
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': { target: API, changeOrigin: false, xfwd: true },
      '/uploads': { target: API, changeOrigin: false },
      '/socket.io': { target: API, ws: true, changeOrigin: false, xfwd: true },
    },
  },
});
