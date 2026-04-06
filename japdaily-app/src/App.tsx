import { useEffect, lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { JapDailyHeaderProvider } from './contexts/JapDailyHeaderContext';
import { JapDailyLayout } from './components/layout/JapDailyLayout';
import { useAuthGuard } from './hooks/useAuthGuard';
import { icons } from './config/icons';

const JapDailyLandingPage = lazy(() =>
  import('./modules/japdaily/pages/JapDailyLandingPage').then(m => ({ default: m.JapDailyLandingPage }))
);

function InlineLoading() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-neutral-100 px-6 font-sans" role="status" aria-label="Carregando">
      <div className="text-center">
        <img src={icons.logoJaphub} alt="" className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin" aria-hidden />
        <p className="text-sm font-medium text-zinc-600">Carregando...</p>
      </div>
    </div>
  );
}

function InlineError({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-neutral-100 px-6 font-sans">
      <div className="max-w-[400px] text-center bg-white rounded-2xl py-9 px-7 shadow-sm border border-zinc-200">
        <div className="text-[28px] mb-3">🔒</div>
        <h2 className="text-[17px] font-bold text-zinc-900 mb-2">Acesso ao JapDaily</h2>
        <p className="text-[13px] text-zinc-500 mb-5 leading-relaxed">{message}</p>
        <button
          onClick={() => { window.location.href = window.location.origin + '/apps'; }}
          className="px-6 py-2.5 rounded-xl bg-zinc-900 text-white font-semibold text-[13px] border-none cursor-pointer hover:bg-zinc-800 transition-colors"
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
