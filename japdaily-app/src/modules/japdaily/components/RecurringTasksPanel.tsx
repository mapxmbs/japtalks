import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import axios from 'axios';
import { DesignTokens, PageToolbar, getUser } from '@japhub/shared';
import toast from 'react-hot-toast';
import { LayoutDashboard, Loader2, Pencil, Plus, Power, Repeat, Trash2, User, X } from 'lucide-react';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayToolbarIconClass } from '../../jappay/jappayUi';
import { LoadingView } from '../../../components/ui/LoadingView';
import {
  japdailyApi,
  type OrganizerRecurringChecklistTemplateData,
  type OrgBoardData,
  type OrgBoardDetailData,
  type RecurringSchedulePayload,
} from '../../../services/japdailyApi';

const WEEKDAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

type RecurringApiErrorBody = {
  message?: string;
  hint?: string;
  code?: string;
  details?: unknown;
  error?: string;
};

function apiErrorMessage(e: unknown): string {
  if (axios.isAxiosError(e)) {
    const data = e.response?.data as RecurringApiErrorBody | undefined;
    const lines: string[] = [];
    if (data?.code) lines.push(`Código: ${data.code}`);
    if (data?.message) lines.push(data.message);
    if (data?.hint) lines.push(data.hint);
    if (data?.error && data.error !== data.message) lines.push(String(data.error));
    if (data?.details != null) {
      try {
        const d =
          typeof data.details === 'string'
            ? data.details
            : JSON.stringify(data.details, null, 2);
        if (d && d !== '{}' && d !== 'null') lines.push(d);
      } catch {
        lines.push(String(data.details));
      }
    }
    if (lines.length) return lines.join('\n\n');
    if (e.response?.status === 503) {
      return (
        'Serviço indisponível (503). Provável tabela de tarefas recorrentes não criada neste banco.\n\n' +
        'Aplique a migração (cd backend && npx prisma migrate deploy) ou cole prisma/sql/japdaily_recurring_checklist_templates_safe.sql no SQL Editor do Supabase.'
      );
    }
    return e.message;
  }
  return e instanceof Error ? e.message : String(e);
}

function toastApiError(e: unknown) {
  const msg = apiErrorMessage(e);
  toast.error(msg, { duration: msg.length > 200 ? 14_000 : 7000 });
}

function scheduleSummary(s: RecurringSchedulePayload): string {
  switch (s.kind) {
    case 'DAILY':
      return 'Todo dia';
    case 'WEEKLY':
      return `${s.weekdays.length}× na semana (${s.weekdays.map((d) => WEEKDAY_LABELS[d]).join(', ')})`;
    case 'MONTHLY_ONCE':
      return `Todo mês no dia ${s.dayOfMonth}`;
    case 'MONTHLY_DATES':
      return `${s.daysOfMonth.length}× no mês (dias ${s.daysOfMonth.join(', ')})`;
    case 'YEARLY_DATES':
      return `${s.dates.length}× no ano (${s.dates.map((x) => `${String(x.day).padStart(2, '0')}/${x.month}`).join(', ')})`;
    default:
      return '—';
  }
}

function useNav() {
  const [, setSearchParams] = useSearchParams();
  return (section: string, extra?: Record<string, string>) =>
    setSearchParams({ section, ...extra }, { replace: false });
}

type ScheduleFormKind = RecurringSchedulePayload['kind'];

export function RecurringTasksPanel() {
  const nav = useNav();
  const [rows, setRows] = useState<OrganizerRecurringChecklistTemplateData[]>([]);
  const [loading, setLoading] = useState(true);
  const [boards, setBoards] = useState<OrgBoardData[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<OrganizerRecurringChecklistTemplateData | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const settled = await Promise.allSettled([
        japdailyApi.getRecurringChecklistTemplates(),
        japdailyApi.getOrganizerBoards(),
      ]);
      const [templatesRes, boardsRes] = settled;
      if (templatesRes.status === 'fulfilled') {
        setRows(templatesRes.value);
      } else {
        setRows([]);
        toastApiError(templatesRes.reason);
      }
      if (boardsRes.status === 'fulfilled') {
        setBoards(boardsRes.value);
      } else {
        setBoards([]);
        toastApiError(boardsRes.reason);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (r: OrganizerRecurringChecklistTemplateData) => {
    setEditing(r);
    setModalOpen(true);
  };

  const toggleActive = async (r: OrganizerRecurringChecklistTemplateData) => {
    try {
      await japdailyApi.updateRecurringChecklistTemplate(r.id, { isActive: !r.isActive });
      toast.success(r.isActive ? 'Regra desativada.' : 'Regra ativada.');
      void load();
    } catch (e: unknown) {
      toastApiError(e);
    }
  };

  const remove = async (r: OrganizerRecurringChecklistTemplateData) => {
    if (!window.confirm(`Excluir a regra "${r.title}"?`)) return;
    try {
      await japdailyApi.deleteRecurringChecklistTemplate(r.id);
      toast.success('Excluída.');
      void load();
    } catch (e: unknown) {
      toastApiError(e);
    }
  };

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          leadingSlot={
            <div className="flex items-center gap-2 min-w-0 pr-2">
              <Repeat className="h-5 w-5 text-japhub-gray-dark shrink-0" strokeWidth={2} />
              <span className="font-sans text-sm font-semibold text-japhub-gray-dark truncate">Tarefas recorrentes</span>
            </div>
          }
          rightActions={
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => nav('organizer')}
                className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
              >
                <LayoutDashboard className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Quadros</span>
              </button>
              <button
                type="button"
                onClick={openCreate}
                className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillActive, 'hover:bg-zinc-800')}
              >
                <Plus className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Nova regra</span>
              </button>
            </div>
          }
        />
      }
      notice={
        <p className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium max-w-3xl')}>
          Itens que entram no checklist <strong>Tarefas recorrentes</strong> quando a pessoa indicada criar um card na
          lista (por padrão, você). Gestores do quadro/setor ou administradores podem definir regras para outros membros.
          Cards antigos não são alterados.
        </p>
      }
    >
      {loading ? (
        <LoadingView inline />
      ) : rows.length === 0 ? (
        <div
          className={clsx(
            DesignTokens.japhub.card.baseBordered,
            'p-10 text-center text-japhub-gray-medium text-sm',
          )}
        >
          <Repeat className="h-10 w-10 mx-auto mb-3 opacity-40" />
          Nenhuma regra ainda. Use &quot;Nova regra&quot; para vincular um nome e um período a um quadro e lista.
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((r) => (
            <div
              key={r.id}
              className={clsx(
                DesignTokens.japhub.card.baseBordered,
                'p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between',
                !r.isActive && 'opacity-60',
              )}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Repeat className="h-4 w-4 text-japhub-gray-medium shrink-0" />
                  <span className="font-semibold text-japhub-gray-dark truncate">{r.title}</span>
                  {!r.isActive && (
                    <span className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full bg-zinc-200 text-zinc-600">
                      Inativa
                    </span>
                  )}
                </div>
                <p className="text-xs text-japhub-gray-medium mt-1">
                  {r.board.name} → {r.list.name}
                </p>
                <p className="text-xs text-japhub-gray-medium mt-0.5">{scheduleSummary(r.schedule)}</p>
                {r.user?.name && (
                  <p className="text-xs text-japhub-gray-medium mt-0.5 flex items-center gap-1">
                    <User className="h-3 w-3 shrink-0" />
                    Quem cria o card: <span className="font-medium text-japhub-gray-dark">{r.user.name}</span>
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(r)}
                  className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive, 'text-xs')}
                  title="Editar"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void toggleActive(r)}
                  className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive, 'text-xs')}
                  title={r.isActive ? 'Desativar' : 'Ativar'}
                >
                  <Power className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void remove(r)}
                  className={clsx(DesignTokens.projectTab.pill, 'text-xs text-red-600 hover:bg-red-50')}
                  title="Excluir"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <RecurringRuleModal
          key={editing?.id ?? 'create'}
          boards={boards}
          initial={editing}
          onClose={() => setModalOpen(false)}
          onSaved={() => {
            setModalOpen(false);
            void load();
          }}
          saving={saving}
          setSaving={setSaving}
        />
      )}
    </JappayPageScaffold>
  );
}

function RecurringRuleModal({
  boards,
  initial,
  onClose,
  onSaved,
  saving,
  setSaving,
}: {
  boards: OrgBoardData[];
  initial: OrganizerRecurringChecklistTemplateData | null;
  onClose: () => void;
  onSaved: () => void;
  saving: boolean;
  setSaving: (v: boolean) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [boardId, setBoardId] = useState(initial?.boardId ?? boards[0]?.id ?? '');
  const [boardDetail, setBoardDetail] = useState<OrgBoardDetailData | null>(null);
  const [listId, setListId] = useState(initial?.listId ?? '');
  const [kind, setKind] = useState<ScheduleFormKind>(initial?.schedule.kind ?? 'DAILY');

  const [weekdays, setWeekdays] = useState<number[]>(
    initial?.schedule.kind === 'WEEKLY' ? [...initial.schedule.weekdays] : [1, 3, 5],
  );
  const [dayOfMonth, setDayOfMonth] = useState(
    initial?.schedule.kind === 'MONTHLY_ONCE' ? initial.schedule.dayOfMonth : 1,
  );
  const [daysOfMonthStr, setDaysOfMonthStr] = useState(
    initial?.schedule.kind === 'MONTHLY_DATES' ? initial.schedule.daysOfMonth.join(',') : '1,15',
  );
  const [yearlyDates, setYearlyDates] = useState<{ month: number; day: number }[]>(
    initial?.schedule.kind === 'YEARLY_DATES' ? [...initial.schedule.dates] : [{ month: 1, day: 1 }],
  );
  const [listsLoading, setListsLoading] = useState(false);
  const [ownerUserId, setOwnerUserId] = useState(initial?.userId ?? getUser()?.id ?? '');

  useEffect(() => {
    if (!boardId) {
      setBoardDetail(null);
      setListsLoading(false);
      return;
    }
    let cancelled = false;
    setListsLoading(true);
    void japdailyApi
      .getOrganizerBoard(boardId)
      .then((d) => {
        if (!cancelled) setBoardDetail(d);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setBoardDetail(null);
          toastApiError(e);
        }
      })
      .finally(() => {
        if (!cancelled) setListsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [boardId]);

  useEffect(() => {
    if (!initial && boardDetail?.lists?.length && !listId) {
      setListId(boardDetail.lists[0]!.id);
    }
  }, [boardDetail, initial, listId]);

  const canAssignOthers = useMemo(() => {
    const u = getUser();
    if (!u || !boardDetail) return false;
    if (u.role === 'admin') return true;
    if (boardDetail.area?.managerId === u.id) return true;
    const me = boardDetail.members?.find((m) => m.userId === u.id);
    return me?.role === 'ADMIN';
  }, [boardDetail]);

  useEffect(() => {
    const u = getUser();
    if (!u) return;
    if (!canAssignOthers) {
      setOwnerUserId(u.id);
      return;
    }
    if (!boardDetail?.members?.length) return;
    setOwnerUserId((prev: string) => {
      if (prev && boardDetail.members.some((m) => m.userId === prev)) return prev;
      return boardDetail.members.some((m) => m.userId === u.id) ? u.id : boardDetail.members[0]!.userId;
    });
  }, [boardDetail, canAssignOthers]);

  const lists = boardDetail?.lists ?? [];

  const listPlaceholder = (() => {
    if (!boardId) return 'Selecione um quadro primeiro';
    if (listsLoading) return 'Carregando listas…';
    if (!lists.length) return 'Nenhuma lista neste quadro';
    return 'Selecione…';
  })();

  const buildSchedule = (): RecurringSchedulePayload | null => {
    switch (kind) {
      case 'DAILY':
        return { kind: 'DAILY' };
      case 'WEEKLY': {
        if (weekdays.length < 1) {
          toast.error('Selecione pelo menos um dia da semana.');
          return null;
        }
        return { kind: 'WEEKLY', weekdays: [...weekdays].sort((a, b) => a - b) };
      }
      case 'MONTHLY_ONCE':
        return { kind: 'MONTHLY_ONCE', dayOfMonth: Math.min(31, Math.max(1, dayOfMonth)) };
      case 'MONTHLY_DATES': {
        const parts = daysOfMonthStr
          .split(/[\s,;]+/)
          .map((x) => parseInt(x.trim(), 10))
          .filter((n) => !Number.isNaN(n) && n >= 1 && n <= 31);
        const uniq = [...new Set(parts)];
        if (uniq.length < 1) {
          toast.error('Informe pelo menos um dia do mês (1–31).');
          return null;
        }
        return { kind: 'MONTHLY_DATES', daysOfMonth: uniq.sort((a, b) => a - b) };
      }
      case 'YEARLY_DATES': {
        const valid = yearlyDates.filter((d) => d.month >= 1 && d.month <= 12 && d.day >= 1 && d.day <= 31);
        if (valid.length < 1) {
          toast.error('Adicione pelo menos uma data no ano.');
          return null;
        }
        return { kind: 'YEARLY_DATES', dates: valid };
      }
      default:
        return null;
    }
  };

  const submit = async () => {
    if (!title.trim()) {
      toast.error('Informe o nome da tarefa.');
      return;
    }
    if (!boardId || !listId) {
      toast.error('Selecione quadro e lista.');
      return;
    }
    const schedule = buildSchedule();
    if (!schedule) return;

    setSaving(true);
    try {
      const ownerPayload = canAssignOthers ? { ownerUserId } : {};
      if (initial) {
        await japdailyApi.updateRecurringChecklistTemplate(initial.id, {
          boardId,
          listId,
          title: title.trim(),
          schedule,
          ...ownerPayload,
        });
        toast.success('Regra atualizada.');
      } else {
        await japdailyApi.createRecurringChecklistTemplate({
          boardId,
          listId,
          title: title.trim(),
          schedule,
          ...ownerPayload,
        });
        toast.success('Regra criada.');
      }
      onSaved();
    } catch (e: unknown) {
      toastApiError(e);
    } finally {
      setSaving(false);
    }
  };

  const toggleWeekday = (d: number) => {
    setWeekdays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort((a, b) => a - b)));
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/40" role="dialog" aria-modal>
      <div className={clsx(DesignTokens.japhub.card.baseBordered, 'w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 shadow-xl')}>
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <h2 className={clsx(DesignTokens.typography.sectionTitle, 'text-japhub-gray-dark')}>
              {initial ? 'Editar regra' : 'Nova regra'}
            </h2>
            <p className="text-xs text-japhub-gray-medium mt-1">Nome e onde inserir os itens ao criar cards.</p>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-zinc-100" aria-label="Fechar">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">Nome do item</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={clsx(DesignTokens.japhub.form.control, 'w-full')}
              placeholder="Ex.: Conferir métricas"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">Quadro</label>
              <select
                value={boardId}
                onChange={(e) => {
                  setBoardId(e.target.value);
                  setListId('');
                }}
                className={clsx(DesignTokens.japhub.form.control, 'w-full')}
              >
                <option value="">Selecione…</option>
                {boards.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              {boards.length === 0 && (
                <p className="text-[11px] text-japhub-gray-medium mt-1">Nenhum quadro disponível. Participe de um quadro em Quadros ou peça acesso a um gestor.</p>
              )}
            </div>
            <div>
              <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">Lista</label>
              <select
                value={listId}
                onChange={(e) => setListId(e.target.value)}
                disabled={!boardId || listsLoading || lists.length === 0}
                className={clsx(DesignTokens.japhub.form.control, 'w-full')}
              >
                <option value="">{listPlaceholder}</option>
                {lists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {boardId && boardDetail && (
            <div>
              <label className="text-xs font-medium text-japhub-gray-medium mb-1 block flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 shrink-0" />
                {canAssignOthers
                  ? 'A regra vale quando este membro criar o card na lista'
                  : 'Quem cria o card (regra pessoal)'}
              </label>
              {canAssignOthers ? (
                <select
                  value={ownerUserId}
                  onChange={(e) => setOwnerUserId(e.target.value)}
                  className={clsx(DesignTokens.japhub.form.control, 'w-full')}
                  disabled={!boardDetail.members?.length}
                >
                  {boardDetail.members.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.user.name}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-xs text-japhub-gray-medium rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2">
                  Somente para você. Gestores do quadro/setor ou administradores podem criar regras para outros membros.
                </p>
              )}
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">Período</label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as ScheduleFormKind)}
              className={clsx(DesignTokens.japhub.form.control, 'w-full')}
            >
              <option value="DAILY">Todo dia</option>
              <option value="WEEKLY">Dias da semana (quantas vezes quiser)</option>
              <option value="MONTHLY_ONCE">Uma vez por mês (dia fixo)</option>
              <option value="MONTHLY_DATES">Várias vezes no mês (dias específicos)</option>
              <option value="YEARLY_DATES">Várias vezes no ano (datas)</option>
            </select>
          </div>

          {kind === 'WEEKLY' && (
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAY_LABELS.map((label, d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleWeekday(d)}
                  className={clsx(
                    'text-xs px-2 py-1.5 rounded-lg border transition-colors',
                    weekdays.includes(d)
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-white text-japhub-gray-medium border-zinc-200 hover:border-zinc-300',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {kind === 'MONTHLY_ONCE' && (
            <div>
              <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">Dia do mês (1–31)</label>
              <input
                type="number"
                min={1}
                max={31}
                value={dayOfMonth}
                onChange={(e) => setDayOfMonth(parseInt(e.target.value, 10) || 1)}
                className={clsx(DesignTokens.japhub.form.control, 'w-full sm:w-32')}
              />
            </div>
          )}

          {kind === 'MONTHLY_DATES' && (
            <div>
              <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">Dias do mês (separados por vírgula)</label>
              <input
                type="text"
                value={daysOfMonthStr}
                onChange={(e) => setDaysOfMonthStr(e.target.value)}
                placeholder="1, 10, 20"
                className={clsx(DesignTokens.japhub.form.control, 'w-full')}
              />
            </div>
          )}

          {kind === 'YEARLY_DATES' && (
            <div className="space-y-2">
              {yearlyDates.map((row, idx) => (
                <div key={idx} className="flex flex-wrap gap-2 items-center">
                  <select
                    value={row.month}
                    onChange={(e) => {
                      const m = parseInt(e.target.value, 10);
                      setYearlyDates((prev) => prev.map((r, i) => (i === idx ? { ...r, month: m } : r)));
                    }}
                    className={clsx(DesignTokens.japhub.form.control, 'text-sm')}
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs text-japhub-gray-medium">/</span>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={row.day}
                    onChange={(e) => {
                      const day = parseInt(e.target.value, 10) || 1;
                      setYearlyDates((prev) => prev.map((r, i) => (i === idx ? { ...r, day } : r)));
                    }}
                    className={clsx(DesignTokens.japhub.form.control, 'w-20 text-sm')}
                  />
                  <button
                    type="button"
                    className="text-xs text-red-600"
                    onClick={() => setYearlyDates((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    Remover
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="text-xs text-japhub-gray-dark font-medium"
                onClick={() => setYearlyDates((prev) => [...prev, { month: 1, day: 1 }])}
              >
                + Adicionar data
              </button>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-zinc-200">
          <button
            type="button"
            onClick={onClose}
            className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={saving}
            className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillActive, 'hover:bg-zinc-800 disabled:opacity-50')}
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin inline mr-1" />
                Salvando…
              </>
            ) : (
              'Salvar'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
