import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

function handleConnReset(): Plugin {
  return {
    name: 'handle-econnreset',
    configureServer(server) {
      server.httpServer?.on('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'ECONNRESET') return;
        throw err;
      });
    },
  };
}

const MAPBOX_FALLBACK = 'pk.eyJ1IjoiZGFuaWVsZHBpIiwiYSI6ImNtbXFlZ3MxMTB6aDUycnBzdW81cWQ2YjgifQ.duXr7i9iHuKS9ipuUavtIg';

export default defineConfig({
  plugins: [react(), handleConnReset()],
  base: process.env.VERCEL ? '/' : '/japlog/',
  define: {
    'import.meta.env.VITE_MAPBOX_ACCESS_TOKEN': JSON.stringify(
      process.env.VITE_MAPBOX_ACCESS_TOKEN || MAPBOX_FALLBACK,
    ),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@japhub/shared': path.resolve(__dirname, '../shared'),
      react: path.resolve(__dirname, 'node_modules/react'),
      'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
      'react/jsx-runtime': path.resolve(__dirname, 'node_modules/react/jsx-runtime'),
    },
    preserveSymlinks: true,
    dedupe: ['react', 'react-dom'],
  },
  server: {
    port: 5178,
    host: true,
    hmr: {
      protocol: 'ws',
      host: 'localhost',
      port: 5178,
    },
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
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-dom') || id.includes('scheduler')) return 'vendor-react';
            if (id.includes('react/') || id.includes('react\\')) return 'vendor-react';
            if (id.includes('react-router')) return 'vendor-router';
            if (id.includes('mapbox-gl') || id.includes('react-map-gl')) return 'vendor-mapbox';
            if (id.includes('date-fns') || id.includes('lucide-react') || id.includes('react-hot-toast')) return 'vendor-ui';
            return 'vendor';
          }
        },
      },
    },
    commonjsOptions: {
      include: [/shared/, /node_modules/],
      transformMixedEsModules: true,
    },
  },
  optimizeDeps: {
    exclude: ['@japhub/shared'],
  },
});
