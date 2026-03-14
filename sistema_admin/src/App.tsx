import React, { useState, useEffect, useRef } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { SidebarProvider } from './contexts/SidebarContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { Dashboard } from './pages/Dashboard';
import { Users } from './pages/Users';
import { Settings } from './pages/Settings';
import { Permissions } from './pages/Permissions';
import { FinanceGovernance } from './pages/FinanceGovernance';
import { Departments } from './pages/Departments';
import { CostCenters } from './pages/CostCenters';
import { ExpenseUnits } from './pages/ExpenseUnits';
import { AppsJapformAdmin } from './pages/AppsJapformAdmin';
import { AppsJapfinance } from './pages/AppsJapfinance';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ErrorBoundary } from '@japhub/shared';
import { Toaster } from 'react-hot-toast';
<<<<<<< HEAD
import { ModernLoading } from './components/ui/ModernLoading';
=======
import { TransitionOverlay } from './components/layout/TransitionOverlay';

const TRANSITION_MIN_MS = 500;

/** Título do header por rota (nome da funcionalidade em vez de "Olá, Administrador"). */
const ROUTE_HEADER_TITLES: Record<string, { title: string; subtitle?: string }> = {
  '/dashboard': { title: 'Visão Geral', subtitle: 'Administração do Sistema' },
  '/users': { title: 'Usuários', subtitle: 'Administração do Sistema' },
  '/permissions': { title: 'Permissões', subtitle: 'Administração do Sistema' },
  '/settings': { title: 'Configurações', subtitle: 'Administração do Sistema' },
  '/finance-governance': { title: 'Governança', subtitle: 'Administração do Sistema' },
  '/departments': { title: 'Departamentos', subtitle: 'Administração do Sistema' },
  '/cost-centers': { title: 'Centros de Custo', subtitle: 'Administração do Sistema' },
  '/expense-units': { title: 'Unidades de Despesa', subtitle: 'Administração do Sistema' },
  '/apps/japform-admin': { title: 'JAPForm Admin', subtitle: 'Administração do Sistema' },
  '/apps/japfinance': { title: 'JAPFinance', subtitle: 'Administração do Sistema' },
};

/** Padrão global: header rola com o conteúdo em todas as telas; só o footer é estático. (Exceção: tela inicial e login não usam este layout.) */
interface LayoutWithStaticFooterProps {
  sidebarOpen: boolean;
  setSidebarOpen: (v: boolean) => void;
}

const LayoutWithStaticFooter: React.FC<LayoutWithStaticFooterProps> = ({
  sidebarOpen,
  setSidebarOpen,
}) => {
  const location = useLocation();
  const pathname = location.pathname || '/dashboard';
  const headerMeta = ROUTE_HEADER_TITLES[pathname];

  return (
    <div className="flex min-h-screen h-screen overflow-hidden bg-japhub-gray-light lg:[--header-height:140px]" style={{ ['--header-height' as string]: '128px' }}>
      <Sidebar isOpen={sidebarOpen} onToggle={setSidebarOpen} />
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <main className="flex-1 min-h-0 overflow-x-hidden overflow-y-auto bg-japhub-gray-light main-scroll-clean">
          <Header
            onMenuClick={() => setSidebarOpen(!sidebarOpen)}
            title={headerMeta?.title}
            subtitle={headerMeta?.subtitle}
          />
          <div className="main-container pt-3 pb-6 lg:pt-4 lg:pb-8 px-6 lg:px-8 xl:px-10">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/users" element={<Users />} />
              <Route path="/permissions" element={<Permissions />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/finance-governance" element={<FinanceGovernance />} />
              <Route path="/departments" element={<Departments />} />
              <Route path="/cost-centers" element={<CostCenters />} />
              <Route path="/expense-units" element={<ExpenseUnits />} />
              <Route path="/apps/japform-admin" element={<AppsJapformAdmin />} />
              <Route path="/apps/japfinance" element={<AppsJapfinance />} />
            </Routes>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
};

// Sincroniza preferência de alto contraste (definida na tela inicial do JAPForm) em todo o sistema
function useHighContrastSync() {
  useEffect(() => {
    const saved = localStorage.getItem('highContrast');
    if (saved === 'true') {
      document.documentElement.classList.add('high-contrast');
    } else {
      document.documentElement.classList.remove('high-contrast');
    }
  }, []);
}
>>>>>>> origin/alteracoes-mai

// Componente interno que usa o contexto (evita useErrorToast do shared = uma única cópia de React)
const AppContent: React.FC = () => {
  useHighContrastSync();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
<<<<<<< HEAD
=======
  const [showTransition, setShowTransition] = useState(false);
  const prevKeyRef = useRef<string | null>(null);
>>>>>>> origin/alteracoes-mai

  useEffect(() => {
    // Carregamento inicial curto; tela padrão (cubinho + "Carregando") já é exibida
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 800);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (prevKeyRef.current !== null && prevKeyRef.current !== location.key) {
      setShowTransition(true);
      const t = setTimeout(() => setShowTransition(false), TRANSITION_MIN_MS);
      return () => clearTimeout(t);
    }
    prevKeyRef.current = location.key;
  }, [location.key]);

  if (isLoading) {
    return <TransitionOverlay />;
  }

  return (
    <ThemeProvider>
      <AuthProvider>
        <div className="page-layout bg-japhub-gray-light">
          <Routes>
            {/* Todas as telas: header rola com conteúdo; footer sempre estático. Login único via auth-app. */}
            <Route
              path="/*"
              element={
                <ProtectedRoute>
<<<<<<< HEAD
                  {/* Layout principal com sidebar */}
                  <div className="flex h-screen">
                    <Sidebar isOpen={sidebarOpen} onToggle={setSidebarOpen} />
                    <div className="flex-1 flex flex-col min-w-0">
                      <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
                      {/* Container principal centralizado com max-width */}
                      <main className="flex-1 overflow-auto">
                        <div className="main-container py-1.5rem">
                          <Routes>
                            <Route path="/" element={<Navigate to="/dashboard" replace />} />
                            <Route path="/dashboard" element={<Dashboard />} />
                            <Route path="/users" element={<Users />} />
                            <Route path="/permissions" element={<Permissions />} />
                            <Route path="/settings" element={<Settings />} />
                            <Route path="/finance-governance" element={<FinanceGovernance />} />
                            <Route path="/departments" element={<Departments />} />
                            <Route path="/cost-centers" element={<CostCenters />} />
                            <Route path="/expense-units" element={<ExpenseUnits />} />
                          </Routes>
                        </div>
                      </main>
                    </div>
                  </div>
=======
                  <LayoutWithStaticFooter
                    sidebarOpen={sidebarOpen}
                    setSidebarOpen={setSidebarOpen}
                  />
>>>>>>> origin/alteracoes-mai
                </ProtectedRoute>
              }
            />
          </Routes>
          {showTransition && <TransitionOverlay />}
        </div>
        <Toaster position="top-right" toastOptions={{ duration: 5000 }} />
      </AuthProvider>
    </ThemeProvider>
  );
};

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <SidebarProvider>
            <AppContent />
          </SidebarProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
