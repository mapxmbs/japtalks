import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { LayoutWithHeader } from './components/layout/LayoutWithHeader';
import { LoadingView } from './components/ui/LoadingView';
import { AccessDenied } from './components/ui/AccessDenied';
import { useAuthGuard } from './hooks/useAuthGuard';
import { useUnreadNotificationsCount } from './hooks/useUnreadNotificationsCount';
import { ProjectsProvider } from './context/ProjectsContext';
import { ConfigProvider } from './context/ConfigContext';
import Inicio from './pages/Inicio';
import ProjetosPage from './pages/ProjetosPage';
import { TarefasPage } from './pages/TarefasPage';
import { TimePage } from './pages/TimePage';
import { RelatoriosPage } from './pages/RelatoriosPage';
import { TemplatesPage } from './pages/TemplatesPage';
import { NotificacoesPage } from './pages/NotificacoesPage';
import { ConfiguracoesPage } from './pages/ConfiguracoesPage';
import { LogsPage } from './pages/LogsPage';
import ProjetoDetalhe from './pages/projeto/ProjetoDetalhe';
import { CreateProjectPage } from './pages/CreateProjectPage';

function App() {
  const { isReady, user, error } = useAuthGuard();
  const unreadNotificationsCount = useUnreadNotificationsCount(!!user);

  if (error && !user) {
    return <AccessDenied message={error} />;
  }

  if (!isReady || !user) {
    return <LoadingView message="Validando credenciais e permissões..." />;
  }

  return (
    <ProjectsProvider>
      <ConfigProvider>
      <AppShell user={user} unreadNotificationsCount={unreadNotificationsCount}>
        <Routes>
          <Route path="/" element={<Navigate to="/inicio" replace />} />
          <Route element={<LayoutWithHeader />}>
            <Route path="/inicio" element={<Inicio />} />
            <Route path="/projetos" element={<ProjetosPage />} />
            <Route path="/projetos/novo" element={<CreateProjectPage />} />
            <Route path="/projetos/:id/*" element={<ProjetoDetalhe />} />
            <Route path="/tarefas" element={<TarefasPage />} />
            <Route path="/time" element={<TimePage />} />
            <Route path="/relatorios" element={<RelatoriosPage />} />
            <Route path="/templates" element={<TemplatesPage />} />
            <Route path="/notificacoes" element={<NotificacoesPage />} />
            <Route path="/configuracoes/*" element={<ConfiguracoesPage />} />
            <Route path="/inicio/logs" element={<LogsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/inicio" replace />} />
        </Routes>
      </AppShell>
      </ConfigProvider>
    </ProjectsProvider>
  );
}

export default App;
