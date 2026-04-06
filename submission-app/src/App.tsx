import { Routes, Route } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { SectorProvider } from './contexts/SectorContext'
import { Loading } from './components/layout/Loading'
import { ErrorBoundary } from '@japhub/shared'
import { lazy, Suspense } from 'react'

const Home = lazy(() => import('./pages/Home').then(m => ({ default: m.Home })))
const FormFill = lazy(() => import('./pages/FormFill').then(m => ({ default: m.FormFill })))
const Success = lazy(() => import('./pages/Success').then(m => ({ default: m.Success })))
const SubmissionHistory = lazy(() => import('./pages/SubmissionHistory').then(m => ({ default: m.SubmissionHistory })))
const MyTablesPage = lazy(() => import('./pages/MyTablesPage').then(m => ({ default: m.MyTablesPage })))
const WellnessBooking = lazy(() => import('./pages/WellnessBooking').then(m => ({ default: m.WellnessBooking })))

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated } = useAuth()
  if (isLoading) return <Loading />
  if (!isAuthenticated) return <Loading />
  return <>{children}</>
}

function AppContent() {
  return (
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
  )
}

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SectorProvider>
        <div className="min-h-screen bg-japhub-gray-light">
          <AuthGate>
            <AppContent />
          </AuthGate>
        </div>
        </SectorProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default App
