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

export default defineConfig(({ command }) => ({
  plugins: [react(), handleConnReset()],
  base: process.env.VERCEL ? '/' : '/japfinance/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // Fonte TypeScript do shared — evita UI “congelada” em dist antigo sem rodar tsc
      '@japhub/shared': path.resolve(__dirname, '../shared/index.ts'),
      react: path.resolve(__dirname, 'node_modules/react'),
      'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
      'react/jsx-runtime': path.resolve(__dirname, 'node_modules/react/jsx-runtime'),
    },
    preserveSymlinks: true,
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
    sourcemap: 'hidden',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts';
            if (id.includes('jspdf') || id.includes('xlsx') || id.includes('pdfjs')) return 'vendor-export';
            if (id.includes('framer-motion')) return 'vendor-animation';
            if (id.includes('date-fns') || id.includes('lucide-react') || id.includes('clsx')) return 'vendor-ui';
            return 'vendor';
          }
        },
      },
    },
    commonjsOptions: {
      include: [/node_modules/],
      transformMixedEsModules: true,
    },
  },
  optimizeDeps: {
    // Excluir o pacote shared da otimização automática
    // pois ele tem peerDependencies que podem não estar instaladas aqui
    exclude: ['@japhub/shared'],
  },
}));

