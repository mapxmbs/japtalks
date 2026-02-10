import { Routes, Route, Navigate } from 'react-router-dom';
import { JapLogLayout } from './components/layout/JapLogLayout';
import { ModuleSelectorPage } from './pages/ModuleSelectorPage';
import { JapFleetResumoPage } from './pages/JapFleetResumoPage';
import { VehicleMaintenance } from './pages/VehicleMaintenance';
import { JapFleetPreventivePage } from './pages/JapFleetPreventivePage';
import { JapFleetFuelPage } from './pages/JapFleetFuelPage';
import { JapFleetMapPage } from './pages/JapFleetMapPage';
import { ComingSoonPage } from './pages/ComingSoonPage';
import { useAuthGuard } from './hooks/useAuthGuard';
import { LoadingView } from './components/ui/LoadingView';
import { AccessDenied } from './components/ui/AccessDenied';

const App = () => {
  const { isReady, user, error } = useAuthGuard();

  if (error) {
    return <AccessDenied message={error} />;
  }

  if (!isReady || !user) {
    return <LoadingView message="Validando credenciais e permissões..." />;
  }

  return (
    <Routes>
      <Route path="/modules" element={<ModuleSelectorPage />} />
      <Route
        path="*"
        element={
          <JapLogLayout user={user}>
            <Routes>
              <Route path="/" element={<Navigate to="/modules" replace />} />
              <Route path="/japfleet" element={<JapFleetResumoPage user={user} />} />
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
  );
};

export default App;
