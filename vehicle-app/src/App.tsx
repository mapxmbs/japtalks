import { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { JapLogLayout } from './components/layout/JapLogLayout';
import { ModuleSelectorPage } from './pages/ModuleSelectorPage';
import { DocumentViewerPage } from './pages/DocumentViewerPage';
import { EnviarLocalizacaoPage } from './pages/EnviarLocalizacaoPage';
import { ComingSoonPage } from './pages/ComingSoonPage';
import { useAuthGuard } from './hooks/useAuthGuard';
import { LoadingView } from './components/ui/LoadingView';
import { AccessDenied } from './components/ui/AccessDenied';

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
const VehiclePermissionsAdminPage = lazy(() => import('./pages/VehiclePermissionsAdminPage').then((m) => ({ default: m.VehiclePermissionsAdminPage })));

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
      <Route path="/modules" element={<ModuleSelectorPage />} />
      <Route path="/japfleet/document/:fileId" element={<DocumentViewerPage />} />
      <Route
        path="*"
        element={
          <JapLogLayout user={user}>
            <Suspense fallback={<LoadingView message="Carregando..." />}>
              <Routes>
                <Route path="/" element={<Navigate to="/modules" replace />} />
                <Route path="/japfleet" element={<JapFleetResumoPage user={user} />} />
                <Route path="/japfleet/fleet" element={<JapFleetFrotaPage user={user} />} />
                <Route path="/japfleet/maintenance" element={<VehicleMaintenance user={user} />} />
                <Route path="/japfleet/preventive" element={<JapFleetPreventivePage />} />
                <Route path="/japfleet/fuel" element={<JapFleetFuelPage />} />
                <Route path="/japfleet/map" element={<JapFleetMapPage />} />
                <Route path="/japfleet/checklist" element={<JapFleetChecklistPage />} />
                <Route path="/japfleet/checklist/:id" element={<JapFleetChecklistDetailPage />} />
                <Route path="/japfleet/reports" element={<JapFleetReportsPage />} />
                <Route path="/japfleet/routes" element={<JapFleetRotasPage user={user} />} />
                <Route path="/japfleet/permissions" element={<VehiclePermissionsAdminPage />} />
                <Route path="/japdistribution" element={<ComingSoonPage />} />
                <Route path="/japdock" element={<ComingSoonPage />} />
                <Route path="/japload" element={<ComingSoonPage />} />
                <Route path="*" element={<Navigate to="/modules" replace />} />
              </Routes>
            </Suspense>
          </JapLogLayout>
        }
      />
    </Routes>
    </>
  );
};

export default App;
