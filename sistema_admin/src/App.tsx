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
import { Login } from './pages/Login';
import LoginGoogle from './pages/LoginGoogle';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ErrorBoundary } from '@japhub/shared';
import { Toaster } from 'react-hot-toast';
import { TransitionOverlay } from './components/layout/TransitionOverlay';

const TRANSITION_MIN_MS = 500;

// Componente interno que usa o contexto (evita useErrorToast do shared = uma única cópia de React)
const AppContent: React.FC = () => {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showTransition, setShowTransition] = useState(false);
  const prevKeyRef = useRef<string | null>(null);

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
            <Route path="/login" element={<Login />} />
            <Route path="/login-google" element={<LoginGoogle />} />
            {/* Demais rotas - Com sidebar e header */}
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <div className="flex h-screen overflow-hidden bg-japhub-gray-light">
                    <Sidebar isOpen={sidebarOpen} onToggle={setSidebarOpen} />
                    <div className="flex-1 flex flex-col min-w-0 min-h-0">
                      <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
                      <main className="flex-1 overflow-auto bg-japhub-gray-light flex flex-col">
                        <div className="main-container pt-4 pb-6 sm:pt-5 sm:pb-8 px-6 lg:px-8 xl:px-10 flex-1">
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
