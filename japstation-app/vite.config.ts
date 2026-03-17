import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  base: '/japstation/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@japhub/shared': path.resolve(__dirname, '../shared'),
    },
    preserveSymlinks: true,
    dedupe: ['react', 'react-dom'],
  },
  server: {
    port: 5179,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: 'hidden',
  },
  optimizeDeps: {
    exclude: ['@japhub/shared'],
  },
});
