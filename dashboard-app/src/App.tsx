import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import React from 'react'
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
import { FormTableV2Page } from './pages/FormTableV2Page'
import { SharedFormTableV2Page } from './pages/SharedFormTableV2Page'
import { Login } from './pages/Login'
import { Loading } from './components/ui/Loading'
import { ErrorBoundary } from '@japhub/shared'

// Componente para gerenciar transições suaves entre rotas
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
          
          <Route path="/loading" element={<Loading />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  )
}

function App() {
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