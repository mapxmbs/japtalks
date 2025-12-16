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
    // Garantir que dependências do shared sejam resolvidas corretamente
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    // Excluir o pacote shared da otimização automática
    // pois ele tem peerDependencies que podem não estar instaladas aqui
    exclude: ['@japhub/shared'],
  },
  server: {
    port: 5174,
    host: 'localhost',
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
  define: {
    'import.meta.env': 'import.meta.env',
  },
})
