import { defineConfig, Plugin } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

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

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  base: process.env.VERCEL ? '/' : '/dashboard/',
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules', 'dist'],
    env: {
      VITE_API_BASE_URL: 'http://localhost:3001/api',
    },
  },
  plugins: [react(), handleConnReset()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@japhub/shared': path.resolve(__dirname, '../shared/index.ts'),
      react: path.resolve(__dirname, 'node_modules/react'),
      'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
      'react/jsx-runtime': path.resolve(__dirname, 'node_modules/react/jsx-runtime'),
    },
    preserveSymlinks: true,
    dedupe: ['react', 'react-dom', 'jspdf', 'jspdf-autotable', 'exceljs'],
  },
  optimizeDeps: {
    // Excluir o pacote shared da otimização automática
    // pois ele tem peerDependencies que estão instaladas no dashboard-app
    exclude: ['@japhub/shared'],
    // Incluir explicitamente as dependências que o shared precisa
    // Essas dependências estão instaladas no dashboard-app, não no shared
    include: [
      'jspdf',
      'jspdf-autotable',
      'exceljs',
    ],
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: 'hidden',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts'
            if (id.includes('jspdf') || id.includes('exceljs')) return 'vendor-export'
            if (id.includes('framer-motion')) return 'vendor-animation'
            if (id.includes('date-fns') || id.includes('lucide-react') || id.includes('clsx')) return 'vendor-ui'
            return 'vendor'
          }
        },
      },
    },
    commonjsOptions: {
      include: [/node_modules/],
      transformMixedEsModules: true,
    },
  },
}))
