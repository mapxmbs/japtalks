import { Routes, Route, useLocation, Navigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, lazy, Suspense } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { PermissionProvider } from './contexts/PermissionContext'
import { DashboardProvider } from './contexts/DashboardContext'
import { Loading } from './components/ui/Loading'
import { ErrorBoundary } from '@japhub/shared'

const MainDashboard = lazy(() => import('./pages/MainDashboard').then(m => ({ default: m.MainDashboard })))
const InboxPage = lazy(() => import('./pages/InboxPage').then(m => ({ default: m.InboxPage })))
const Sectors = lazy(() => import('./pages/forms/Sectors').then(m => ({ default: m.Sectors })))
const States = lazy(() => import('./pages/forms/States').then(m => ({ default: m.States })))
const FormBuilder = lazy(() => import('./pages/forms/FormBuilder').then(m => ({ default: m.FormBuilder })))
const ManageForms = lazy(() => import('./pages/forms/ManageForms').then(m => ({ default: m.ManageForms })))
const JotformMigration = lazy(() => import('./pages/forms/JotformMigration').then(m => ({ default: m.JotformMigration })))
const FormLayoutBuilder = lazy(() => import('./pages/forms/FormLayoutBuilder').then(m => ({ default: m.FormLayoutBuilder })))
const FormApprovals = lazy(() => import('./pages/FormApprovals').then(m => ({ default: m.FormApprovals })))
const ReportsDashboard = lazy(() => import('./pages/ReportsDashboard').then(m => ({ default: m.ReportsDashboard })))
const FormTableV2Page = lazy(() => import('./pages/FormTableV2Page').then(m => ({ default: m.FormTableV2Page })))
const SharedFormTableV2Page = lazy(() => import('./pages/SharedFormTableV2Page').then(m => ({ default: m.SharedFormTableV2Page })))
const DirectTableAccessPage = lazy(() => import('./pages/DirectTableAccessPage').then(m => ({ default: m.DirectTableAccessPage })))
const DirectInboxPage = lazy(() => import('./pages/DirectInboxPage').then(m => ({ default: m.DirectInboxPage })))
const StatsFormsPage = lazy(() => import('./pages/stats/StatsFormsPage').then(m => ({ default: m.StatsFormsPage })))
const StatsResponsesPage = lazy(() => import('./pages/stats/StatsResponsesPage').then(m => ({ default: m.StatsResponsesPage })))
const StatsTodayPage = lazy(() => import('./pages/stats/StatsTodayPage').then(m => ({ default: m.StatsTodayPage })))
const StatsPendingPage = lazy(() => import('./pages/stats/StatsPendingPage').then(m => ({ default: m.StatsPendingPage })))
const WellnessAdmin = lazy(() => import('./pages/WellnessAdmin').then(m => ({ default: m.WellnessAdmin })))
const TablesPage = lazy(() => import('./pages/TablesPage').then(m => ({ default: m.TablesPage })))

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated, error } = useAuth()

  if (isLoading) return <Loading />

  if (!isAuthenticated && error) {
    return (
      <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center font-sans">
        <div className="text-center space-y-4">
          <p className="text-zinc-600 text-base">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-zinc-900 text-white rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) return <Loading />

  return <>{children}</>
}

function AnimatedRoutes() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{
          type: 'tween',
          ease: [0.4, 0, 0.2, 1],
          duration: 0.15
        }}
        className="flex min-h-0 w-full flex-1 flex-col bg-japhub-gray-light"
      >
        <Suspense fallback={<Loading />}>
          <Routes location={location}>
            <Route path="/" element={<MainDashboard />} />
            <Route path="/forms" element={<Navigate to="/forms/manage" replace />} />
            <Route path="/forms/manage" element={<ManageForms />} />
            <Route path="/forms/sectors" element={<Sectors />} />
            <Route path="/forms/states" element={<States />} />
            <Route path="/forms/layout-builder" element={<FormLayoutBuilder />} />
            <Route path="/forms/builder/new" element={<FormBuilder />} />
            <Route path="/forms/builder/:id" element={<FormBuilder />} />
            <Route path="/forms/migration" element={<JotformMigration />} />
            <Route path="/forms/:formId/table" element={<FormTableV2Page />} />
            <Route path="/t/:shareToken" element={<SharedFormTableV2Page />} />
            <Route path="/table/:formId" element={<DirectTableAccessPage />} />
            <Route path="/inbox/:formId" element={<DirectInboxPage />} />
            <Route path="/forms/:formId/inbox" element={<InboxPage />} />
            <Route path="/forms/:formId/dashboard" element={<MainDashboard />} />
            <Route path="/inbox" element={<InboxPage />} />
            <Route path="/tables" element={<TablesPage />} />
            <Route path="/approvals" element={<FormApprovals />} />
            <Route path="/reports" element={<ReportsDashboard />} />
            <Route path="/stats/forms" element={<StatsFormsPage />} />
            <Route path="/stats/responses" element={<StatsResponsesPage />} />
            <Route path="/stats/today" element={<StatsTodayPage />} />
            <Route path="/stats/pending" element={<StatsPendingPage />} />
            <Route path="/wellness" element={<WellnessAdmin />} />
            <Route path="/loading" element={<Loading />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  )
}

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
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PermissionProvider>
          <DashboardProvider>
            <AuthGate>
              <div className="relative flex min-h-screen min-h-0 w-full flex-1 flex-col bg-japhub-gray-light">
                <AnimatedRoutes />
              </div>
            </AuthGate>
          </DashboardProvider>
        </PermissionProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default App
