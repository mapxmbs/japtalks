import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import React from 'react'
import { AuthProvider } from './contexts/AuthContext'
import { PermissionProvider } from './contexts/PermissionContext'
import { DashboardProvider } from './contexts/DashboardContext'
import { MainDashboard } from './pages/MainDashboard'
import { ResponsesTable } from './pages/ResponsesTable'
import { FormResponsesList } from './pages/FormResponsesList'
import { FormSubmissionsTable } from './pages/FormSubmissionsTable'
import { FormsPage } from './pages/FormsPage'
import { FormTablePage } from './pages/FormTablePage'
import { InboxPage } from './pages/InboxPage'
import { Sectors } from './pages/forms/Sectors'
import { FormBuilder } from './pages/forms/FormBuilder'
import { ManageForms } from './pages/forms/ManageForms'
import { JotformMigration } from './pages/forms/JotformMigration'
import { FormApprovals } from './pages/FormApprovals'
import { Login } from './pages/Login'
import { Loading } from './components/ui/Loading'
import { ErrorBoundary } from '@japhub/shared'

// Componente de teste inline para verificar se o CSS está funcionando
const InlineTest = () => (
  <div style={{
    minHeight: '100vh',
    backgroundColor: '#f3f4f6',
    padding: '2rem',
    fontFamily: 'Inter, system-ui, sans-serif'
  }}>
    <div style={{
      maxWidth: '1200px',
      margin: '0 auto'
    }}>
      <h1 style={{
        fontSize: '2rem',
        fontWeight: 'bold',
        color: '#111827',
        marginBottom: '2rem'
      }}>
        Teste Inline CSS - JAPHub Dashboard
      </h1>
      
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '1.5rem',
        marginBottom: '2rem'
      }}>
        {/* Card 1 */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
          padding: '1.5rem',
          border: '1px solid #e5e7eb'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '1rem'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              backgroundColor: '#dbeafe',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <span style={{ color: '#2563eb', fontSize: '1.5rem' }}>📊</span>
            </div>
            <div>
              <h3 style={{
                fontSize: '1.125rem',
                fontWeight: '600',
                color: '#111827',
                margin: 0
              }}>
                Total de Formulários
              </h3>
              <p style={{
                fontSize: '1.5rem',
                fontWeight: 'bold',
                color: '#2563eb',
                margin: 0
              }}>
                24
              </p>
            </div>
          </div>
          <p style={{
            fontSize: '0.875rem',
            color: '#6b7280',
            margin: 0
          }}>
            <span style={{ color: '#16a34a', fontWeight: '500' }}>+12%</span> vs mês anterior
          </p>
        </div>

        {/* Card 2 */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
          padding: '1.5rem',
          border: '1px solid #e5e7eb'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '1rem'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              backgroundColor: '#dcfce7',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <span style={{ color: '#16a34a', fontSize: '1.5rem' }}>✅</span>
            </div>
            <div>
              <h3 style={{
                fontSize: '1.125rem',
                fontWeight: '600',
                color: '#111827',
                margin: 0
              }}>
                Aprovadas Hoje
              </h3>
              <p style={{
                fontSize: '1.5rem',
                fontWeight: 'bold',
                color: '#16a34a',
                margin: 0
              }}>
                12
              </p>
            </div>
          </div>
          <p style={{
            fontSize: '0.875rem',
            color: '#6b7280',
            margin: 0
          }}>
            <span style={{ color: '#16a34a', fontWeight: '500' }}>+8%</span> vs ontem
          </p>
        </div>

        {/* Card 3 */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
          padding: '1.5rem',
          border: '1px solid #e5e7eb'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '1rem'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              backgroundColor: '#fef3c7',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <span style={{ color: '#d97706', fontSize: '1.5rem' }}>⏳</span>
            </div>
            <div>
              <h3 style={{
                fontSize: '1.125rem',
                fontWeight: '600',
                color: '#111827',
                margin: 0
              }}>
                Pendentes
              </h3>
              <p style={{
                fontSize: '1.5rem',
                fontWeight: 'bold',
                color: '#d97706',
                margin: 0
              }}>
                8
              </p>
            </div>
          </div>
          <p style={{
            fontSize: '0.875rem',
            color: '#6b7280',
            margin: 0
          }}>
            <span style={{ color: '#dc2626', fontWeight: '500' }}>-5%</span> vs ontem
          </p>
        </div>
      </div>

      {/* Botões de teste */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <button style={{
          backgroundColor: '#2563eb',
          color: 'white',
          padding: '0.5rem 1rem',
          borderRadius: '6px',
          border: 'none',
          cursor: 'pointer',
          fontWeight: '500',
          fontSize: '0.875rem'
        }}>
          Botão Primário
        </button>
        <button style={{
          backgroundColor: '#16a34a',
          color: 'white',
          padding: '0.5rem 1rem',
          borderRadius: '6px',
          border: 'none',
          cursor: 'pointer',
          fontWeight: '500',
          fontSize: '0.875rem'
        }}>
          Botão Sucesso
        </button>
        <button style={{
          backgroundColor: '#dc2626',
          color: 'white',
          padding: '0.5rem 1rem',
          borderRadius: '6px',
          border: 'none',
          cursor: 'pointer',
          fontWeight: '500',
          fontSize: '0.875rem'
        }}>
          Botão Perigo
        </button>
        <button style={{
          backgroundColor: 'transparent',
          color: '#374151',
          padding: '0.5rem 1rem',
          borderRadius: '6px',
          border: '1px solid #d1d5db',
          cursor: 'pointer',
          fontWeight: '500',
          fontSize: '0.875rem'
        }}>
          Botão Outline
        </button>
      </div>

      {/* Input de teste */}
      <div style={{
        maxWidth: '400px'
      }}>
        <label style={{
          display: 'block',
          fontSize: '0.875rem',
          fontWeight: '500',
          color: '#374151',
          marginBottom: '0.5rem'
        }}>
          Campo de Teste
        </label>
        <input 
          type="text" 
          placeholder="Digite algo aqui..." 
          style={{
            width: '100%',
            height: '40px',
            padding: '0.5rem 0.75rem',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            fontSize: '0.875rem',
            backgroundColor: 'white'
          }}
        />
      </div>

      <div style={{
        marginTop: '2rem',
        padding: '1rem',
        backgroundColor: '#fef2f2',
        border: '1px solid #fecaca',
        borderRadius: '6px'
      }}>
        <p style={{
          color: '#dc2626',
          margin: 0,
          fontSize: '0.875rem'
        }}>
          <strong>Diagnóstico:</strong> Se você consegue ver este layout com cores, sombras e estilos, 
          o problema não é com o React ou o JavaScript. O problema que está acontecendo é que o CSS/Tailwind não está sendo aplicado corretamente.
        </p>
      </div>
    </div>
  </div>
)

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
          <Route path="/forms/:formId/table" element={<FormTablePage />} />
          <Route path="/forms/:formId/inbox" element={<InboxPage />} />
          <Route path="/forms/:formId/dashboard" element={<MainDashboard />} />
          <Route path="/inbox" element={<InboxPage />} />
          <Route path="/approvals" element={<FormApprovals />} />
          
          {/* Rotas antigas mantidas para compatibilidade */}
          <Route path="/responses-old" element={<ResponsesTable />} />
          <Route path="/responses" element={<FormResponsesList />} />
          <Route path="/responses/:formId" element={<FormSubmissionsTable />} />
          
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