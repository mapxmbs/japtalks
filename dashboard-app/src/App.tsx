import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import React, { useEffect, useRef, useState } from 'react'
import { AuthProvider } from './contexts/AuthContext'
import { PermissionProvider } from './contexts/PermissionContext'
import { DashboardProvider } from './contexts/DashboardContext'
import { MainDashboard } from './pages/MainDashboard'
import { FormsPage } from './pages/FormsPage'
import { InboxPage } from './pages/InboxPage'
import { Sectors } from './pages/forms/Sectors'
import { FormBuilder } from './pages/forms/FormBuilder'
import { ManageForms } from './pages/forms/ManageForms'
import { JotformMigration } from './pages/forms/JotformMigration'
import { FormApprovals } from './pages/FormApprovals'
import { ReportsDashboard } from './pages/ReportsDashboard'
import { FormTableV2Page } from './pages/FormTableV2Page'
import { SharedFormTableV2Page } from './pages/SharedFormTableV2Page'
import { StatsFormsPage } from './pages/stats/StatsFormsPage'
import { StatsResponsesPage } from './pages/stats/StatsResponsesPage'
import { StatsTodayPage } from './pages/stats/StatsTodayPage'
import { StatsPendingPage } from './pages/stats/StatsPendingPage'
import { Loading } from './components/ui/Loading'
import { TransitionOverlay } from './components/ui/TransitionOverlay'
import { ErrorBoundary } from '@japhub/shared'

const TRANSITION_MIN_MS = 500

// Componente para gerenciar transições suaves entre rotas
function AnimatedRoutes() {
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
<<<<<<< HEAD
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ 
          type: 'tween', 
          ease: [0.4, 0, 0.2, 1], 
          duration: 0.2 
        }}
        style={{ 
          width: '100%', 
          height: '100%', 
          minHeight: '100vh',
          backgroundColor: '#F0EFEE'
        }}
      >
        <Routes location={location}>
          <Route path="/" element={<MainDashboard />} />
          <Route path="/login" element={<Login />} />
          
          {/* Novas rotas - Estilo Jotform */}
          <Route path="/forms" element={<FormsPage />} />
          <Route path="/forms/manage" element={<ManageForms />} />
          <Route path="/forms/sectors" element={<Sectors />} />
          <Route path="/forms/builder/new" element={<FormBuilder />} />
          <Route path="/forms/builder/:id" element={<FormBuilder />} />
          <Route path="/forms/migration" element={<JotformMigration />} />
          <Route path="/forms/:formId/table" element={<FormTableV2Page />} />
          <Route path="/t/:shareToken" element={<SharedFormTableV2Page />} />
          <Route path="/forms/:formId/inbox" element={<InboxPage />} />
          <Route path="/forms/:formId/dashboard" element={<MainDashboard />} />
          <Route path="/inbox" element={<InboxPage />} />
          <Route path="/approvals" element={<FormApprovals />} />
          <Route path="/reports" element={<ReportsDashboard />} />
          
          <Route path="/loading" element={<Loading />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
=======
    <>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            type: 'tween',
            ease: [0.4, 0, 0.2, 1],
            duration: 0.2
          }}
          style={{
            width: '100%',
            height: '100%',
            minHeight: '100vh',
            backgroundColor: '#F0EFEE'
          }}
        >
          <Routes location={location}>
            <Route path="/" element={<MainDashboard />} />

            {/* Novas rotas - Estilo Jotform */}
            <Route path="/forms" element={<FormsPage />} />
            <Route path="/forms/manage" element={<ManageForms />} />
            <Route path="/forms/sectors" element={<Sectors />} />
            <Route path="/forms/builder/new" element={<FormBuilder />} />
            <Route path="/forms/builder/:id" element={<FormBuilder />} />
            <Route path="/forms/migration" element={<JotformMigration />} />
            <Route path="/forms/:formId/table" element={<FormTableV2Page />} />
            <Route path="/t/:shareToken" element={<SharedFormTableV2Page />} />
            <Route path="/forms/:formId/inbox" element={<InboxPage />} />
            <Route path="/forms/:formId/dashboard" element={<MainDashboard />} />
            <Route path="/inbox" element={<InboxPage />} />
            <Route path="/approvals" element={<FormApprovals />} />
            <Route path="/stats/forms" element={<StatsFormsPage />} />
            <Route path="/stats/responses" element={<StatsResponsesPage />} />
            <Route path="/stats/today" element={<StatsTodayPage />} />
            <Route path="/stats/pending" element={<StatsPendingPage />} />

            <Route path="/loading" element={<Loading />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
      {showTransition && <TransitionOverlay />}
    </>
>>>>>>> origin/alteracoes-mai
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
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PermissionProvider>
          <DashboardProvider>
            <div 
              className="min-h-screen" 
              style={{ 
                backgroundColor: '#F0EFEE',
                position: 'relative',
                width: '100%',
                height: '100%'
              }}
            >
              <AnimatedRoutes />
            </div>
          </DashboardProvider>
        </PermissionProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default App