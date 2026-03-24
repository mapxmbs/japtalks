import { Routes, Route, useLocation } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { SectorProvider } from './contexts/SectorContext'
import { Loading } from './components/layout/Loading'
import { TransitionOverlay } from './components/layout/TransitionOverlay'
import { ErrorBoundary } from '@japhub/shared'
import { useEffect, useRef, useState, lazy, Suspense } from 'react'

const Home = lazy(() => import('./pages/Home').then(m => ({ default: m.Home })))
const FormFill = lazy(() => import('./pages/FormFill').then(m => ({ default: m.FormFill })))
const Success = lazy(() => import('./pages/Success').then(m => ({ default: m.Success })))
const SubmissionHistory = lazy(() => import('./pages/SubmissionHistory').then(m => ({ default: m.SubmissionHistory })))
const MyTablesPage = lazy(() => import('./pages/MyTablesPage').then(m => ({ default: m.MyTablesPage })))
const WellnessBooking = lazy(() => import('./pages/WellnessBooking').then(m => ({ default: m.WellnessBooking })))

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

const TRANSITION_MIN_MS = 500

function AppContent() {
  useHighContrastSync()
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
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/form/:id" element={<FormFill />} />
          <Route path="/success" element={<Success />} />
          <Route path="/history" element={<SubmissionHistory />} />
          <Route path="/my-tables" element={<MyTablesPage />} />
          <Route path="/wellness" element={<WellnessBooking />} />
          <Route path="/loading" element={<Loading />} />
        </Routes>
      </Suspense>
      {showTransition && <TransitionOverlay />}
    </>
  )
}

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SectorProvider>
        <div className="min-h-screen bg-japhub-gray-light">
          <AppContent />
        </div>
        </SectorProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default App
