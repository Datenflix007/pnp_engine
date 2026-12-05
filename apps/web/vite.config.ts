import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// „base: './'“ erlaubt denselben Build unter / (lokaler Server) und unter
// /<repo>/ (GitHub Pages). Navigation läuft über Hash-Routen (#/gm, #/play …).
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react()],
  define: {
    __PAGES_BUILD__: JSON.stringify(mode === 'pages'),
  },
  build: {
    outDir: mode === 'pages' ? 'dist-pages' : 'dist',
    emptyOutDir: true,
  },
  server: {
    host: true,
    proxy: {
      '/socket.io': {
        target: process.env.PNP_ENGINE_SERVER_URL ?? 'http://127.0.0.1:3000',
        ws: true,
      },
      '/api': { target: process.env.PNP_ENGINE_SERVER_URL ?? 'http://127.0.0.1:3000' },
    },
  },
}));
