import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useProjects, MOCK_AVAILABLE_USERS } from '@/context/ProjectsContext';
import type { Project, ProjectStatus, ProjectHealth } from '@/types/project';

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

function nextId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export const CreateProjectPage: React.FC = () => {
  const navigate = useNavigate();
  const { addProject } = useProjects();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [startDate, setStartDate] = useState('');
  const [plannedEndDate, setPlannedEndDate] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('em_planejamento');
  const [health, setHealth] = useState<ProjectHealth>('no_trilho');
  const [pmId, setPmId] = useState('');
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [objective, setObjective] = useState('');
  const [clientLabel, setClientLabel] = useState('');
  const [supplierLabel, setSupplierLabel] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleMember = (id: string) => {
    setMemberIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    const id = nextId();
    const members = MOCK_AVAILABLE_USERS.filter((u) => memberIds.includes(u.id)).map((m) => ({
      ...m,
      activeTasks: 0,
      totalActive: 0,
      overdue: 0,
      planned: 0,
    }));
    const pm = members.find((m) => m.id === pmId);
    const project: Project = {
      id,
      name: name.trim(),
      code: code.trim() || undefined,
      status,
      health,
      progressPercent: 0,
      completedTasks: 0,
      totalTasks: 0,
      startDate: startDate || undefined,
      plannedEndDate: plannedEndDate || undefined,
      pmId: pmId || undefined,
      pmName: pm?.name,
      members,
      clientLabel: clientLabel.trim() || undefined,
      supplierLabel: supplierLabel.trim() || undefined,
    };
    addProject(project);
    setSaving(false);
    navigate(`/projetos/${id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/projetos"
          className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-japhub-text"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h2 className="text-xl font-bold text-japhub-text">Novo projeto</h2>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-md border border-gray-200 p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-japhub-text mb-1">Nome do projeto *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full max-w-md border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
            placeholder="Ex: Implementação GoToConnect"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-japhub-text mb-1">Código interno</label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full max-w-md border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
            placeholder="Ex: JAP-2026-007"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-japhub-text mb-1">Data de início</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-japhub-text mb-1">Data de término planejada</label>
            <input
              type="date"
              value={plannedEndDate}
              onChange={(e) => setPlannedEndDate(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-japhub-text mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-japhub-text mb-1">Saúde do projeto</label>
            <select
              value={health}
              onChange={(e) => setHealth(e.target.value as ProjectHealth)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
            >
              {HEALTH_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-japhub-text mb-1">Gestor do projeto (PM)</label>
          <select
            value={pmId}
            onChange={(e) => setPmId(e.target.value)}
            className="w-full max-w-md border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
          >
            <option value="">Selecione o PM</option>
            {MOCK_AVAILABLE_USERS.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-japhub-text mb-2">Membros do projeto</label>
          <div className="flex flex-wrap gap-2">
            {MOCK_AVAILABLE_USERS.map((u) => (
              <label
                key={u.id}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-50"
              >
                <input
                  type="checkbox"
                  checked={memberIds.includes(u.id)}
                  onChange={() => toggleMember(u.id)}
                  className="rounded border-gray-300"
                />
                <span className="text-sm text-japhub-text">{u.name}</span>
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-japhub-text mb-1">Objetivo principal</label>
          <input
            type="text"
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
            placeholder="O que esse projeto entrega?"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-japhub-text mb-1">Cliente interno</label>
            <input
              type="text"
              value={clientLabel}
              onChange={(e) => setClientLabel(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
              placeholder="Área/departamento beneficiário"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-japhub-text mb-1">Fornecedor / parceiro</label>
            <input
              type="text"
              value={supplierLabel}
              onChange={(e) => setSupplierLabel(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
            />
          </div>
        </div>
        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="px-6 py-2.5 rounded-xl bg-japhub-gray-dark text-white font-medium hover:bg-japhub-black disabled:opacity-50"
          >
            {saving ? 'Criando...' : 'Criar projeto'}
          </button>
          <Link
            to="/projetos"
            className="px-6 py-2.5 rounded-xl border border-gray-200 text-japhub-text font-medium hover:bg-gray-50"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  );
};
