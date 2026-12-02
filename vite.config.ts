import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The bundle is hosted from a GitHub Pages sub-path (https://apples1949.github.io/elm-studio/)
// and is also loaded from file:// inside the Android/desktop shells, so every asset
// reference must stay relative.
export default defineConfig({
  root: 'web',
  base: './',
  plugins: [react()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    target: 'es2020',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
        },
      },
    },
  },
  server: { port: 5173, host: '127.0.0.1' },
  preview: { port: 4173, host: '127.0.0.1' },
});
