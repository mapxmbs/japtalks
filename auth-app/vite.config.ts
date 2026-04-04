import { defineConfig, Plugin } from 'vite'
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

// @vercel-force-build
export default defineConfig({
  plugins: [react(), handleConnReset()],
  resolve: {
    alias: {
      '@japhub/shared': path.resolve(__dirname, '../shared'),
      react: path.resolve(__dirname, 'node_modules/react'),
      'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
      'react/jsx-runtime': path.resolve(__dirname, 'node_modules/react/jsx-runtime'),
    },
    preserveSymlinks: true,
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    // Excluir o pacote shared da otimização automática
    // pois ele tem peerDependencies que podem não estar instaladas aqui
    exclude: ['@japhub/shared'],
    include: ['react', 'react-dom', 'react/jsx-runtime'],
  },
  build: {
    commonjsOptions: {
      transformMixedEsModules: true,
      include: [/node_modules/],
    },
    rollupOptions: {
      external: [],
    },
  },
  server: {
    port: Number(process.env.PORT) || 5177,
    host: true, // ouvir em 0.0.0.0 para o proxy (127.0.0.1) conseguir conectar
    strictPort: true,
    open: false, // não abrir navegador na 5177; usar sempre http://localhost:5175
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      },
      '/japdaily': {
        target: 'http://localhost:5180',
        changeOrigin: true,
        ws: true
      }
    }
  }
})

