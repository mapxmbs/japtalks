import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { getUser, JapHubLoadingView } from '@japhub/shared';
import { JapTalksLayout } from './components/layout/JapTalksLayout';
import { useAuthGuard } from './hooks/useAuthGuard';
import { icons } from './config/icons';

const JaptalksHomePage = lazy(() =>
  import('./pages/JaptalksHomePage').then((m) => ({ default: m.JaptalksHomePage })),
);
const JaptalksPlaceholderPage = lazy(() =>
  import('./pages/JaptalksPlaceholderPage').then((m) => ({ default: m.JaptalksPlaceholderPage })),
);
const JaptalksAdminPage = lazy(() =>
  import('./pages/JaptalksAdminPage').then((m) => ({ default: m.JaptalksAdminPage })),
);
const JaptalksConversasPage = lazy(() =>
  import('./pages/JaptalksConversasPage').then((m) => ({ default: m.JaptalksConversasPage })),
);

function InlineLoading() {
  return <JapHubLoadingView variant="fullscreen" message="Carregando..." logoSrc={icons.logoJaphub} />;
}

function InlineError({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-neutral-100 px-6 font-sans">
      <div className="max-w-[400px] text-center bg-white rounded-2xl py-9 px-7 shadow-sm border border-zinc-200">
        <div className="text-[28px] mb-3">🔒</div>
        <h2 className="text-[17px] font-bold text-zinc-900 mb-2">Acesso ao JapTalks</h2>
        <p className="text-[13px] text-zinc-500 mb-5 leading-relaxed">{message}</p>
        <button
          type="button"
          onClick={() => {
            window.location.href = `${window.location.origin}/apps`;
          }}
          className="px-6 py-2.5 rounded-xl bg-zinc-900 text-white font-semibold text-[13px] border-none cursor-pointer hover:bg-zinc-800 transition-colors"
        >
          Ir para o JAPHub
        </button>
      </div>
    </div>
  );
}

function AdminOrHome() {
  const user = getUser();
  if (user?.role === 'admin') {
    return (
      <Suspense fallback={<InlineLoading />}>
        <JaptalksAdminPage />
      </Suspense>
    );
  }
  return <Navigate to="/" replace />;
}

const App = () => {
  const { isReady, user, error } = useAuthGuard();

  if (error && !user) {
    return <InlineError message={error} />;
  }

  if (!isReady || !user) {
    return <InlineLoading />;
  }

  return (
    <JapTalksLayout user={user}>
      <Suspense fallback={<InlineLoading />}>
        <Routes>
          <Route path="/" element={<JaptalksHomePage />} />
          <Route path="/inicio/conversas" element={<JaptalksConversasPage />} />
          <Route
            path="/inicio/ligacoes"
            element={<JaptalksPlaceholderPage title="Ligações" description="Histórico de chamadas e reuniões (em breve)." />}
          />
          <Route
            path="/inicio/rascunhos-enviados"
            element={
              <JaptalksPlaceholderPage title="Rascunhos e enviados" description="Mensagens salvas e pasta de enviados (em breve)." />
            }
          />
          <Route
            path="/inicio/diretorio"
            element={<JaptalksPlaceholderPage title="Diretório" description="Pessoas e equipes da organização (em breve)." />}
          />
          <Route
            path="/inicio/conexoes-externas"
            element={<JaptalksPlaceholderPage title="Conexões externas" description="Contatos e integrações externas (em breve)." />}
          />
          <Route
            path="/inicio/favoritos"
            element={<JaptalksPlaceholderPage title="Favoritos" description="Conversas e canais fixados (em breve)." />}
          />
          <Route
            path="/inicio/apps"
            element={<JaptalksPlaceholderPage title="Apps" description="Aplicações integradas ao JapTalks (em breve)." />}
          />
          <Route
            path="/mds"
            element={
              <JaptalksPlaceholderPage title="MDs" description="Mensagens diretas e conversas privadas." />
            }
          />
          <Route
            path="/atividade"
            element={
              <JaptalksPlaceholderPage
                title="Atividade"
                description="Menções, respostas e notificações recentes."
              />
            }
          />
          <Route
            path="/arquivos"
            element={
              <JaptalksPlaceholderPage title="Arquivos" description="Arquivos compartilhados no espaço." />
            }
          />
          <Route
            path="/salvos"
            element={
              <JaptalksPlaceholderPage
                title="Salvos pra mais tarde"
                description="Itens marcados para revisar depois."
              />
            }
          />
          <Route path="/admin" element={<AdminOrHome />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </JapTalksLayout>
  );
};

export default App;
