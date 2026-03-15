import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { FinanceLayout } from './components/layout/FinanceLayout';
import { DashboardPage } from './pages/DashboardPage';
import { HomeDashboardPage } from './pages/HomeDashboardPage';
import { PaymentRequestsPage } from './modules/jappay/pages/PaymentRequestsPage';
import { PaymentRequestsTablePage } from './modules/jappay/pages/PaymentRequestsTablePage';
import { ComplianceReviewPage } from './modules/jappay/pages/ComplianceReviewPage';
import { SchedulingPage } from './modules/jappay/pages/SchedulingPage';
import { CardExpensesPage } from './modules/jappay/pages/CardExpensesPage';
import { AccountsPayablePage } from './modules/jappay/pages/AccountsPayablePage';
import { AccountsPaidPage } from './modules/jappay/pages/AccountsPaidPage';
import { SubscriptionsPage } from './modules/jappay/pages/SubscriptionsPage';
import { BudgetDashboardPage } from './modules/cost-centers/pages/BudgetDashboardPage';
import { DepartmentsPage } from './modules/cost-centers/pages/DepartmentsPage';
import { DepartmentDetailPage } from './modules/cost-centers/pages/DepartmentDetailPage';
import { BudgetLinesPage } from './modules/cost-centers/pages/BudgetLinesPage';
import { BudgetTopSuppliersPage } from './modules/cost-centers/pages/BudgetTopSuppliersPage';
import { BudgetTopItemsPage } from './modules/cost-centers/pages/BudgetTopItemsPage';
import { BudgetPaymentsPage } from './modules/cost-centers/pages/BudgetPaymentsPage';
import { BudgetAlertsPage } from './modules/cost-centers/pages/BudgetAlertsPage';
import { BudgetImportPage } from './modules/cost-centers/pages/BudgetImportPage';
import { useAuthGuard } from './hooks/useAuthGuard';
import { LoadingView } from './components/ui/LoadingView';
import { AccessDenied } from './components/ui/AccessDenied';
import { ModulePermissionProvider } from './contexts/ModulePermissionContext';
import { ModulePermissionGuard } from './components/auth/ModulePermissionGuard';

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

const App = () => {
  useHighContrastSync();
  const { isReady, user, error } = useAuthGuard();

  if (error) {
    return <AccessDenied message={error} />;
  }

  if (!isReady || !user) {
    return <LoadingView message="Validando credenciais e permissões..." />;
  }

  return (
    <ModulePermissionProvider moduleName="japfinance" userId={user.id}>
      <ModulePermissionProvider moduleName="jappay" userId={user.id}>
        <Routes>
          {/* Rota da tabela sem sidebar - layout dedicado */}
          <Route
            path="/jappay/requests/table"
            element={
              <ModulePermissionGuard requireAccess moduleName="jappay">
                <PaymentRequestsTablePage />
              </ModulePermissionGuard>
            }
          />
          
          {/* Todas as rotas com FinanceLayout (sidebar + header + footer padrão) */}
          <Route
            path="*"
            element={
              <FinanceLayout user={user}>
                <Routes>
                  <Route path="/modules" element={<HomeDashboardPage />} />
                  <Route 
                    path="/" 
                    element={
                      <ModulePermissionGuard requireAccess moduleName="japfinance">
                        <Navigate to="/modules" replace />
                      </ModulePermissionGuard>
                    } 
                  />
                  {/* Redirecionar rotas antigas para o seletor de módulos */}
                  <Route path="/dashboard" element={<Navigate to="/modules" replace />} />
                  <Route path="/jappay" element={<Navigate to="/modules" replace />} />
                  <Route 
                    path="/jappay/dashboard" 
                    element={
                      <ModulePermissionGuard requiredPermission="canAccessDashboard" moduleName="jappay">
                        <DashboardPage />
                      </ModulePermissionGuard>
                    } 
                  />
                  <Route
                    path="/jappay/requests"
                    element={
                      <ModulePermissionGuard requireAccess moduleName="jappay">
                        <PaymentRequestsPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/jappay/compliance"
                    element={
                      <ModulePermissionGuard requiredPermission="canAccessCompliance" moduleName="jappay">
                        <ComplianceReviewPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/jappay/scheduling"
                    element={
                      <ModulePermissionGuard requiredPermission="canAccessScheduling" moduleName="jappay">
                        <SchedulingPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/jappay/card-expenses"
                    element={
                      <ModulePermissionGuard requiredPermission="canAccessCardExpenses" moduleName="jappay">
                        <CardExpensesPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/jappay/accounts-payable"
                    element={
                      <ModulePermissionGuard requiredPermission="canAccessAccountsPayable" moduleName="jappay">
                        <AccountsPayablePage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/jappay/accounts-paid"
                    element={
                      <ModulePermissionGuard requiredPermission="canAccessAccountsPaid" moduleName="jappay">
                        <AccountsPaidPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/jappay/subscriptions"
                    element={
                      <ModulePermissionGuard requiredPermission="canAccessSubscriptions" moduleName="jappay">
                        <SubscriptionsPage />
                      </ModulePermissionGuard>
                    }
                  />
                  
                  {/* JAPBudget (cost-centers) routes */}
                  <Route
                    path="/cost-centers"
                    element={
                      <ModulePermissionGuard requireAccess={true} moduleName="japfinance">
                        <BudgetDashboardPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/cost-centers/departments"
                    element={
                      <ModulePermissionGuard requireAccess={true} moduleName="japfinance">
                        <DepartmentsPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/cost-centers/departments/:id"
                    element={
                      <ModulePermissionGuard requireAccess={true} moduleName="japfinance">
                        <DepartmentDetailPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/cost-centers/lines"
                    element={
                      <ModulePermissionGuard requireAccess={true} moduleName="japfinance">
                        <BudgetLinesPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/cost-centers/top-suppliers"
                    element={
                      <ModulePermissionGuard requireAccess={true} moduleName="japfinance">
                        <BudgetTopSuppliersPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/cost-centers/top-items"
                    element={
                      <ModulePermissionGuard requireAccess={true} moduleName="japfinance">
                        <BudgetTopItemsPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/cost-centers/payments"
                    element={
                      <ModulePermissionGuard requireAccess={true} moduleName="japfinance">
                        <BudgetPaymentsPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/cost-centers/alerts"
                    element={
                      <ModulePermissionGuard requireAccess={true} moduleName="japfinance">
                        <BudgetAlertsPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/cost-centers/import"
                    element={
                      <ModulePermissionGuard requireAccess={true} moduleName="japfinance">
                        <BudgetImportPage />
                      </ModulePermissionGuard>
                    }
                  />
                  
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </FinanceLayout>
            }
          />
        </Routes>
      </ModulePermissionProvider>
    </ModulePermissionProvider>
  );
};

export default App;

