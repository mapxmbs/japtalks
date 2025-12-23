import { Navigate, Route, Routes } from 'react-router-dom';
import { FinanceLayout } from './components/layout/FinanceLayout';
import { DashboardPage } from './pages/DashboardPage';
import { PaymentRequestsPage } from './modules/jappay/pages/PaymentRequestsPage';
import { PaymentRequestsTablePage } from './modules/jappay/pages/PaymentRequestsTablePage';
import { ComplianceReviewPage } from './modules/jappay/pages/ComplianceReviewPage';
import { SchedulingPage } from './modules/jappay/pages/SchedulingPage';
import { CardExpensesPage } from './modules/jappay/pages/CardExpensesPage';
import { DepartmentsPage } from './modules/cost-centers/pages/DepartmentsPage';
import { DepartmentDetailPage } from './modules/cost-centers/pages/DepartmentDetailPage';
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
                        <DashboardPage />
                      </ModulePermissionGuard>
                    } 
                  />
                  
                  {/* JAPPay Module Routes */}
                  {/* Redirecionar /jappay para o dashboard principal */}
                  <Route path="/jappay" element={<Navigate to="/" replace />} />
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
                      <ModulePermissionGuard requiredPermission="canApprove" moduleName="jappay">
                        <ComplianceReviewPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/jappay/scheduling"
                    element={
                      <ModulePermissionGuard requiredPermission="canExecutePayments" moduleName="jappay">
                        <SchedulingPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/jappay/card-expenses"
                    element={
                      <ModulePermissionGuard requireAccess moduleName="jappay">
                        <CardExpensesPage />
                      </ModulePermissionGuard>
                    }
                  />
                  
                  {/* Cost Centers Module Routes */}
                  <Route
                    path="/cost-centers"
                    element={
                      <ModulePermissionGuard requiredPermission="canViewAllCostCenters" moduleName="japfinance">
                        <DepartmentsPage />
                      </ModulePermissionGuard>
                    }
                  />
                  <Route
                    path="/cost-centers/departments/:id"
                    element={
                      <ModulePermissionGuard requiredPermission="canViewAllCostCenters" moduleName="japfinance">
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

