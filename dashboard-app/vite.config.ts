import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
    // Garantir que dependências do shared sejam resolvidas do dashboard-app
    dedupe: ['jspdf', 'jspdf-autotable', 'xlsx'],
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
      'xlsx',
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
    sourcemap: true,
    commonjsOptions: {
      include: [/shared/, /node_modules/],
      transformMixedEsModules: true,
    },
  },
})
