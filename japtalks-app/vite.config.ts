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

function redirectBaseWithoutSlash(): Plugin {
  return {
    name: 'redirect-base-without-slash',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url ?? '';
        if (url === '/japtalks' || url.startsWith('/japtalks?')) {
          const qs = url.indexOf('?') >= 0 ? url.slice(url.indexOf('?')) : '';
          _res.writeHead(302, { Location: `/japtalks/${qs}` });
          _res.end();
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), handleConnReset(), redirectBaseWithoutSlash()],
  base: process.env.VERCEL ? '/' : '/japtalks/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@japhub/shared': path.resolve(__dirname, '../shared'),
    },
    preserveSymlinks: true,
    dedupe: ['react', 'react-dom'],
  },
  server: {
    port: Number(process.env.PORT) || 5181,
    host: true,
    hmr: {
      protocol: 'ws',
      host: 'localhost',
      port: Number(process.env.PORT) || 5181,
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
            if (id.includes('lucide-react') || id.includes('clsx')) return 'vendor-ui';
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
