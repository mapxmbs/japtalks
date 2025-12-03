import { Navigate, Route, Routes } from 'react-router-dom';
import { FinanceLayout } from './components/layout/FinanceLayout';
import { DashboardPage } from './pages/DashboardPage';
import { JAPPayDashboardPage } from './modules/jappay/pages/DashboardPage';
import { PaymentRequestsPage } from './modules/jappay/pages/PaymentRequestsPage';
import { PaymentRequestsTablePage } from './modules/jappay/pages/PaymentRequestsTablePage';
import { ComplianceReviewPage } from './modules/jappay/pages/ComplianceReviewPage';
import { SchedulingPage } from './modules/jappay/pages/SchedulingPage';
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
    <ModulePermissionProvider moduleName="jappay" userId={user.id}>
      <FinanceLayout user={user}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          
          {/* JAPPay Module Routes */}
          <Route
            path="/jappay"
            element={
              <ModulePermissionGuard requireAccess>
                <JAPPayDashboardPage />
              </ModulePermissionGuard>
            }
          />
          <Route
            path="/jappay/requests"
            element={
              <ModulePermissionGuard requireAccess>
                <PaymentRequestsPage />
              </ModulePermissionGuard>
            }
          />
          <Route
            path="/jappay/requests/table"
            element={
              <ModulePermissionGuard requireAccess>
                <PaymentRequestsTablePage />
              </ModulePermissionGuard>
            }
          />
          <Route
            path="/jappay/compliance"
            element={
              <ModulePermissionGuard requiredPermission="canApprove">
                <ComplianceReviewPage />
              </ModulePermissionGuard>
            }
          />
          <Route
            path="/jappay/scheduling"
            element={
              <ModulePermissionGuard requiredPermission="canExecutePayments">
                <SchedulingPage />
              </ModulePermissionGuard>
            }
          />
          
          {/* Cost Centers Module Routes */}
          <Route
            path="/cost-centers"
            element={
              <ModulePermissionGuard requiredPermission="canViewAllCostCenters">
                <DepartmentsPage />
              </ModulePermissionGuard>
            }
          />
          <Route
            path="/cost-centers/departments/:id"
            element={
              <ModulePermissionGuard requiredPermission="canViewAllCostCenters">
                <DepartmentDetailPage />
              </ModulePermissionGuard>
            }
          />
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </FinanceLayout>
    </ModulePermissionProvider>
  );
};

export default App;

