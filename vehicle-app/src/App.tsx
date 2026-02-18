import { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { JapLogLayout } from './components/layout/JapLogLayout';
import { ModuleSelectorPage } from './pages/ModuleSelectorPage';
import { JapFleetResumoPage } from './pages/JapFleetResumoPage';
import { VehicleMaintenance } from './pages/VehicleMaintenance';
import { JapFleetPreventivePage } from './pages/JapFleetPreventivePage';
import { JapFleetFuelPage } from './pages/JapFleetFuelPage';
import { JapFleetFrotaPage } from './pages/JapFleetFrotaPage';
import { JapFleetMapPage } from './pages/JapFleetMapPage';
import { EnviarLocalizacaoPage } from './pages/EnviarLocalizacaoPage';
import { ComingSoonPage } from './pages/ComingSoonPage';
import { useAuthGuard } from './hooks/useAuthGuard';
import { LoadingView } from './components/ui/LoadingView';
import { AccessDenied } from './components/ui/AccessDenied';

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
      <Route
        path="*"
        element={
          <JapLogLayout user={user}>
            <Routes>
              <Route path="/" element={<Navigate to="/modules" replace />} />
              <Route path="/japfleet" element={<JapFleetResumoPage user={user} />} />
              <Route path="/japfleet/fleet" element={<JapFleetFrotaPage user={user} />} />
              <Route path="/japfleet/maintenance" element={<VehicleMaintenance user={user} />} />
              <Route path="/japfleet/preventive" element={<JapFleetPreventivePage />} />
              <Route path="/japfleet/fuel" element={<JapFleetFuelPage />} />
              <Route path="/japfleet/map" element={<JapFleetMapPage />} />
              <Route path="/japdistribution" element={<ComingSoonPage />} />
              <Route path="/japdock" element={<ComingSoonPage />} />
              <Route path="/japload" element={<ComingSoonPage />} />
              <Route path="*" element={<Navigate to="/modules" replace />} />
            </Routes>
          </JapLogLayout>
        }
      />
    </Routes>
    </>
  );
};

export default App;
