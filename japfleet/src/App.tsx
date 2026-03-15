import React, { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { JapLogLayout } from './components/layout/JapLogLayout';
import { PermissionProvider, usePermissionContext } from './context/PermissionContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ModuleSelectorPage } from './pages/ModuleSelectorPage';
import { DocumentViewerPage } from './pages/DocumentViewerPage';
import { EnviarLocalizacaoPage } from './pages/EnviarLocalizacaoPage';
import { ComingSoonPage } from './pages/ComingSoonPage';
import { useAuthGuard } from './hooks/useAuthGuard';
import { LoadingView } from './components/ui/LoadingView';
import { AccessDenied } from './components/ui/AccessDenied';
import { ROUTE_PERMISSION_MAP, BASE_JAPFLEET_ROUTES } from './hooks/useModuleSidebar';

const JapFleetResumoPage = lazy(() => import('./pages/JapFleetResumoPage').then((m) => ({ default: m.JapFleetResumoPage })));
const JapFleetFrotaPage = lazy(() => import('./pages/JapFleetFrotaPage').then((m) => ({ default: m.JapFleetFrotaPage })));
const VehicleMaintenance = lazy(() => import('./pages/VehicleMaintenance').then((m) => ({ default: m.VehicleMaintenance })));
const JapFleetPreventivePage = lazy(() => import('./pages/JapFleetPreventivePage').then((m) => ({ default: m.JapFleetPreventivePage })));
const JapFleetFuelPage = lazy(() => import('./pages/JapFleetFuelPage').then((m) => ({ default: m.JapFleetFuelPage })));
const JapFleetMapPage = lazy(() => import('./pages/JapFleetMapPage').then((m) => ({ default: m.JapFleetMapPage })));
const JapFleetChecklistPage = lazy(() => import('./pages/JapFleetChecklistPage').then((m) => ({ default: m.JapFleetChecklistPage })));
const JapFleetChecklistDetailPage = lazy(() => import('./pages/JapFleetChecklistDetailPage').then((m) => ({ default: m.JapFleetChecklistDetailPage })));
const JapFleetReportsPage = lazy(() => import('./pages/JapFleetReportsPage').then((m) => ({ default: m.JapFleetReportsPage })));
const JapFleetRotasPage = lazy(() => import('./pages/JapFleetRotasPage').then((m) => ({ default: m.JapFleetRotasPage })));
const JapFleetPneusPage = lazy(() => import('./pages/JapFleetPneusPage').then((m) => ({ default: m.JapFleetPneusPage })));
const JapFleetFuelAuditPage = lazy(() => import('./pages/JapFleetFuelAuditPage').then((m) => ({ default: m.JapFleetFuelAuditPage })));
const JapFleetRotasPublicPage = lazy(() => import('./pages/JapFleetRotasPublicPage').then((m) => ({ default: m.JapFleetRotasPublicPage })));
const VehiclePermissionsAdminPage = lazy(() => import('./pages/VehiclePermissionsAdminPage').then((m) => ({ default: m.VehiclePermissionsAdminPage })));

/** Redireciona para a primeira rota acessível ou mostra o Resumo */
const JapFleetEntryRedirect: React.FC<{ user: any }> = ({ user }) => {
  const { permissions, loading } = usePermissionContext();
  if (loading) return null;

  // Se tem acesso ao dashboard, renderiza o Resumo
  if (permissions?.canViewDashboard) {
    const ResumoPage = lazy(() => import('./pages/JapFleetResumoPage').then((m) => ({ default: m.JapFleetResumoPage })));
    return (
      <Suspense fallback={<LoadingView message="Carregando..." />}>
        <ResumoPage user={user} />
      </Suspense>
    );
  }

  // Procura a primeira rota acessível (pula /japfleet que é o próprio Resumo)
  if (permissions) {
    for (const route of BASE_JAPFLEET_ROUTES) {
      if (route.to === '/japfleet') continue;
      const flagKey = ROUTE_PERMISSION_MAP[route.to];
      if (flagKey && permissions[flagKey]) {
        return <Navigate to={route.to} replace />;
      }
    }
  }

  return <AccessDenied message="Você não tem permissão para acessar nenhuma seção." />;
};

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const App = () => {
  const location = useLocation();
  const { isReady, user, error } = useAuthGuard();

  const isPublicLocationPage = location.pathname === '/enviar-localizacao';
  const isPublicRoutePage = location.pathname.startsWith('/rotas/publica/');

  if (isPublicLocationPage) {
    return (
      <>
        <ScrollToTop />
        <Routes>
          <Route path="/enviar-localizacao" element={<EnviarLocalizacaoPage />} />
        </Routes>
      </>
    );
  }

  if (isPublicRoutePage) {
    return (
      <>
        <ScrollToTop />
        <Suspense fallback={<LoadingView message="Carregando rota..." />}>
          <Routes>
            <Route path="/rotas/publica/:token" element={<JapFleetRotasPublicPage />} />
          </Routes>
        </Suspense>
      </>
    );
  }

  if (error) {
    return <AccessDenied message={error} />;
  }

  if (!isReady || !user) {
    return <LoadingView message="Validando credenciais e permissões..." />;
  }

  return (
    <>
      <ScrollToTop />
      <Routes>
      <Route path="/japfleet/document/:fileId" element={<DocumentViewerPage />} />
      <Route
        path="*"
        element={
          <JapLogLayout user={user}>
            <PermissionProvider userId={user?.id} userRole={(user as { role?: string })?.role}>
              <Suspense fallback={<LoadingView message="Carregando..." />}>
                <Routes>
                  <Route path="/" element={<Navigate to="/japfleet" replace />} />
                  <Route path="/modules" element={<ModuleSelectorPage />} />
                  <Route path="/japfleet" element={<JapFleetEntryRedirect user={user} />} />
                  <Route path="/japfleet/fleet" element={<ProtectedRoute permission="vehicle.fleet.view" fallbackTo="deny"><JapFleetFrotaPage user={user} /></ProtectedRoute>} />
                  <Route path="/japfleet/maintenance" element={<ProtectedRoute permission="vehicle.maintenance.view" fallbackTo="deny"><VehicleMaintenance user={user} /></ProtectedRoute>} />
                  <Route path="/japfleet/preventive" element={<ProtectedRoute permission="vehicle.alerts.view" fallbackTo="deny"><JapFleetPreventivePage /></ProtectedRoute>} />
                  <Route path="/japfleet/fuel" element={<ProtectedRoute permission="vehicle.fuel.view" fallbackTo="deny"><JapFleetFuelPage /></ProtectedRoute>} />
                  <Route path="/japfleet/map" element={<ProtectedRoute permission="vehicle.map.view" fallbackTo="deny"><JapFleetMapPage /></ProtectedRoute>} />
                  <Route path="/japfleet/checklist" element={<ProtectedRoute permission="vehicle.checklist.view" fallbackTo="deny"><JapFleetChecklistPage /></ProtectedRoute>} />
                  <Route path="/japfleet/checklist/:id" element={<ProtectedRoute permission="vehicle.checklist.view" fallbackTo="deny"><JapFleetChecklistDetailPage /></ProtectedRoute>} />
                  <Route path="/japfleet/reports" element={<ProtectedRoute permission="vehicle.reports.view" fallbackTo="deny"><JapFleetReportsPage /></ProtectedRoute>} />
                  <Route path="/japfleet/routes" element={<ProtectedRoute permission="vehicle.routes.view" fallbackTo="deny"><JapFleetRotasPage user={user} /></ProtectedRoute>} />
                  <Route path="/japfleet/tyres" element={<ProtectedRoute permission="vehicle.tyres.view" fallbackTo="deny"><JapFleetPneusPage user={user} /></ProtectedRoute>} />
                  <Route path="/japfleet/fuel-audit" element={<ProtectedRoute permission="vehicle.audit.view" fallbackTo="deny"><JapFleetFuelAuditPage /></ProtectedRoute>} />
                  <Route path="/japfleet/permissions" element={<ProtectedRoute permission="vehicle.settings.manage" fallbackTo="deny"><VehiclePermissionsAdminPage /></ProtectedRoute>} />
                  <Route path="/japdistribution" element={<ComingSoonPage />} />
                  <Route path="/japdock" element={<ComingSoonPage />} />
                  <Route path="/japload" element={<ComingSoonPage />} />
                  <Route path="*" element={<Navigate to="/modules" replace />} />
                </Routes>
              </Suspense>
            </PermissionProvider>
          </JapLogLayout>
        }
      />
    </Routes>
    </>
  );
};

export default App;
