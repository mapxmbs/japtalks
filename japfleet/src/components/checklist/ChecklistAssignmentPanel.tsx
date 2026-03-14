import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import toast from 'react-hot-toast';
import type { ChecklistAssignment, ChecklistAssignmentStatus, ChecklistTemplate, ChecklistGroup, Driver } from '../../types/vehicle';
import { vehicleApi } from '../../services/vehicleApi';

const STATUS_OPTIONS: { value: '' | ChecklistAssignmentStatus; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'PENDING', label: 'Pendente' },
  { value: 'IN_PROGRESS', label: 'Em progresso' },
  { value: 'COMPLETED', label: 'Concluído' },
  { value: 'OVERDUE', label: 'Atrasado' },
];

type AssignmentTypeFilter = '' | 'general' | 'specific';

function isGeneralAssignment(a: ChecklistAssignment): boolean {
  return !a.groupId && !a.assignedToId;
}

export function ChecklistAssignmentPanel() {
  const [assignments, setAssignments] = useState<ChecklistAssignment[]>([]);
  const [templates, setTemplates] = useState<ChecklistTemplate[]>([]);
  const [groups, setGroups] = useState<ChecklistGroup[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'' | ChecklistAssignmentStatus>('');
  const [typeFilter, setTypeFilter] = useState<AssignmentTypeFilter>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<{
    templateId: string;
    assignmentType: 'general' | 'specific';
    assignedToId: string | null;
    groupId: string | null;
    dueDate: string;
    recurrenceType: 'once' | 'recurring' | 'now';
    recurrenceDays: number;
  }>({
    templateId: '',
    assignmentType: 'general',
    assignedToId: null,
    groupId: null,
    dueDate: '',
    recurrenceType: 'once',
    recurrenceDays: 1,
  });
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const params: { limit: number; status?: string } = { limit: 100 };
      if (statusFilter) params.status = statusFilter;
      const [aRes, t, g, d] = await Promise.all([
        vehicleApi.listChecklistAssignments(params).then((r) => r.items),
        vehicleApi.listChecklistTemplates(true),
        vehicleApi.listGroups(),
        vehicleApi.listDrivers(),
      ]);
      setAssignments(aRes);
      setTemplates(t);
      setGroups(g);
      setDrivers(d);
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao carregar');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleCreate = async () => {
    if (!form.templateId) {
      toast.error('Selecione um template');
      return;
    }
    setSubmitting(true);
    try {
      const assignedToId = form.assignedToId
        ? (drivers.find((d) => d.id === form.assignedToId)?.userId ?? form.assignedToId)
        : null;
      const isGeneral = form.assignmentType === 'general';
      const isNow = form.recurrenceType === 'now';
      await vehicleApi.createChecklistAssignment({
        templateId: form.templateId,
        assignedToId: isGeneral ? null : (form.assignedToId ? assignedToId : null),
        groupId: isGeneral ? null : (form.groupId || null),
        dueDate: isNow ? new Date().toISOString() : (form.dueDate ? new Date(form.dueDate).toISOString() : null),
        recurrenceType: isNow ? 'once' : (form.recurrenceType === 'recurring' ? 'recurring' : 'once'),
        recurrenceDays: form.recurrenceType === 'recurring' ? form.recurrenceDays : null,
      });
      setModalOpen(false);
      setForm({ templateId: '', assignmentType: 'general', assignedToId: null, groupId: null, dueDate: '', recurrenceType: 'once', recurrenceDays: 1 });
      load();
      toast.success('Designação criada');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao criar designação');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Excluir esta designação?')) return;
    setDeletingId(id);
    try {
      await vehicleApi.deleteChecklistAssignment(id);
      load();
      toast.success('Designação excluída');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao excluir');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) return <p className="text-sm text-neutral-500">Carregando designações...</p>;

  return (
    <div className="space-y-4">
      <Card
        title="Designações de checklist"
        headerAction={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4 mr-1 inline" /> Nova designação
          </Button>
        }
      >
        <div className="p-4">
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-neutral-700">Status:</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter((e.target.value || '') as '' | ChecklistAssignmentStatus)}
                className="rounded-lg border border-neutral-200 px-3 py-1.5 text-sm"
              >
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value || 'all'} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-neutral-700">Tipo:</label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter((e.target.value || '') as AssignmentTypeFilter)}
                className="rounded-lg border border-neutral-200 px-3 py-1.5 text-sm"
              >
                <option value="">Todos</option>
                <option value="general">Gerais</option>
                <option value="specific">Específicos</option>
              </select>
            </div>
          </div>
          {(() => {
            const filtered = typeFilter === 'general'
              ? assignments.filter(isGeneralAssignment)
              : typeFilter === 'specific'
                ? assignments.filter((a) => !isGeneralAssignment(a))
                : assignments;
            if (filtered.length === 0) {
              return (
                <p className="text-sm text-neutral-500">
                  {assignments.length === 0
                    ? 'Nenhuma designação. Crie uma geral (para todos) ou específica (grupo/motorista).'
                    : 'Nenhuma designação corresponde aos filtros.'}
                </p>
              );
            }
            return (
            <ul className="divide-y divide-neutral-100">
              {filtered.map((a) => (
                <li key={a.id} className="py-3 flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium">{a.template?.name ?? 'Template'}</span>
                  <span className="text-neutral-500">
                    {a.dueDate ? new Date(a.dueDate).toLocaleDateString('pt-BR') : 'Sem data'}
                  </span>
                  {isGeneralAssignment(a) ? (
                    <span className="px-2 py-0.5 rounded text-xs bg-sky-100 text-sky-800">Geral</span>
                  ) : (
                    <>
                      {a.group && <span className="text-neutral-600">Grupo: {a.group.name}</span>}
                      {a.assignedToId && !a.group && <span className="text-neutral-600">Motorista</span>}
                    </>
                  )}
                  {a.recurrenceType === 'recurring' && (
                    <span className="px-2 py-0.5 rounded text-xs bg-amber-100 text-amber-700">
                      Recorrente ({a.recurrenceDays}d)
                    </span>
                  )}
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    a.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                    a.status === 'OVERDUE' ? 'bg-red-100 text-red-800' :
                    'bg-neutral-100 text-neutral-700'
                  }`}>
                    {a.status === 'IN_PROGRESS' ? 'Em progresso' : a.status === 'OVERDUE' ? 'Atrasado' : a.status === 'COMPLETED' ? 'Concluído' : a.status === 'PENDING' ? 'Pendente' : a.status}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="ml-auto"
                    onClick={() => handleDelete(a.id)}
                    disabled={deletingId === a.id}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
            );
          })()}
        </div>
      </Card>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md mx-4">
            <h3 className="font-semibold text-lg mb-4">Nova designação</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Template</label>
                <select
                  value={form.templateId}
                  onChange={(e) => setForm((f) => ({ ...f, templateId: e.target.value }))}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
                >
                  <option value="">Selecione...</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Tipo de designação</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="assignmentType"
                      checked={form.assignmentType === 'general'}
                      onChange={() => setForm((f) => ({ ...f, assignmentType: 'general', groupId: null, assignedToId: null }))}
                      className="rounded-full border-neutral-300"
                    />
                    <span className="text-sm">Geral</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="assignmentType"
                      checked={form.assignmentType === 'specific'}
                      onChange={() => setForm((f) => ({ ...f, assignmentType: 'specific' }))}
                      className="rounded-full border-neutral-300"
                    />
                    <span className="text-sm">Específico (grupo ou motorista)</span>
                  </label>
                </div>
                <p className="text-xs text-neutral-500 mt-1">
                  Geral: disponível para todos. Específico: para um grupo ou motorista.
                </p>
              </div>
              {form.assignmentType === 'specific' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">Designar a grupo</label>
                    <select
                      value={form.groupId ?? ''}
                      onChange={(e) => setForm((f) => ({ ...f, groupId: e.target.value || null }))}
                      className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
                    >
                      <option value="">Nenhum</option>
                      {groups.map((g) => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">Designar a motorista (opcional)</label>
                    <select
                      value={form.assignedToId ?? ''}
                      onChange={(e) => setForm((f) => ({ ...f, assignedToId: e.target.value || null }))}
                      className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
                    >
                      <option value="">Nenhum</option>
                      {drivers.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Tipo de designação</label>
                <div className="flex gap-2">
                  {([
                    { value: 'once' as const, label: 'Única vez' },
                    { value: 'recurring' as const, label: 'Recorrente' },
                    { value: 'now' as const, label: 'Agora' },
                  ] as const).map((opt) => (
                    <label key={opt.value} className={`flex-1 text-center px-3 py-2 rounded-lg border text-sm cursor-pointer transition-colors ${form.recurrenceType === opt.value ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'}`}>
                      <input
                        type="radio"
                        name="recurrenceType"
                        value={opt.value}
                        checked={form.recurrenceType === opt.value}
                        onChange={() => setForm((f) => ({ ...f, recurrenceType: opt.value }))}
                        className="sr-only"
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </div>
              {form.recurrenceType === 'recurring' && (
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Intervalo (dias)</label>
                  <div className="flex gap-2 flex-wrap">
                    {[
                      { value: 1, label: 'Diário' },
                      { value: 7, label: 'Semanal' },
                      { value: 15, label: 'Quinzenal' },
                      { value: 30, label: 'Mensal' },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, recurrenceDays: opt.value }))}
                        className={`px-3 py-1.5 rounded-lg border text-sm transition-colors ${form.recurrenceDays === opt.value ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={form.recurrenceDays}
                      onChange={(e) => setForm((f) => ({ ...f, recurrenceDays: Math.max(1, Number(e.target.value)) }))}
                      className="w-20 rounded-lg border border-neutral-200 px-2 py-1.5 text-sm text-center"
                      title="Dias personalizados"
                    />
                    <span className="text-xs text-neutral-400 self-center">dias</span>
                  </div>
                </div>
              )}
              {form.recurrenceType !== 'now' && (
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Data limite</label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
                  />
                </div>
              )}
            </div>
            <div className="flex gap-2 mt-6 justify-end">
              <Button variant="outline" onClick={() => setModalOpen(false)}>Cancelar</Button>
              <Button onClick={handleCreate} disabled={submitting || !form.templateId}>Criar</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
