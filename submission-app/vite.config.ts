import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'

// https://vitejs.dev/config/
<<<<<<< HEAD
export default defineConfig(({ command }) => ({
  // base /submission/ apenas em build (produção com reverse proxy)
  // Em dev cada app roda na sua própria porta sem path prefix
  base: command === 'build' ? '/submission/' : '/',
  plugins: [
    react(),
=======
export default defineConfig({
  base: '/submission/',
  plugins: [
    react(),
    // Servir ícones da pasta public em /submission/icons/ para que funcionem quando a URL está em /submission/
    {
      name: 'serve-icons-under-base',
      apply: 'serve',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (!req.url?.startsWith('/submission/icons/')) return next()
          const filename = decodeURIComponent(req.url.replace(/^\/submission\/icons\//, '').replace(/\?.*$/, ''))
          if (filename.includes('..')) return next()
          const filePath = path.join(__dirname, 'public', 'icons', filename)
          if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return next()
          res.setHeader('Content-Type', filename.endsWith('.svg') ? 'image/svg+xml' : 'application/octet-stream')
          fs.createReadStream(filePath).pipe(res)
        })
      },
    },
>>>>>>> origin/alteracoes-mai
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
