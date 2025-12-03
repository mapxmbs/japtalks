import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { Toaster } from 'react-hot-toast'
import { APP_CONFIG } from '@japhub/shared'
import { Login } from './pages/Login'
import { AppSelector } from './pages/AppSelector'

function App() {
  // Tentar obter de múltiplas fontes
  const clientId = APP_CONFIG.GOOGLE_CLIENT_ID || (typeof import.meta !== 'undefined' ? import.meta.env.VITE_GOOGLE_CLIENT_ID : '') || ''
  
  return (
    <GoogleOAuthProvider clientId={clientId}>
      <BrowserRouter>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/apps" element={<AppSelector />} />
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </GoogleOAuthProvider>
  )
}

export default App

