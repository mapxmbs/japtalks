import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  // base /submission/ apenas em build (produção com reverse proxy)
  // Em dev cada app roda na sua própria porta sem path prefix
  base: command === 'build' ? '/submission/' : '/',
  plugins: [
    react(),
    // No build: copiar public/icons para dist/submission/icons para /submission/icons/ funcionar em produção
    {
      name: 'copy-icons-under-base',
      apply: 'build',
      closeBundle() {
        const src = path.join(__dirname, 'public', 'icons')
        const dest = path.join(__dirname, 'dist', 'submission', 'icons')
        if (!fs.existsSync(src)) return
        fs.mkdirSync(dest, { recursive: true })
        for (const name of fs.readdirSync(src)) {
          const srcFile = path.join(src, name)
          if (fs.statSync(srcFile).isFile()) fs.copyFileSync(srcFile, path.join(dest, name))
        }
      },
    },
  ],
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
}))
