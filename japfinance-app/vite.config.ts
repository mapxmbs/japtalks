import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ command }) => ({
  plugins: [react()],
  // base /japfinance/ apenas em build (produção com reverse proxy)
  base: command === 'build' ? '/japfinance/' : '/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@japhub/shared': path.resolve(__dirname, '../shared'),
    },
    preserveSymlinks: true,
    // Garantir que dependências do shared sejam resolvidas corretamente
    dedupe: ['react', 'react-dom'],
  },
  server: {
    port: 5176,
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
    sourcemap: true,
    commonjsOptions: {
      include: [/shared/, /node_modules/],
      transformMixedEsModules: true,
    },
  },
  optimizeDeps: {
    // Excluir o pacote shared da otimização automática
    // pois ele tem peerDependencies que podem não estar instaladas aqui
    exclude: ['@japhub/shared'],
  },
}));

