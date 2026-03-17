import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import {
  Pencil,
  MessageSquare,
  FileText,
  FolderOpen,
  ChevronDown,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { projetosService } from '@/services/projetos.service';
import type { JapProject, JapProjectStatus, JapProjectSaude } from '@/types/japstation';
import { getMockProjectById, isMockProjectId } from '@/data/mockProjetos';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Modal } from '@/components/ui/Modal';
import { VisaoGeralTab } from '@/pages/projeto/tabs/VisaoGeralTab';
import { PlanoTab } from '@/pages/projeto/tabs/PlanoTab';
import { TimeTab } from '@/pages/projeto/tabs/TimeTab';
import { LogTab } from '@/pages/projeto/tabs/LogTab';
import { CamposCustomizadosTab } from '@/pages/projeto/tabs/CamposCustomizadosTab';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

const STATUS_OPTIONS: JapProjectStatus[] = [
  'RASCUNHO', 'NAO_INICIADO', 'EM_PLANEJAMENTO', 'EM_ANDAMENTO',
  'EM_REVISAO', 'PAUSADO', 'CONCLUIDO', 'CANCELADO',
];

const STATUS_LABELS: Record<JapProjectStatus, string> = {
  RASCUNHO: 'Rascunho',
  NAO_INICIADO: 'Não iniciado',
  EM_PLANEJAMENTO: 'Em planejamento',
  EM_ANDAMENTO: 'Em andamento',
  EM_REVISAO: 'Em revisão',
  PAUSADO: 'Pausado',
  CONCLUIDO: 'Concluído',
  CANCELADO: 'Cancelado',
};

const SAUDE_OPTIONS: { value: JapProjectSaude; label: string; color: string }[] = [
  { value: 'NO_TRILHO', label: 'No trilho', color: 'bg-emerald-500' },
  { value: 'ATENCAO', label: 'Atenção', color: 'bg-amber-500' },
  { value: 'EM_RISCO', label: 'Em risco', color: 'bg-red-500' },
];

const TABS = [
  { path: '', label: 'Visão Geral' },
  { path: 'plano', label: 'Plano' },
  { path: 'tarefas', label: 'Tarefas' },
  { path: 'time', label: 'Time' },
  { path: 'mensagens', label: 'Mensagens' },
  { path: 'notas', label: 'Notas' },
  { path: 'arquivos', label: 'Arquivos' },
  { path: 'campos-customizados', label: 'Campos customizados' },
  { path: 'log', label: 'Log' },
];

export default function ProjetoDetalhe() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<JapProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [canEdit, setCanEdit] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);

  const fetchProject = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    // Protótipo: não chama API para projetos fictícios; usa apenas dados locais
    if (isMockProjectId(id)) {
      const mock = getMockProjectById(id);
      setProject(mock ?? null);
      setLoading(false);
      return;
    }
    projetosService
      .buscarPorId(id)
      .then((res) => {
        const data = (res.data as { data?: JapProject })?.data;
        setProject(data ?? null);
      })
      .catch(() => {
        const mock = getMockProjectById(id) ?? getMockProjectById('mock-p1');
        setProject(mock);
        setError(null);
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  const handleStatusChange = (newStatus: JapProjectStatus) => {
    if (!id || !project) return;
    if (isMockProjectId(id)) {
      setProject({ ...project, status: newStatus });
      return;
    }
    projetosService.atualizar(id, { status: newStatus }).then((res) => {
      const data = (res.data as { data?: JapProject })?.data;
      if (data) setProject({ ...project, ...data });
    }).catch(() => {});
  };

  const handleSaudeChange = (saude: JapProjectSaude) => {
    if (!id || !project) return;
    if (isMockProjectId(id)) {
      setProject({ ...project, saude });
      return;
    }
    projetosService.atualizar(id, { saude }).then((res) => {
      const data = (res.data as { data?: JapProject })?.data;
      if (data) setProject({ ...project, saude: data.saude });
    }).catch(() => {});
  };

  const handleSaveEdit = (data: Partial<JapProject>) => {
    if (!project) return;
    if (isMockProjectId(project.id)) {
      setProject({ ...project, ...data });
      toast.success('Projeto atualizado (protótipo).');
      setShowEditModal(false);
      return;
    }
    projetosService.atualizar(project.id, data as Parameters<typeof projetosService.atualizar>[1]).then((res) => {
      const updated = (res.data as { data?: JapProject })?.data;
      if (updated) setProject({ ...project, ...updated });
      toast.success('Projeto atualizado.');
      setShowEditModal(false);
    }).catch(() => toast.error('Erro ao atualizar projeto.'));
  };

  if (!id) return <Navigate to="/projetos" replace />;
  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (error || !project) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-red-800">{error ?? 'Projeto não encontrado.'}</p>
        <button
          type="button"
          onClick={() => navigate('/projetos')}
          className="mt-4 text-sm font-medium text-red-600 hover:underline"
        >
          Voltar aos projetos
        </button>
      </div>
    );
  }

  const base = `/projetos/${id}`;
  const tarefas = project.tarefas ?? [];
  const totalTarefas = tarefas.length;
  const concluidas = tarefas.filter((t) => t.status === 'CONCLUIDA').length;
  const progressPct = totalTarefas ? Math.round((concluidas / totalTarefas) * 100) : 0;
  const membros = project.membros ?? [];
  const hoje = new Date().toISOString().slice(0, 10);
  const prazoHardPassou = project.prazoHard && project.prazoHard < hoje;

  return (
    <div className="space-y-6">
      {/* Header do projeto */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-bold text-zinc-900">{project.nome}</h1>
              <Badge variant="neutral">{project.codigoInterno}</Badge>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <div className="relative inline-block">
                <select
                  value={project.status}
                  onChange={(e) => handleStatusChange(e.target.value as JapProjectStatus)}
                  className="appearance-none rounded-xl border-2 border-zinc-300 bg-white py-2 pl-3 pr-8 text-sm font-medium text-zinc-800 focus:border-zinc-500 focus:outline-none"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              </div>
              <div className="flex gap-1">
                {SAUDE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSaudeChange(opt.value)}
                    className={clsx(
                      'rounded-xl px-4 py-2 text-sm font-medium text-white transition-opacity',
                      opt.color,
                      project.saude === opt.value ? 'ring-2 ring-offset-1 ring-zinc-500 shadow-md' : 'opacity-90 hover:opacity-100'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 max-w-md">
              <ProgressBar value={progressPct} max={100} showLabel />
            </div>
            <div className="mt-4 flex flex-wrap gap-6 text-sm text-zinc-600">
              <span>
                <strong>Início:</strong>{' '}
                {project.dataInicio ? new Date(project.dataInicio).toLocaleDateString('pt-BR') : '—'}
              </span>
              <span>
                <strong>Término planejado:</strong>{' '}
                {project.dataTerminoPlanejada ? new Date(project.dataTerminoPlanejada).toLocaleDateString('pt-BR') : '—'}
              </span>
              <span className={prazoHardPassou ? 'text-red-600 font-medium' : ''}>
                <strong>Prazo hard:</strong>{' '}
                {project.prazoHard ? new Date(project.prazoHard).toLocaleDateString('pt-BR') : '—'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              {membros.slice(0, 5).map((m) => (
                <Avatar
                  key={m.userId}
                  initials={m.user?.name?.slice(0, 2).toUpperCase() ?? '?'}
                  size="sm"
                  className="ring-2 ring-white"
                />
              ))}
              {membros.length > 5 && (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-200 text-xs font-medium text-zinc-600 ring-2 ring-white">
                  +{membros.length - 5}
                </span>
              )}
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={() => setShowEditModal(true)}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-zinc-400 bg-zinc-100 px-4 py-2 text-sm font-medium text-japhub-text hover:bg-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-400"
              >
                <Pencil className="h-4 w-4" />
                Editar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto border-b border-zinc-200 bg-white">
        {TABS.map((tab) => (
          <NavLink
            key={tab.path}
            to={tab.path ? `${base}/${tab.path}` : base}
            end={!tab.path}
            className={({ isActive }) =>
              clsx(
                'flex-shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition-colors',
                isActive
                  ? 'border-zinc-900 text-zinc-900'
                  : 'border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-700'
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </div>

      {showEditModal && (
        <EditProjectModalJap
          project={project}
          onClose={() => setShowEditModal(false)}
          onSave={handleSaveEdit}
        />
      )}

      <Routes>
        <Route index element={<VisaoGeralTab project={project} />} />
        <Route path="plano" element={<PlanoTab project={project} onRefresh={fetchProject} />} />
        <Route path="tarefas" element={<div className="rounded-xl border border-zinc-200 bg-white p-6">Aba Tarefas (lista/board).</div>} />
        <Route path="time" element={<TimeTab projectId={id} members={membros} />} />
        <Route path="mensagens" element={<EmptyState icon={<MessageSquare className="h-12 w-12" />} title="Mensagens" description="Canais e conversas do projeto serão exibidos aqui." />} />
        <Route path="notas" element={<EmptyState icon={<FileText className="h-12 w-12" />} title="Notas" description="Notas e decisões do projeto em um só lugar." />} />
        <Route path="arquivos" element={<EmptyState icon={<FolderOpen className="h-12 w-12" />} title="Arquivos" description="Documentos e anexos do projeto." />} />
        <Route path="campos-customizados" element={project ? <CamposCustomizadosTab project={project} /> : null} />
        <Route path="log" element={<LogTab projectId={id} />} />
        <Route path="*" element={<Navigate to={base} replace />} />
      </Routes>
    </div>
  );
}

function EditProjectModalJap({
  project,
  onClose,
  onSave,
}: {
  project: JapProject;
  onClose: () => void;
  onSave: (data: Partial<JapProject>) => void;
}) {
  const [nome, setNome] = useState(project.nome);
  const [codigoInterno, setCodigoInterno] = useState(project.codigoInterno ?? '');
  const [dataInicio, setDataInicio] = useState(project.dataInicio?.slice(0, 10) ?? '');
  const [dataTerminoPlanejada, setDataTerminoPlanejada] = useState(project.dataTerminoPlanejada?.slice(0, 10) ?? '');
  const [prazoHard, setPrazoHard] = useState(project.prazoHard?.slice(0, 10) ?? '');
  const [status, setStatus] = useState<JapProjectStatus>(project.status);
  const [saude, setSaude] = useState<JapProjectSaude>(project.saude);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      nome,
      codigoInterno: codigoInterno || null,
      dataInicio: dataInicio || null,
      dataTerminoPlanejada: dataTerminoPlanejada || null,
      prazoHard: prazoHard || null,
      status,
      saude,
    });
  };

  return (
    <Modal open={true} onClose={onClose} title="Editar projeto">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-zinc-700">Nome</label>
          <input
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="mt-1 w-full rounded-xl border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-500 focus:outline-none"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700">Código interno</label>
          <input
            type="text"
            value={codigoInterno}
            onChange={(e) => setCodigoInterno(e.target.value)}
            className="mt-1 w-full rounded-xl border-2 border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-500 focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-zinc-700">Início</label>
            <input
              type="date"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
              className="mt-1 w-full rounded-xl border-2 border-zinc-300 px-3 py-2 text-sm focus:border-zinc-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700">Término planejado</label>
            <input
              type="date"
              value={dataTerminoPlanejada}
              onChange={(e) => setDataTerminoPlanejada(e.target.value)}
              className="mt-1 w-full rounded-xl border-2 border-zinc-300 px-3 py-2 text-sm focus:border-zinc-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700">Prazo hard</label>
            <input
              type="date"
              value={prazoHard}
              onChange={(e) => setPrazoHard(e.target.value)}
              className="mt-1 w-full rounded-xl border-2 border-zinc-300 px-3 py-2 text-sm focus:border-zinc-500 focus:outline-none"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as JapProjectStatus)}
            className="mt-1 w-full rounded-xl border-2 border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-500 focus:outline-none"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700">Saúde</label>
          <select
            value={saude}
            onChange={(e) => setSaude(e.target.value as JapProjectSaude)}
            className="mt-1 w-full rounded-xl border-2 border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-500 focus:outline-none"
          >
            {SAUDE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border-2 border-zinc-400 bg-zinc-100 px-4 py-2 text-sm font-medium text-japhub-text hover:bg-zinc-200"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="rounded-xl bg-japhub-text px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            Salvar
          </button>
        </div>
      </form>
    </Modal>
  );
}
