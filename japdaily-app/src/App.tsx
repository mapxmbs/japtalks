import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { JapDailyHeaderProvider } from './contexts/JapDailyHeaderContext';
import { JapDailyLayout } from './components/layout/JapDailyLayout';
import { useAuthGuard } from './hooks/useAuthGuard';
import { LoadingView } from './components/ui/LoadingView';
import { AccessDenied } from './components/ui/AccessDenied';
import { JapDailyLandingPage } from './modules/japdaily/pages/JapDailyLandingPage';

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

  if (error && !user) {
    return <AccessDenied message={error} />;
  }

  if (!isReady || !user) {
    return <LoadingView />;
  }

  return (
    <JapDailyHeaderProvider>
      <JapDailyLayout user={user}>
        <Routes>
          <Route path="/" element={<JapDailyLandingPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </JapDailyLayout>
    </JapDailyHeaderProvider>
  );
};

export default App;
