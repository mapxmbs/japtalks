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

export default defineConfig({
  plugins: [react(), handleConnReset()],
  base: process.env.VERCEL ? '/' : '/japstation/',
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
    hmr: {
      protocol: 'ws',
      host: 'localhost',
      port: 5179,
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
            if (id.includes('chart.js') || id.includes('react-chartjs')) return 'vendor-charts';
            if (id.includes('date-fns') || id.includes('lucide-react') || id.includes('clsx')) return 'vendor-ui';
            if (id.includes('@dnd-kit')) return 'vendor-dnd';
            return 'vendor';
          }
        },
      },
    },
  },
  optimizeDeps: {
    exclude: ['@japhub/shared'],
  },
});
