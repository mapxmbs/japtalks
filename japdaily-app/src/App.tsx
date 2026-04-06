import { useEffect, lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { JapDailyHeaderProvider } from './contexts/JapDailyHeaderContext';
import { JapDailyLayout } from './components/layout/JapDailyLayout';
import { useAuthGuard } from './hooks/useAuthGuard';

const JapDailyLandingPage = lazy(() =>
  import('./modules/japdaily/pages/JapDailyLandingPage').then(m => ({ default: m.JapDailyLandingPage }))
);

const baseStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '100vh',
  fontFamily: 'Inter, system-ui, sans-serif',
  background: '#F0EFEE',
  padding: '24px',
};

function InlineLoading() {
  return (
    <div style={baseStyle}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 32, height: 32, margin: '0 auto 16px', border: '3px solid #d4d4d8', borderTopColor: '#202121', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
        <p style={{ fontSize: 14, color: '#52525b', fontWeight: 500 }}>Carregando…</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    </div>
  );
}

function InlineError({ message }: { message: string }) {
  return (
    <div style={baseStyle}>
      <div style={{ maxWidth: 400, textAlign: 'center', background: '#fff', borderRadius: 16, padding: '36px 28px', boxShadow: '0 2px 12px rgba(0,0,0,.06)', border: '1px solid #e5e7eb' }}>
        <div style={{ fontSize: 28, marginBottom: 12 }}>🔒</div>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: '#202121', marginBottom: 8 }}>Acesso ao JapDaily</h2>
        <p style={{ fontSize: 13, color: '#71717a', marginBottom: 20, lineHeight: 1.5 }}>{message}</p>
        <button
          onClick={() => { window.location.href = window.location.origin + '/apps'; }}
          style={{ padding: '10px 24px', borderRadius: 10, background: '#202121', color: '#fff', fontWeight: 600, fontSize: 13, border: 'none', cursor: 'pointer' }}
        >
          Ir para o JAPHub
        </button>
      </div>
    </div>
  );
}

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
    return <InlineError message={error} />;
  }

  if (!isReady || !user) {
    return <InlineLoading />;
  }

  return (
    <JapDailyHeaderProvider>
      <JapDailyLayout user={user}>
        <Suspense fallback={<InlineLoading />}>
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
