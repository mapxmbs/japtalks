import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { Toaster } from 'react-hot-toast'
import { lazy, Suspense, useEffect } from 'react'
import { APP_CONFIG } from '@japhub/shared'

const Login = lazy(() => import('./pages/Login').then(m => ({ default: m.Login })))
const AppSelector = lazy(() => import('./pages/AppSelector').then(m => ({ default: m.AppSelector })))
const RootGateway = lazy(() => import('./pages/RootGateway').then(m => ({ default: m.RootGateway })))

const MinimalLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-japhub-gray-light">
    <div className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-700 rounded-full animate-spin" />
  </div>
)

function AppRoutes() {
  return (
    <Suspense fallback={<MinimalLoader />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/apps" element={<AppSelector />} />
        <Route path="/" element={<RootGateway />} />
        <Route path="*" element={<RootGateway />} />
      </Routes>
    </Suspense>
  )
}

// Sincroniza preferência de alto contraste (definida na tela inicial do JAPForm) em todo o sistema
function useHighContrastSync() {
  useEffect(() => {
    const saved = localStorage.getItem('highContrast')
    if (saved === 'true') {
      document.documentElement.classList.add('high-contrast')
    } else {
      document.documentElement.classList.remove('high-contrast')
    }
  }, [])
}

function App() {
  useHighContrastSync()
  // Tentar obter de múltiplas fontes
  const clientId = APP_CONFIG.GOOGLE_CLIENT_ID || (typeof import.meta !== 'undefined' ? import.meta.env.VITE_GOOGLE_CLIENT_ID : '') || ''
  
  return (
    <GoogleOAuthProvider clientId={clientId}>
      <BrowserRouter>
        <Toaster position="top-right" />
        <AppRoutes />
      </BrowserRouter>
    </GoogleOAuthProvider>
  )
}

export default App

