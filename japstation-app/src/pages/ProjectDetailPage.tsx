import React from 'react';
import { useParams, Routes, Route, Navigate } from 'react-router-dom';
import { useProjects } from '@/context/ProjectsContext';
import { ProjectHeader } from '@/components/project/ProjectHeader';
import { OverviewTab } from '@/pages/project/OverviewTab';
import { PlanTab } from '@/pages/project/PlanTab';
import { TarefasTab } from '@/pages/project/TarefasTab';
import { TimeTab } from '@/pages/project/TimeTab';
import { MensagensTab } from '@/pages/project/MensagensTab';
import { NotasTab } from '@/pages/project/NotasTab';
import { ArquivosTab } from '@/pages/project/ArquivosTab';
import { ActivityLogTab } from '@/pages/project/ActivityLogTab';
import { CustomFieldsTab } from '@/pages/project/CustomFieldsTab';

export const ProjectDetailPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const { getProject } = useProjects();
  const project = projectId ? getProject(projectId) : undefined;

  if (!projectId || !project) {
    return <Navigate to="/projetos" replace />;
  }

  const base = `/projetos/${projectId}`;

  return (
    <div className="space-y-6">
      <ProjectHeader project={project} />
      <Routes>
        <Route index element={<OverviewTab project={project} />} />
        <Route path="plano" element={<PlanTab projectId={projectId} />} />
        <Route path="tarefas" element={<TarefasTab projectId={projectId} />} />
        <Route path="time" element={<TimeTab project={project} />} />
        <Route path="mensagens" element={<MensagensTab />} />
        <Route path="notas" element={<NotasTab />} />
        <Route path="arquivos" element={<ArquivosTab />} />
        <Route path="atividade" element={<ActivityLogTab />} />
        <Route path="campos-customizados" element={<CustomFieldsTab />} />
        <Route path="*" element={<Navigate to={base} replace />} />
      </Routes>
    </div>
  );
};
