import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { LayoutWithHeader } from './components/layout/LayoutWithHeader';
import { LoadingView } from './components/ui/LoadingView';
import { AccessDenied } from './components/ui/AccessDenied';
import { useAuthGuard } from './hooks/useAuthGuard';
import { useUnreadNotificationsCount } from './hooks/useUnreadNotificationsCount';
import { ProjectsProvider } from './context/ProjectsContext';
import { ConfigProvider } from './context/ConfigContext';

const Inicio = lazy(() => import('./pages/Inicio'));
const ProjetosPage = lazy(() => import('./pages/ProjetosPage'));
const TarefasPage = lazy(() => import('./pages/TarefasPage').then(m => ({ default: m.TarefasPage })));
const TimePage = lazy(() => import('./pages/TimePage').then(m => ({ default: m.TimePage })));
const RelatoriosPage = lazy(() => import('./pages/RelatoriosPage').then(m => ({ default: m.RelatoriosPage })));
const TreinamentosLayout = lazy(() => import('./pages/TreinamentosLayout').then(m => ({ default: m.TreinamentosLayout })));
const TreinamentosBlocosPage = lazy(() => import('./pages/TreinamentosBlocosPage').then(m => ({ default: m.TreinamentosBlocosPage })));
const BaseConhecimentoPage = lazy(() => import('./pages/BaseConhecimentoPage').then(m => ({ default: m.BaseConhecimentoPage })));
const ConfiguracoesPage = lazy(() => import('./pages/ConfiguracoesPage').then(m => ({ default: m.ConfiguracoesPage })));
const LogsPage = lazy(() => import('./pages/LogsPage').then(m => ({ default: m.LogsPage })));
const ProjetoDetalhe = lazy(() => import('./pages/projeto/ProjetoDetalhe'));
const CreateProjectPage = lazy(() => import('./pages/CreateProjectPage').then(m => ({ default: m.CreateProjectPage })));

function App() {
  const { isReady, user, error } = useAuthGuard();
  const unreadNotificationsCount = useUnreadNotificationsCount(!!user);

  if (error && !user) {
    return <AccessDenied message={error} />;
  }

  if (!isReady || !user) {
    return <LoadingView />;
  }

  // #region agent log
  console.log('[JAPSTATION_DEBUG] USER_AUTH', { userId: user?.id, name: user?.name, email: user?.email, role: user?.role });
  // #endregion

  return (
    <ProjectsProvider>
      <ConfigProvider>
      <AppShell user={user} unreadNotificationsCount={unreadNotificationsCount}>
        <Suspense fallback={<LoadingView />}>
          <Routes>
            <Route path="/" element={<Navigate to="/inicio" replace />} />
            <Route element={<LayoutWithHeader />}>
              <Route path="/inicio" element={<Inicio />} />
              <Route path="/projetos" element={<ProjetosPage />} />
              <Route path="/projetos/novo" element={<CreateProjectPage />} />
              <Route path="/projetos/:id/*" element={<ProjetoDetalhe />} />
              <Route path="/tarefas" element={<TarefasPage />} />
              <Route path="/time" element={<TimePage />} />
              <Route path="/treinamentos" element={<TreinamentosLayout />}>
                <Route index element={<TreinamentosBlocosPage />} />
                <Route path="conhecimento" element={<BaseConhecimentoPage />} />
              </Route>
              <Route path="/base-conhecimento" element={<Navigate to="/treinamentos/conhecimento" replace />} />
              <Route path="/relatorios" element={<RelatoriosPage />} />
              <Route path="/configuracoes/*" element={<ConfiguracoesPage />} />
              <Route path="/inicio/logs" element={<LogsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/inicio" replace />} />
          </Routes>
        </Suspense>
      </AppShell>
      </ConfigProvider>
    </ProjectsProvider>
  );
}

export default App;
