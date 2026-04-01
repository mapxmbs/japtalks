import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { FinanceLayout } from './components/layout/FinanceLayout';
import { useAuthGuard } from './hooks/useAuthGuard';
import { LoadingView } from './components/ui/LoadingView';
import { AccessDenied } from './components/ui/AccessDenied';
import { ModulePermissionProvider } from './contexts/ModulePermissionContext';
import { ModulePermissionGuard } from './components/auth/ModulePermissionGuard';

const HomeDashboardPage = lazy(() => import('./pages/HomeDashboardPage').then(m => ({ default: m.HomeDashboardPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then(m => ({ default: m.DashboardPage })));
const PaymentRequestsPage = lazy(() => import('./modules/jappay/pages/PaymentRequestsPage').then(m => ({ default: m.PaymentRequestsPage })));
const PaymentRequestsTablePage = lazy(() => import('./modules/jappay/pages/PaymentRequestsTablePage').then(m => ({ default: m.PaymentRequestsTablePage })));
const ComplianceReviewPage = lazy(() => import('./modules/jappay/pages/ComplianceReviewPage').then(m => ({ default: m.ComplianceReviewPage })));
const SchedulingPage = lazy(() => import('./modules/jappay/pages/SchedulingPage').then(m => ({ default: m.SchedulingPage })));
const CardExpensesPage = lazy(() => import('./modules/jappay/pages/CardExpensesPage').then(m => ({ default: m.CardExpensesPage })));
const AccountsPayablePage = lazy(() => import('./modules/jappay/pages/AccountsPayablePage').then(m => ({ default: m.AccountsPayablePage })));
const AccountsPaidPage = lazy(() => import('./modules/jappay/pages/AccountsPaidPage').then(m => ({ default: m.AccountsPaidPage })));
const SubscriptionsPage = lazy(() => import('./modules/jappay/pages/SubscriptionsPage').then(m => ({ default: m.SubscriptionsPage })));
const BudgetDashboardPage = lazy(() => import('./modules/cost-centers/pages/BudgetDashboardPage').then(m => ({ default: m.BudgetDashboardPage })));
const DepartmentsPage = lazy(() => import('./modules/cost-centers/pages/DepartmentsPage').then(m => ({ default: m.DepartmentsPage })));
const DepartmentDetailPage = lazy(() => import('./modules/cost-centers/pages/DepartmentDetailPage').then(m => ({ default: m.DepartmentDetailPage })));
const BudgetLinesPage = lazy(() => import('./modules/cost-centers/pages/BudgetLinesPage').then(m => ({ default: m.BudgetLinesPage })));
const BudgetTopSuppliersPage = lazy(() => import('./modules/cost-centers/pages/BudgetTopSuppliersPage').then(m => ({ default: m.BudgetTopSuppliersPage })));
const BudgetTopItemsPage = lazy(() => import('./modules/cost-centers/pages/BudgetTopItemsPage').then(m => ({ default: m.BudgetTopItemsPage })));
const BudgetPaymentsPage = lazy(() => import('./modules/cost-centers/pages/BudgetPaymentsPage').then(m => ({ default: m.BudgetPaymentsPage })));
const BudgetAlertsPage = lazy(() => import('./modules/cost-centers/pages/BudgetAlertsPage').then(m => ({ default: m.BudgetAlertsPage })));
const BudgetImportPage = lazy(() => import('./modules/cost-centers/pages/BudgetImportPage').then(m => ({ default: m.BudgetImportPage })));
const JapReceiveLandingPage = lazy(() => import('./modules/japreceive/pages/JapReceiveLandingPage').then(m => ({ default: m.JapReceiveLandingPage })));
const JapReceiveUserPage = lazy(() => import('./modules/japreceive/pages/JapReceiveUserPage').then(m => ({ default: m.JapReceiveUserPage })));
const JapReceiveViewAsGuard = lazy(() => import('./modules/japreceive/pages/JapReceiveRedirect').then(m => ({ default: m.JapReceiveViewAsGuard })));
const JapDailyLandingPage = lazy(() => import('./modules/japdaily/pages/JapDailyLandingPage').then(m => ({ default: m.JapDailyLandingPage })));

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
    return <LoadingView />;
  }

  return (
    <ModulePermissionProvider moduleName="japfinance" userId={user.id}>
      <ModulePermissionProvider moduleName="jappay" userId={user.id}>
        <Suspense fallback={<LoadingView />}>
          <Routes>
            <Route
              path="*"
              element={
                <FinanceLayout user={user}>
                  <Suspense fallback={<LoadingView />}>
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
                        path="/jappay/requests/table"
                        element={
                          <ModulePermissionGuard requireAccess moduleName="jappay">
                            <PaymentRequestsTablePage />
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
                      
                      <Route
                        path="/japreceive/user/:userId"
                        element={
                          <ModulePermissionGuard requireAccess moduleName="japreceive">
                            <JapReceiveViewAsGuard>
                              <JapReceiveUserPage />
                            </JapReceiveViewAsGuard>
                          </ModulePermissionGuard>
                        }
                      />
                      <Route
                        path="/japreceive"
                        element={
                          <ModulePermissionGuard requireAccess moduleName="japreceive">
                            <JapReceiveLandingPage />
                          </ModulePermissionGuard>
                        }
                      />
                      <Route path="/japreceive/admin" element={<Navigate to="/japreceive" replace />} />
                      <Route path="/japreceive/user" element={<Navigate to="/japreceive" replace />} />
                      <Route path="/japreceive/user/me" element={<Navigate to="/japreceive" replace />} />

                      <Route
                        path="/japdaily"
                        element={
                          <ModulePermissionGuard requireAccess moduleName="japdaily">
                            <JapDailyLandingPage />
                          </ModulePermissionGuard>
                        }
                      />

                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </Suspense>
                </FinanceLayout>
              }
            />
          </Routes>
        </Suspense>
      </ModulePermissionProvider>
    </ModulePermissionProvider>
  );
};

export default App;
