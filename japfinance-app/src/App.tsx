import { Navigate, Route, Routes } from 'react-router-dom';
import { FinanceLayout } from './components/layout/FinanceLayout';
import { DashboardPage } from './pages/DashboardPage';
import { ModuleSelectorPage } from './pages/ModuleSelectorPage';
import { PaymentRequestsPage } from './modules/jappay/pages/PaymentRequestsPage';
import { PaymentRequestsTablePage } from './modules/jappay/pages/PaymentRequestsTablePage';
import { ComplianceReviewPage } from './modules/jappay/pages/ComplianceReviewPage';
import { SchedulingPage } from './modules/jappay/pages/SchedulingPage';
import { CardExpensesPage } from './modules/jappay/pages/CardExpensesPage';
import { AccountsPayablePage } from './modules/jappay/pages/AccountsPayablePage';
import { AccountsPaidPage } from './modules/jappay/pages/AccountsPaidPage';
import { SubscriptionsPage } from './modules/jappay/pages/SubscriptionsPage';
import { DepartmentsPage } from './modules/cost-centers/pages/DepartmentsPage';
import { DepartmentDetailPage } from './modules/cost-centers/pages/DepartmentDetailPage';
import { JapReceiveAdminPage } from './modules/japreceive/pages/JapReceiveAdminPage';
import { JapReceiveUserPage } from './modules/japreceive/pages/JapReceiveUserPage';
import { JapReceiveLandingPage } from './modules/japreceive/pages/JapReceiveLandingPage';
import { JapReceiveUserEntry } from './modules/japreceive/pages/JapReceiveUserEntry';
import { JapReceiveAdminGuard, JapReceiveUserGuard, JapReceiveViewAsGuard } from './modules/japreceive/pages/JapReceiveRedirect';
import { useAuthGuard } from './hooks/useAuthGuard';
import { LoadingView } from './components/ui/LoadingView';
import { AccessDenied } from './components/ui/AccessDenied';
import { ModulePermissionProvider } from './contexts/ModulePermissionContext';
import { ModulePermissionGuard } from './components/auth/ModulePermissionGuard';

const App = () => {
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
          
          {/* Rota de seleção de módulos - sem sidebar */}
          <Route
            path="/modules"
            element={<ModuleSelectorPage />}
          />

          {/* JAPReceive - landing com sidebar única (9 itens) e Cobrança com 2 cards */}
          <Route
            path="/japreceive"
            element={
              <ModulePermissionGuard requireAccess moduleName="japfinance">
                <JapReceiveLandingPage />
              </ModulePermissionGuard>
            }
          />
          <Route
            path="/japreceive/admin"
            element={
              <ModulePermissionGuard requireAccess moduleName="japfinance">
                <JapReceiveAdminGuard>
                  <JapReceiveAdminPage />
                </JapReceiveAdminGuard>
              </ModulePermissionGuard>
            }
          />
          <Route
            path="/japreceive/user"
            element={
              <ModulePermissionGuard requireAccess moduleName="japfinance">
                <JapReceiveUserGuard>
                  <JapReceiveUserEntry />
                </JapReceiveUserGuard>
              </ModulePermissionGuard>
            }
          />
          <Route
            path="/japreceive/user/me"
            element={
              <ModulePermissionGuard requireAccess moduleName="japfinance">
                <JapReceiveUserGuard>
                  <JapReceiveUserPage />
                </JapReceiveUserGuard>
              </ModulePermissionGuard>
            }
          />
          <Route
            path="/japreceive/user/:userId"
            element={
              <ModulePermissionGuard requireAccess moduleName="japfinance">
                <JapReceiveViewAsGuard>
                  <JapReceiveUserPage />
                </JapReceiveViewAsGuard>
              </ModulePermissionGuard>
            }
          />
          
          {/* Demais rotas com FinanceLayout */}
          <Route
            path="*"
            element={
              <FinanceLayout user={user}>
                <Routes>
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
                  
                  {/* Cost Centers Module Routes */}
                  <Route
                    path="/cost-centers"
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

