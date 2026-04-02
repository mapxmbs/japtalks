import React, { useState, useEffect, useCallback, useRef } from 'react';
import { X, Play, Square } from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { tasksService, type TaskFull, type JapComment } from '@/services/tasks.service';
import type { JapProjectMember, JapMilestone, JapTask } from '@/types/japstation';
import type { JapTaskChecklistItem } from '@/types/japstation';
import { DesignTokens } from '@/constants/designTokens';
import { parseDateSafe } from '@/utils/formatDate';

const STATUS_STEPS = [
  { key: 'NAO_INICIADA', label: 'Não Iniciada' },
  { key: 'EM_ANDAMENTO', label: 'Em Andamento' },
  { key: 'EM_REVISAO', label: 'Em Revisão' },
  { key: 'CONCLUIDA', label: 'Concluída' },
] as const;

const PRIORIDADES = [
  { key: 'BAIXA', label: 'Baixa', color: 'text-blue-600' },
  { key: 'MEDIA', label: 'Média', color: 'text-amber-600' },
  { key: 'ALTA', label: 'Alta', color: 'text-orange-600' },
  { key: 'CRITICA', label: 'Crítica', color: 'text-red-600' },
] as const;

const ESPECIALIDADES = [
  'UI/UX Designer',
  'Backend Developer',
  'Frontend Developer',
  'Full Stack',
  'QA / Tester',
  'DevOps / Infra',
  'Product Manager',
  'Outro',
];

interface ModalTarefaProps {
  taskId?: string;
  projetoId: string;
  milestoneId?: string | null;
  members: JapProjectMember[];
  milestones: JapMilestone[];
  projectTasks?: JapTask[];
  onClose: () => void;
  onSave: () => void;
}

function normalizeChecklist(checklist: TaskFull['checklist']): JapTaskChecklistItem[] {
  if (!checklist) return [];
  if (Array.isArray(checklist)) return checklist as JapTaskChecklistItem[];
  if (typeof checklist === 'object' && checklist !== null && 'length' in checklist) return (checklist as unknown) as JapTaskChecklistItem[];
  return [];
}

export function ModalTarefa({
  taskId,
  projetoId,
  milestoneId,
  members,
  milestones,
  projectTasks = [],
  onClose,
  onSave,
}: ModalTarefaProps) {
  const isCreate = taskId == null;
  const [task, setTask] = useState<TaskFull | null>(null);
  const [loading, setLoading] = useState(!isCreate);
  const [titleEdit, setTitleEdit] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [descEdit, setDescEdit] = useState('');
  const [commentText, setCommentText] = useState('');
  const [newChecklistItem, setNewChecklistItem] = useState('');
  const [timerStartedAt, setTimerStartedAt] = useState<Date | null>(null);
  const [saving, setSaving] = useState(false);
  const createInFlightRef = useRef(false);
  const [createForm, setCreateForm] = useState<{ responsavelId: string; prazo: string; prioridade: 'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA'; milestoneId: string }>({ responsavelId: '', prazo: '', prioridade: 'MEDIA', milestoneId: milestoneId ?? '' });

  useEffect(() => {
    if (isCreate) setCreateForm((p) => ({ ...p, milestoneId: milestoneId ?? '' }));
  }, [isCreate, milestoneId]);

  const tasks = projectTasks.length ? projectTasks : (task ? [task] : []);

  const fetchTask = useCallback(() => {
    if (!taskId) return;
    setLoading(true);
    tasksService.buscarPorId(taskId).then((res) => {
      const data = (res.data as { data?: TaskFull })?.data;
      setTask(data ?? null);
      setTitleEdit(data?.titulo ?? '');
      setDescEdit(data?.descricao ?? '');
    }).catch(() => {
      toast.error('Erro ao carregar tarefa.');
      setTask(null);
    }).finally(() => setLoading(false));
  }, [taskId]);

  useEffect(() => {
    if (taskId) fetchTask();
    else setTitleEdit('Nova tarefa');
  }, [taskId, fetchTask]);

  const patchTask = useCallback((patch: Record<string, unknown>) => {
    if (!taskId) return;
    setSaving(true);
    setTask((prev) => prev ? { ...prev, ...patch } as TaskFull : prev);
    tasksService.atualizar(taskId, patch as Parameters<typeof tasksService.atualizar>[1]).then((res) => {
      const updated = (res.data as { data?: TaskFull })?.data;
      if (updated) {
        const merged: Record<string, unknown> = {};
        for (const key of Object.keys(patch)) {
          if (key in updated) merged[key] = (updated as unknown as Record<string, unknown>)[key];
        }
        setTask((prev) => (prev ? { ...prev, ...merged } as TaskFull : prev));
      }
    }).catch(() => {
      fetchTask();
      toast.error('Erro ao atualizar.');
    }).finally(() => setSaving(false));
  }, [taskId, fetchTask]);

  const patchStatus = useCallback((status: string) => {
    if (!taskId) return;
    tasksService.atualizarStatus(taskId, status).then((res) => {
      const data = (res.data as { data?: TaskFull })?.data;
      if (data) setTask((prev) => (prev ? { ...prev, status: data.status } : prev));
      toast.success('Status atualizado.');
    }).catch((err) => {
      const msg = err?.response?.data?.message ?? 'Erro ao alterar status.';
      toast.error(msg);
    });
  }, [taskId]);

  const handleTitleBlur = () => {
    if (!taskId || !editingTitle) return;
    const t = titleEdit.trim();
    if (t && t !== task?.titulo) patchTask({ titulo: t });
    setEditingTitle(false);
  };

  const checklist = task ? normalizeChecklist(task.checklist) : [];
  const checklistDone = checklist.filter((c) => c.done).length;
  const statusIndex = STATUS_STEPS.findIndex((s) => s.key === (task?.status ?? 'NAO_INICIADA'));
  const blockedBy = task?.status === 'BLOQUEADA' && task.dependencias?.length
    ? task.dependencias[0]?.dependeDe?.titulo
    : null;

  const toggleChecklistItem = (index: number) => {
    if (!taskId) return;
    const next = checklist.map((c, i) => (i === index ? { ...c, done: !c.done } : c));
    patchTask({ checklist: next });
  };

  const addChecklistItem = () => {
    const label = newChecklistItem.trim();
    if (!label || !taskId) return;
    const next = [...checklist, { id: `c-${Date.now()}`, label, done: false }];
    setNewChecklistItem('');
    patchTask({ checklist: next });
  };

  const sendComment = () => {
    const text = commentText.trim();
    if (!text || !taskId) return;
    tasksService.addComment(taskId, text).then((res) => {
      const data = (res.data as { data?: JapComment })?.data;
      if (data) setTask((prev) => prev ? { ...prev, comentarios: [data, ...(prev.comentarios ?? [])] } : prev);
      setCommentText('');
    }).catch(() => toast.error('Erro ao enviar comentário.'));
  };

  const handleTimerStart = () => {
    if (!taskId) return;
    tasksService.timerStart(taskId).then(() => setTimerStartedAt(new Date())).catch((e) => toast.error(e?.response?.data?.message ?? 'Erro ao iniciar timer.'));
  };

  const handleTimerStop = () => {
    if (!taskId) return;
    tasksService.timerStop(taskId).then(() => {
      setTimerStartedAt(null);
      fetchTask();
    }).catch((e) => toast.error(e?.response?.data?.message ?? 'Erro ao parar timer.'));
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (createInFlightRef.current) return;
    createInFlightRef.current = true;
    const titulo = titleEdit.trim() || 'Nova tarefa';
    setSaving(true);
    tasksService.criar({
      projetoId,
      titulo,
      milestoneId: createForm.milestoneId || null,
      responsavelId: createForm.responsavelId || undefined,
      prazo: createForm.prazo || null,
      prioridade: createForm.prioridade,
    }).then(() => {
      toast.success('Tarefa criada.');
      onSave();
      onClose();
    }).catch(() => toast.error('Erro ao criar tarefa.')).finally(() => {
      createInFlightRef.current = false;
      setSaving(false);
    });
  };

  const open = true;

  const modalContent = (
    <>
      <div className="flex items-center justify-between bg-zinc-50/80 px-6 py-4">
        <div className="min-w-0 flex-1 pr-4">
          {editingTitle ? (
            <input
              type="text"
              value={titleEdit}
              onChange={(e) => setTitleEdit(e.target.value)}
              onBlur={handleTitleBlur}
              onKeyDown={(e) => e.key === 'Enter' && handleTitleBlur()}
              className="w-full text-xl font-semibold text-zinc-900 border-0 bg-zinc-100/80 rounded-lg px-2 py-1 focus:bg-white focus:ring-2 focus:ring-zinc-300/70 focus:outline-none"
              autoFocus
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              className="text-left text-xl font-semibold text-zinc-900 hover:bg-zinc-50 rounded px-1 -mx-1 w-full truncate"
            >
              {task?.titulo ?? titleEdit}
            </button>
          )}
        </div>
        <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-zinc-100 text-zinc-500" aria-label="Fechar">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Coluna principal 60% */}
        <div className="flex-1 min-w-0 flex flex-col overflow-y-auto shadow-[4px_0_12px_-8px_rgba(0,0,0,0.12)]" style={{ width: '60%' }}>
          <div className="p-6 space-y-6">
            {!isCreate && (
              <>
                {blockedBy && (
                  <div className="rounded-lg bg-amber-50 border-0 shadow-inner shadow-amber-900/5 px-4 py-3 text-amber-800 text-sm">
                    Esta tarefa está bloqueada. Aguardando: <strong>{blockedBy}</strong>
                  </div>
                )}

                <div>
                  <p className="text-xs font-medium text-zinc-500 uppercase mb-2">Status</p>
                  <div className="flex gap-1 flex-wrap">
                    {STATUS_STEPS.map((s, i) => {
                      const active = task?.status === s.key;
                      const locked = i > statusIndex;
                      return (
                        <button
                          key={s.key}
                          type="button"
                          onClick={() => !locked && patchStatus(s.key)}
                          className={clsx(
                            'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                            active && 'bg-zinc-900 text-white',
                            !active && !locked && 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200',
                            locked && 'bg-zinc-50 text-zinc-400 cursor-not-allowed'
                          )}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-zinc-500 uppercase mb-2">Descrição</p>
                  {/* TODO: Trocar por editor rico (ex.: TipTap) com suporte a markdown */}
                  <textarea
                    value={descEdit}
                    onChange={(e) => setDescEdit(e.target.value)}
                    onBlur={() => { if (descEdit !== (task?.descricao ?? '')) patchTask({ descricao: descEdit }); }}
                    placeholder="Descreva a tarefa..."
                    rows={4}
                    className={clsx(DesignTokens.form.controlSm, 'text-sm resize-y')}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-zinc-500 uppercase">Checklist</p>
                    <span className="text-xs text-zinc-500">{checklistDone}/{checklist.length} concluídos</span>
                  </div>
                  <ProgressBar value={checklistDone} max={checklist.length || 1} className="mb-2" />
                  <ul className="space-y-1.5 mb-2">
                    {checklist.map((c, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={c.done}
                          onChange={() => toggleChecklistItem(i)}
                          className="h-4 w-4 rounded border-0 text-zinc-900 accent-zinc-900"
                        />
                        <span className={clsx('text-sm', c.done && 'line-through text-zinc-500')}>{c.label}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newChecklistItem}
                      onChange={(e) => setNewChecklistItem(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addChecklistItem())}
                      placeholder="Novo item"
                      className={clsx(DesignTokens.form.controlInline, 'text-sm py-1.5')}
                    />
                    <button type="button" onClick={addChecklistItem} className="px-3 py-1.5 rounded-lg bg-zinc-100 text-zinc-700 text-sm font-medium hover:bg-zinc-200">
                      + Item
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-zinc-500 uppercase mb-2">Subtarefas</p>
                  <ul className="space-y-2">
                    {(task?.subtarefas ?? []).map((st) => (
                      <li key={st.id} className="flex items-center gap-2 text-sm">
                        <span className="font-medium text-zinc-900">{st.titulo}</span>
                        <Badge variant="neutral">{st.status}</Badge>
                        {st.responsavel?.name && <span className="text-zinc-500">{st.responsavel.name}</span>}
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="mt-2 text-sm text-zinc-600 hover:text-zinc-900">
                    + Subtarefa
                  </button>
                </div>

                <div>
                  <p className="text-xs font-medium text-zinc-500 uppercase mb-2">Comentários</p>
                  <ul className="space-y-3 mb-4">
                    {(task?.comentarios ?? []).map((c) => (
                      <li key={c.id} className="flex gap-3">
                        <Avatar
                          size="sm"
                          src={(c.autor as { picture?: string | null } | undefined)?.picture}
                          initials={c.autor?.name?.slice(0, 2).toUpperCase() ?? '?'}
                          alt={c.autor?.name ?? ''}
                        />
                        <div>
                          <p className="text-sm text-zinc-800">{c.conteudo}</p>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            {c.autor?.name} · {formatDistanceToNow(new Date(c.criadoEm), { addSuffix: true, locale: ptBR })}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), sendComment())}
                      placeholder="Escreva um comentário..."
                      className={clsx(DesignTokens.form.controlInline, 'text-sm')}
                    />
                    <button type="button" onClick={sendComment} className="px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800">
                      Enviar
                    </button>
                  </div>
                </div>
              </>
            )}

            {isCreate && (
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Título *</label>
                  <input
                    type="text"
                    value={titleEdit}
                    onChange={(e) => setTitleEdit(e.target.value)}
                    className={clsx(DesignTokens.form.controlSm)}
                    placeholder="Nome da tarefa"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Responsável</label>
                  <select
                    value={createForm.responsavelId}
                    onChange={(e) => setCreateForm((p) => ({ ...p, responsavelId: e.target.value }))}
                    className={clsx(DesignTokens.form.controlSm)}
                  >
                    <option value="">Nenhum</option>
                    {members.map((m) => (
                      <option key={m.userId} value={m.userId}>{m.user?.name ?? m.userId}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Marco</label>
                  <select
                    value={createForm.milestoneId}
                    onChange={(e) => setCreateForm((p) => ({ ...p, milestoneId: e.target.value }))}
                    className={clsx(DesignTokens.form.controlSm)}
                  >
                    <option value="">Nenhum</option>
                    {milestones.map((m) => (
                      <option key={m.id} value={m.id}>{m.nome}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Prazo</label>
                  <input
                    type="date"
                    value={createForm.prazo}
                    onChange={(e) => setCreateForm((p) => ({ ...p, prazo: e.target.value }))}
                    className={clsx(DesignTokens.form.controlSm)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Prioridade</label>
                  <select
                    value={createForm.prioridade}
                    onChange={(e) => setCreateForm((p) => ({ ...p, prioridade: e.target.value as 'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA' }))}
                    className={clsx(DesignTokens.form.controlSm)}
                  >
                    {PRIORIDADES.map((p) => (
                      <option key={p.key} value={p.key}>{p.label}</option>
                    ))}
                  </select>
                </div>
                <button type="submit" disabled={saving} className="w-full py-2.5 rounded-lg bg-zinc-900 text-white font-medium hover:bg-zinc-800 disabled:opacity-50">
                  {saving ? 'Criando...' : 'Criar tarefa'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Painel lateral 40% - só em modo edição */}
        {!isCreate && task && (
          <div className="w-[40%] flex-shrink-0 overflow-y-auto bg-zinc-50/50 p-6 space-y-6">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Responsável</label>
              <select
                value={task.responsavelId ?? ''}
                onChange={(e) => patchTask({ responsavelId: e.target.value || null })}
                className={clsx(DesignTokens.form.controlSm, 'text-sm')}
              >
                <option value="">Nenhum</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>{m.user?.name ?? m.userId}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={clsx('block text-sm font-medium mb-1', !task.revisadoPorId && task.status === 'EM_ANDAMENTO' && 'text-red-600')}>
                Revisado por
              </label>
              <select
                value={task.revisadoPorId ?? ''}
                onChange={(e) => patchTask({ revisadoPorId: e.target.value || null })}
                className={clsx(DesignTokens.form.controlSm, 'text-sm')}
              >
                <option value="">Nenhum</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>{m.user?.name ?? m.userId}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Especialidade requerida</label>
              <select
                value={task.especialidadeRequerida ?? ''}
                onChange={(e) => patchTask({ especialidadeRequerida: e.target.value || null })}
                className={clsx(DesignTokens.form.controlSm, 'text-sm')}
              >
                <option value="">Nenhuma</option>
                {ESPECIALIDADES.map((e) => (
                  <option key={e} value={e}>{e}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Prioridade</label>
              <select
                value={task.prioridade ?? 'MEDIA'}
                onChange={(e) => patchTask({ prioridade: e.target.value })}
                className={clsx(DesignTokens.form.controlSm, 'text-sm')}
              >
                {PRIORIDADES.map((p) => (
                  <option key={p.key} value={p.key}>{p.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Marco</label>
              <select
                value={task.milestoneId ?? ''}
                onChange={(e) => patchTask({ milestoneId: e.target.value || null })}
                className={clsx(DesignTokens.form.controlSm, 'text-sm')}
              >
                <option value="">Nenhum</option>
                {milestones.filter((m) => m.status !== 'BLOQUEADO').map((m) => (
                  <option key={m.id} value={m.id}>{m.nome}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Data de início</label>
              <input
                type="date"
                value={task.dataInicio ? (task.dataInicio as string).slice(0, 10) : ''}
                onChange={(e) => patchTask({ dataInicio: e.target.value || null })}
                className={clsx(DesignTokens.form.controlSm, 'text-sm')}
              />
            </div>
            <div>
              <label className={clsx('block text-sm font-medium mb-1', task.prazo && task.status !== 'CONCLUIDA' && (parseDateSafe(task.prazo) ?? new Date()) < new Date() && 'text-red-600')}>
                Prazo
              </label>
              <input
                type="date"
                value={task.prazo ? (task.prazo as string).slice(0, 10) : ''}
                onChange={(e) => patchTask({ prazo: e.target.value || null })}
                className={clsx(
                  DesignTokens.form.controlSm,
                  'text-sm',
                  task.prazo && task.status !== 'CONCLUIDA' && (parseDateSafe(task.prazo) ?? new Date()) < new Date() && 'bg-red-50 focus:ring-red-200/80'
                )}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Estimativa (h)</label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={task.estimativaHoras ?? ''}
                onChange={(e) => patchTask({ estimativaHoras: e.target.value ? Number(e.target.value) : null })}
                className={clsx(DesignTokens.form.controlSm, 'text-sm')}
              />
              <span className="text-xs text-zinc-500 ml-1">h</span>
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-700 mb-2">Timer</p>
              {timerStartedAt ? (
                <button
                  type="button"
                  onClick={handleTimerStop}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700"
                >
                  <Square className="h-4 w-4" /> Parar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleTimerStart}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
                >
                  <Play className="h-4 w-4" /> Iniciar
                </button>
              )}
              {task.horasRealizadas != null && task.horasRealizadas > 0 && (
                <p className="text-xs text-zinc-500 mt-1">{task.horasRealizadas.toFixed(1)} h realizadas</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Tags</label>
              <div className="flex flex-wrap gap-1.5">
                {(task.tags ?? []).map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-200 text-zinc-800 text-xs">
                    {tag}
                    <button type="button" onClick={() => patchTask({ tags: (task.tags ?? []).filter((t) => t !== tag) })} className="hover:text-red-600">×</button>
                  </span>
                ))}
                <input
                  type="text"
                  placeholder="+ tag"
                  className={clsx('w-20 rounded-lg border-0 bg-zinc-100 px-2 py-0.5 text-xs focus:bg-white focus:ring-2 focus:ring-zinc-300/70')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const v = (e.target as HTMLInputElement).value.trim();
                      if (v) patchTask({ tags: [...(task.tags ?? []), v] });
                      (e.target as HTMLInputElement).value = '';
                    }
                  }}
                />
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-700 mb-2">Depende de</p>
              <ul className="space-y-1">
                {(task.dependencias ?? []).map((d) => (
                  <li key={d.dependeDeId} className="flex items-center justify-between gap-2 text-sm">
                    <span>{d.dependeDe?.titulo ?? d.dependeDeId}</span>
                    <button type="button" onClick={() => tasksService.removeDependency(taskId!, d.dependeDeId).then(fetchTask)} className="text-red-600 hover:underline">
                      Remover
                    </button>
                  </li>
                ))}
              </ul>
              <select
                className={clsx('mt-2 w-full', DesignTokens.form.controlSm, 'text-sm')}
                value=""
                onChange={(e) => {
                  const depId = e.target.value;
                  if (!depId) return;
                  tasksService.addDependency(taskId!, depId).then((res) => {
                    const data = (res.data as { data?: TaskFull })?.data;
                    if (data) setTask((prev) => (prev ? { ...prev, dependencias: data.dependencias } : prev));
                    e.target.value = '';
                  }).catch((err) => toast.error(err?.response?.data?.message ?? 'Erro (dependência circular?)'));
                }}
              >
                <option value="">Adicionar dependência...</option>
                {tasks.filter((t) => t.id !== taskId && !(task.dependencias ?? []).some((d) => d.dependeDeId === t.id)).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.titulo} {t.status !== 'CONCLUIDA' ? '(não concluída)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>
    </>
  );

  return (
    <Modal open onClose={onClose}>
      <div className="flex flex-col flex-1 min-h-0 bg-white" style={{ minHeight: '60vh' }}>
        {loading ? (
          <div className="flex items-center justify-center flex-1 p-8">
            <div className="animate-pulse text-zinc-400">Carregando...</div>
          </div>
        ) : (
          modalContent
        )}
      </div>
    </Modal>
  );
}
