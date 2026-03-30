import { defineConfig, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'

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
  base: process.env.VERCEL ? '/' : '/submission/',
  plugins: [
    react(),
    handleConnReset(),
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
      // Fonte TS do shared — igual japfinance; evita pré-bundle .vite sem exports novos (ex.: HubTopbar)
      '@japhub/shared': path.resolve(__dirname, '../shared/index.ts'),
      react: path.resolve(__dirname, 'node_modules/react'),
      'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
      'react/jsx-runtime': path.resolve(__dirname, 'node_modules/react/jsx-runtime'),
    },
    preserveSymlinks: true,
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    exclude: ['@japhub/shared'],
  },
  server: {
    port: 5174,
    // 0.0.0.0: o proxy 5175 conecta em 127.0.0.1 — em alguns Windows só "localhost" não escuta IPv4.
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
    commonjsOptions: {
      include: [/node_modules/],
      transformMixedEsModules: true,
    },
  },
  define: {
    'import.meta.env': 'import.meta.env',
  },
}))
