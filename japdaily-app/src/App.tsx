import { useEffect, lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { JapDailyHeaderProvider } from './contexts/JapDailyHeaderContext';
import { JapDailyLayout } from './components/layout/JapDailyLayout';
import { useAuthGuard } from './hooks/useAuthGuard';
import { LoadingView } from './components/ui/LoadingView';
import { AccessDenied } from './components/ui/AccessDenied';

const JapDailyLandingPage = lazy(() =>
  import('./modules/japdaily/pages/JapDailyLandingPage').then(m => ({ default: m.JapDailyLandingPage }))
);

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
        <Suspense fallback={<LoadingView />}>
          <Routes>
            <Route path="/" element={<JapDailyLandingPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </JapDailyLayout>
    </JapDailyHeaderProvider>
  );
};

export default App;
