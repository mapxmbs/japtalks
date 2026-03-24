import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: process.env.VERCEL ? '/' : '/japfinance/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@japhub/shared': path.resolve(__dirname, '../shared'),
      // pdfjs-dist: main ESM e worker (Vite não resolve subpaths do pacote)
      'pdfjs-dist': path.resolve(__dirname, 'node_modules/pdfjs-dist/build/pdf.mjs'),
      'pdfjs-dist/build/pdf.worker.min.mjs': path.resolve(__dirname, 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs'),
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
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
        /** Evita cortar /japreceive/historicos (~15s+ com GoTo report-summaries). Padrão do proxy pode ser curto. */
        proxyTimeout: 120_000,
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

