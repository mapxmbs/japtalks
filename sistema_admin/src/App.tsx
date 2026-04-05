import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { SidebarProvider } from './contexts/SidebarContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ErrorBoundary } from '@japhub/shared';
import { Toaster } from 'react-hot-toast';
import { installGlobalAxiosInterceptors } from './utils/apiConfig';
import { icons } from './config/icons';

const Dashboard = lazy(() => import('./pages/Dashboard').then(m => ({ default: m.Dashboard })));
const Users = lazy(() => import('./pages/Users').then(m => ({ default: m.Users })));
const Settings = lazy(() => import('./pages/Settings').then(m => ({ default: m.Settings })));
const Permissions = lazy(() => import('./pages/Permissions').then(m => ({ default: m.Permissions })));
const Departments = lazy(() => import('./pages/Departments').then(m => ({ default: m.Departments })));
const CostCenters = lazy(() => import('./pages/CostCenters').then(m => ({ default: m.CostCenters })));
const ExpenseUnits = lazy(() => import('./pages/ExpenseUnits').then(m => ({ default: m.ExpenseUnits })));
const FinancialControl = lazy(() => import('./pages/FinancialControl').then(m => ({ default: m.FinancialControl })));
const AppsJapformAdmin = lazy(() => import('./pages/AppsJapformAdmin').then(m => ({ default: m.AppsJapformAdmin })));
const AppsJapfinance = lazy(() => import('./pages/AppsJapfinance').then(m => ({ default: m.AppsJapfinance })));

installGlobalAxiosInterceptors();

/** Título do header por rota (nome da funcionalidade em vez de "Olá, Administrador"). */
const ROUTE_HEADER_TITLES: Record<string, { title: string; subtitle?: string }> = {
  '/dashboard': { title: 'Visão Geral', subtitle: 'Administração do Sistema' },
  '/users': { title: 'Usuários', subtitle: 'Administração do Sistema' },
  '/permissions': { title: 'Permissões', subtitle: 'Administração do Sistema' },
  '/settings': { title: 'Configurações', subtitle: 'Administração do Sistema' },

  '/financial-control': { title: 'Controle Financeiro', subtitle: 'Administração do Sistema' },
  '/departments': { title: 'Departamentos', subtitle: 'Administração do Sistema' },
  '/cost-centers': { title: 'Centros de Custo', subtitle: 'Administração do Sistema' },
  '/expense-units': { title: 'Unidades de Despesa', subtitle: 'Administração do Sistema' },
  '/apps/japform-admin': { title: 'JAPForm Admin', subtitle: 'Administração do Sistema' },
  '/apps/japfinance': { title: 'JAPFinance', subtitle: 'Administração do Sistema' },
};

const PageLoadingFallback = () => (
  <div className="flex items-center justify-center min-h-[40vh]">
    <div className="text-center">
      <img
        src={icons.logoJaphub}
        alt=""
        className="w-10 h-10 mx-auto mb-3 opacity-90 animate-spin"
        aria-hidden
      />
      <p className="text-sm text-zinc-500 font-medium">Carregando...</p>
    </div>
  </div>
);

/** Padrão global: header rola com o conteúdo em todas as telas; só o footer é estático. */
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
    <div
      className="flex min-h-screen h-screen bg-japhub-gray-light"
      style={{
        ['--header-height' as string]: '160px',
        ['--hub-topbar-strip-height' as string]: '96px',
        ['--sidebar-brand-height' as string]: '160px',
      }}
    >
      <Sidebar isOpen={sidebarOpen} onToggle={setSidebarOpen} />
      <div className="relative z-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <main className="flex-1 min-h-0 overflow-x-hidden overflow-y-auto bg-japhub-gray-light main-scroll-clean">
          <Header
            onMenuClick={() => setSidebarOpen(!sidebarOpen)}
            title={headerMeta?.title}
            subtitle={headerMeta?.subtitle}
          />
          <div className="main-container pt-3 pb-6 sm:pt-4 sm:pb-8 lg:px-8 xl:px-10">
            <Suspense fallback={<PageLoadingFallback />}>
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/users" element={<Users />} />
                <Route path="/permissions" element={<Permissions />} />
                <Route path="/settings" element={<Settings />} />

                <Route path="/financial-control" element={<FinancialControl />} />
                <Route path="/departments" element={<Departments />} />
                <Route path="/cost-centers" element={<CostCenters />} />
                <Route path="/expense-units" element={<ExpenseUnits />} />
                <Route path="/apps/japform-admin" element={<AppsJapformAdmin />} />
                <Route path="/apps/japfinance" element={<AppsJapfinance />} />
              </Routes>
            </Suspense>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
};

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

const AppContent: React.FC = () => {
  useHighContrastSync();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="page-layout bg-japhub-gray-light">
      <Routes>
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <LayoutWithStaticFooter
                sidebarOpen={sidebarOpen}
                setSidebarOpen={setSidebarOpen}
              />
            </ProtectedRoute>
          }
        />
      </Routes>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { background: '#363636', color: '#fff' },
          success: { duration: 3000, iconTheme: { primary: '#4caf50', secondary: '#fff' } },
          error: { duration: 5000, iconTheme: { primary: '#f44336', secondary: '#fff' } },
        }}
      />
    </div>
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
