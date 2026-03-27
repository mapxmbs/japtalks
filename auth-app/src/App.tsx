import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { Toaster } from 'react-hot-toast'
import { useEffect, useRef, useState } from 'react'
import { APP_CONFIG } from '@japhub/shared'
import { Login } from './pages/Login'
import { AppSelector } from './pages/AppSelector'
import { RootGateway } from './pages/RootGateway'
import { TransitionOverlay } from './components/layout/TransitionOverlay'

const TRANSITION_MIN_MS = 500

function AppRoutes() {
  const location = useLocation()
  const [showTransition, setShowTransition] = useState(false)
  const prevKeyRef = useRef<string | null>(null)

  useEffect(() => {
    if (prevKeyRef.current !== null && prevKeyRef.current !== location.key) {
      setShowTransition(true)
      const t = setTimeout(() => setShowTransition(false), TRANSITION_MIN_MS)
      return () => clearTimeout(t)
    }
    prevKeyRef.current = location.key
  }, [location.key])

  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/apps" element={<AppSelector />} />
        <Route path="/" element={<RootGateway />} />
        <Route path="*" element={<RootGateway />} />
      </Routes>
      {showTransition && <TransitionOverlay />}
    </>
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

