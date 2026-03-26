import React, { useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { ChevronRight, UserPlus, Pencil, X } from 'lucide-react';
import { useProjects, MOCK_AVAILABLE_USERS } from '@/context/ProjectsContext';
import type { Project, ProjectStatus, ProjectHealth, ProjectMember } from '@/types/project';

const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: 'rascunho', label: 'Rascunho' },
  { value: 'nao_iniciado', label: 'Não iniciado' },
  { value: 'em_planejamento', label: 'Em planejamento' },
  { value: 'em_andamento', label: 'Em andamento' },
  { value: 'em_revisao', label: 'Em revisão' },
  { value: 'pausado', label: 'Pausado' },
  { value: 'concluido', label: 'Concluído' },
  { value: 'cancelado', label: 'Cancelado' },
];
const HEALTH_OPTIONS: { value: ProjectHealth; label: string }[] = [
  { value: 'no_trilho', label: 'No trilho' },
  { value: 'atencao', label: 'Atenção' },
  { value: 'em_risco', label: 'Em risco' },
];

interface ProjectHeaderProps {
  project: Project;
}

export const ProjectHeader: React.FC<ProjectHeaderProps> = ({ project }) => {
  const { projectId } = useParams();
  const location = useLocation();
  const base = `/projetos/${projectId}`;
  const { updateProject, addMemberToProject, removeMemberFromProject, setProjectPM, getProject } = useProjects();
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const currentProject = (projectId ? getProject(projectId) : project) ?? project;

  const tabs = [
    { path: `${base}`, label: 'Visão Geral' },
    { path: `${base}/plano`, label: 'Plano' },
    { path: `${base}/tarefas`, label: 'Minhas Tarefas' },
    { path: `${base}/mensagens`, label: 'Mensagens' },
    { path: `${base}/notas`, label: 'Notas' },
    { path: `${base}/time`, label: 'Time' },
    { path: `${base}/arquivos`, label: 'Arquivos' },
    { path: `${base}/atividade`, label: 'Log de Atividade' },
    { path: `${base}/campos-customizados`, label: 'Campos Customizados' },
  ];

  return (
    <div className="bg-white rounded-2xl shadow-card border border-gray-200 overflow-hidden">
      {/* Breadcrumb + progress + team */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <nav className="flex items-center gap-1 text-sm text-japhub-gray-medium mb-1">
              <Link to="/projetos" className="hover:text-japhub-black">Projetos</Link>
              <ChevronRight className="w-4 h-4 flex-shrink-0" />
              <span className="text-japhub-black font-medium truncate">{currentProject.name}</span>
            </nav>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-lg font-bold text-japhub-text">
                {currentProject.progressPercent}% concluído ({currentProject.completedTasks}/{currentProject.totalTasks})
              </span>
              {currentProject.code && (
                <span className="text-sm text-japhub-gray-medium">{currentProject.code}</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {currentProject.members.slice(0, 5).map((m) => (
              <div
                key={m.id}
                className="w-9 h-9 rounded-full bg-japhub-gray-light border border-gray-200 flex items-center justify-center text-xs font-semibold text-japhub-gray-dark"
                title={m.name}
              >
                {m.picture ? (
                  <img src={m.picture} alt="" className="w-full h-full rounded-full object-cover" />
                ) : (
                  m.name.slice(0, 2).toUpperCase()
                )}
              </div>
            ))}
            {currentProject.members.length > 5 && (
              <span className="text-sm text-japhub-gray-medium">+{currentProject.members.length - 5}</span>
            )}
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white text-japhub-text text-sm font-medium hover:bg-gray-50"
            >
              <Pencil className="w-4 h-4" />
              Editar projeto
            </button>
            <button
              type="button"
              onClick={() => setShowAddMemberModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white text-japhub-text text-sm font-medium hover:bg-gray-50"
            >
              <UserPlus className="w-4 h-4" />
              Adicionar membros
            </button>
          </div>
        </div>
      </div>

      {showEditModal && projectId && (
        <EditProjectModal
          project={currentProject}
          onClose={() => setShowEditModal(false)}
          onSave={(data) => {
            updateProject(projectId, data);
            setShowEditModal(false);
          }}
        />
      )}
      {showAddMemberModal && projectId && (
        <AddMemberModal
          project={currentProject}
          onClose={() => setShowAddMemberModal(false)}
          onAdd={(member) => {
            addMemberToProject(projectId, member);
          }}
          onRemove={(memberId) => removeMemberFromProject(projectId, memberId)}
          onSetPM={(pmId, pmName) => setProjectPM(projectId, pmId, pmName)}
        />
      )}

      {/* Tabs */}
      <div className="flex overflow-x-auto border-b border-gray-200 bg-gray-50/50">
        {tabs.map(({ path, label }) => {
          const isBase = path === base;
          const current = isBase
            ? (location.pathname === base || location.pathname === base + '/')
            : (location.pathname === path || location.pathname.startsWith(path + '/'));
          return (
            <Link
              key={path}
              to={path}
              className={`flex-shrink-0 px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                current
                  ? 'border-japhub-gray-dark text-japhub-black bg-white'
                  : 'border-transparent text-japhub-gray-medium hover:text-japhub-black'
              }`}
            >
              {label}
            </Link>
          );
        })}
      </div>
    </div>
  );
};

function EditProjectModal({
  project,
  onClose,
  onSave,
}: {
  project: Project;
  onClose: () => void;
  onSave: (data: Partial<Project>) => void;
}) {
  const [name, setName] = useState(project.name);
  const [code, setCode] = useState(project.code ?? '');
  const [startDate, setStartDate] = useState(project.startDate ?? '');
  const [plannedEndDate, setPlannedEndDate] = useState(project.plannedEndDate ?? '');
  const [status, setStatus] = useState<ProjectStatus>(project.status);
  const [health, setHealth] = useState<ProjectHealth>(project.health ?? 'no_trilho');
  const [pmId, setPmId] = useState(project.pmId ?? '');
  const [clientLabel, setClientLabel] = useState(project.clientLabel ?? '');
  const [supplierLabel, setSupplierLabel] = useState(project.supplierLabel ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name: name.trim(),
      code: code.trim() || undefined,
      startDate: startDate || undefined,
      plannedEndDate: plannedEndDate || undefined,
      status,
      health,
      pmId: pmId || undefined,
      pmName: project.members.find((m) => m.id === pmId)?.name,
      clientLabel: clientLabel.trim() || undefined,
      supplierLabel: supplierLabel.trim() || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-xl border border-gray-200 w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-bold text-japhub-text">Editar projeto</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-japhub-gray-medium">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-japhub-text mb-1">Nome *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-japhub-text mb-1">Código</label>
            <input type="text" value={code} onChange={(e) => setCode(e.target.value)} className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-japhub-text mb-1">Início</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text" />
            </div>
            <div>
              <label className="block text-sm font-medium text-japhub-text mb-1">Término planejado</label>
              <input type="date" value={plannedEndDate} onChange={(e) => setPlannedEndDate(e.target.value)} className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-japhub-text mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)} className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text">
                {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-japhub-text mb-1">Saúde</label>
              <select value={health} onChange={(e) => setHealth(e.target.value as ProjectHealth)} className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text">
                {HEALTH_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-japhub-text mb-1">Gestor (PM)</label>
            <select value={pmId} onChange={(e) => setPmId(e.target.value)} className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text">
              <option value="">Selecione</option>
              {project.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-japhub-text mb-1">Cliente interno</label>
            <input type="text" value={clientLabel} onChange={(e) => setClientLabel(e.target.value)} className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text" />
          </div>
          <div>
            <label className="block text-sm font-medium text-japhub-text mb-1">Fornecedor / parceiro</label>
            <input type="text" value={supplierLabel} onChange={(e) => setSupplierLabel(e.target.value)} className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text" />
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" className="px-4 py-2 rounded-xl bg-japhub-gray-dark text-white font-medium">Salvar</button>
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-200 text-japhub-text">Cancelar</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AddMemberModal({
  project,
  onClose,
  onAdd,
  onRemove,
  onSetPM,
}: {
  project: Project;
  onClose: () => void;
  onAdd: (member: ProjectMember) => void;
  onRemove: (memberId: string) => void;
  onSetPM: (pmId: string | null, pmName?: string) => void;
}) {
  const available = MOCK_AVAILABLE_USERS.filter((u) => !project.members.some((m) => m.id === u.id));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-xl border border-gray-200 w-full max-w-md max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-bold text-japhub-text">Membros do projeto</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-japhub-gray-medium">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          {available.length > 0 && (
            <div>
              <p className="text-sm font-medium text-japhub-text mb-2">Adicionar ao projeto</p>
              <ul className="space-y-2">
                {available.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-2 py-2 border-b border-gray-100 last:border-0">
                    <span className="text-sm text-japhub-text">{u.name}</span>
                    <button
                      type="button"
                      onClick={() => onAdd({ ...u, activeTasks: 0, totalActive: 0, overdue: 0, planned: 0 })}
                      className="text-sm text-japhub-gray-dark font-medium hover:underline"
                    >
                      Adicionar
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div>
            <p className="text-sm font-medium text-japhub-text mb-2">Membros atuais</p>
            <ul className="space-y-2">
              {project.members.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-2 py-2 border-b border-gray-100 last:border-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-japhub-text">{m.name}</span>
                    {project.pmId === m.id && <span className="text-xs bg-japhub-gray-dark text-white px-2 py-0.5 rounded">PM</span>}
                  </div>
                  <div className="flex items-center gap-1">
                    {project.pmId !== m.id && (
                      <button type="button" onClick={() => onSetPM(m.id, m.name)} className="text-xs text-japhub-gray-medium hover:underline">Definir PM</button>
                    )}
                    <button type="button" onClick={() => onRemove(m.id)} className="text-sm text-red-600 hover:underline">Remover</button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="pt-2">
            <button type="button" onClick={onClose} className="w-full py-2 rounded-xl border border-gray-200 text-japhub-text font-medium">Fechar</button>
          </div>
        </div>
      </div>
    </div>
  );
}
