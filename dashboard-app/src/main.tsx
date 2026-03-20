import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App.tsx'
import './styles/simple.css'

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  window.location.reload()
})

// Detecta o basename pelo pathname real do navegador (mais confiável que import.meta.env.BASE_URL via proxy)
const basename = window.location.pathname.startsWith('/dashboard') ? '/dashboard' : ''

ReactDOM.createRoot(document.getElementById('root')!).render(
  // StrictMode desabilitado temporariamente para evitar dupla execução em desenvolvimento
  <BrowserRouter basename={basename}>
    <App />
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 3000,
        style: {
          background: '#363636',
          color: '#fff',
        },
        success: {
          duration: 3000,
          iconTheme: {
            primary: '#10b981',
            secondary: '#fff',
          },
        },
        error: {
          duration: 4000,
          iconTheme: {
            primary: '#ef4444',
            secondary: '#fff',
          },
        },
      }}
    />
  </BrowserRouter>
)
