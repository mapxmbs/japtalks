import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { SidebarProvider } from './contexts/SidebarContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { Dashboard } from './pages/Dashboard';
import { Users } from './pages/Users';
import { Settings } from './pages/Settings';
import { Permissions } from './pages/Permissions';
import { FinanceGovernance } from './pages/FinanceGovernance';
import { Departments } from './pages/Departments';
import { CostCenters } from './pages/CostCenters';
import { ExpenseUnits } from './pages/ExpenseUnits';
import { Login } from './pages/Login';
import LoginGoogle from './pages/LoginGoogle';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ErrorBoundary } from '@japhub/shared';
import { Toaster } from 'react-hot-toast';
import { ModernLoading } from './components/ui/ModernLoading';
import { useSidebar } from './contexts/SidebarContext';

// Componente interno que usa o contexto (evita useErrorToast do shared = uma única cópia de React)
const AppContent: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { sidebarCollapsed } = useSidebar();

  useEffect(() => {
    // Simular carregamento inicial
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  if (isLoading) {
    return <ModernLoading text="Iniciando JAPHub..." size="xl" />;
  }

  return (
    <ThemeProvider>
      <AuthProvider>
        <div className="page-layout bg-gray-50">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/login-google" element={<LoginGoogle />} />
            {/* Demais rotas - Com sidebar e header */}
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  {/* Layout principal com sidebar */}
                  <div className="flex h-screen">
                    {!sidebarCollapsed && (
                      <Sidebar isOpen={sidebarOpen} onToggle={setSidebarOpen} />
                    )}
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
                </ProtectedRoute>
              }
            />
          </Routes>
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
