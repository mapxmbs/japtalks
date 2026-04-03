import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Loader2,
  MessageSquare,
  Paperclip,
  Send,
  Trash2,
  User,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  japdailyApi,
  type OrgBoardData,
  type OrgBoardDetailData,
  type OrgCardDelegationData,
  type OrgChecklistItemAssignmentHubData,
  type OrgChecklistItemAttachmentData,
  type OrgChecklistItemCommentData,
  type OrgDelegationHubRow,
} from '../../../services/japdailyApi';
import { getUser } from '@japhub/shared';

/** Mesmas opções do Kanban pessoal — cores persistidas em localStorage */
const DELEGATION_LIST_COLORS = [
  { key: 'slate', label: 'Cinza', header: 'bg-zinc-200', text: 'text-zinc-800', hex: '#d1d5db' },
  { key: 'red', label: 'Vermelho', header: 'bg-red-200', text: 'text-zinc-800', hex: '#fecaca' },
  { key: 'orange', label: 'Laranja', header: 'bg-orange-200', text: 'text-zinc-800', hex: '#fed7aa' },
  { key: 'amber', label: 'Âmbar', header: 'bg-amber-200', text: 'text-zinc-800', hex: '#fde68a' },
  { key: 'green', label: 'Verde', header: 'bg-emerald-200', text: 'text-zinc-800', hex: '#bbf7d0' },
  { key: 'teal', label: 'Teal', header: 'bg-teal-200', text: 'text-zinc-800', hex: '#a5f3fc' },
  { key: 'blue', label: 'Azul', header: 'bg-blue-200', text: 'text-zinc-800', hex: '#bfdbfe' },
  { key: 'indigo', label: 'Índigo', header: 'bg-indigo-200', text: 'text-zinc-800', hex: '#c7d2fe' },
  { key: 'purple', label: 'Roxo', header: 'bg-purple-200', text: 'text-zinc-800', hex: '#e9d5ff' },
  { key: 'pink', label: 'Rosa', header: 'bg-pink-200', text: 'text-zinc-800', hex: '#fbcfe8' },
] as const;

function getDelegationListColorCfg(key: string) {
  return DELEGATION_LIST_COLORS.find(c => c.key === key) ?? DELEGATION_LIST_COLORS[4]!;
}

/** Ordenação: última atividade (conclusão / atualização) primeiro */
function delegationHubSortTime(row: OrgDelegationHubRow): number {
  const t = row.completedAt ?? row.updatedAt ?? row.createdAt;
  return +new Date(t);
}

const DELEGATION_HUB_COLORS_KEY = 'japdaily-delegation-hub-list-colors';

type StoredDelegationColors = { incoming: string; outgoing: string };

const DEFAULT_DELEGATION_COLORS: StoredDelegationColors = { incoming: 'green', outgoing: 'indigo' };

function loadDelegationListColors(): StoredDelegationColors {
  try {
    const raw = localStorage.getItem(DELEGATION_HUB_COLORS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<StoredDelegationColors>;
      return {
        incoming: typeof p.incoming === 'string' ? p.incoming : DEFAULT_DELEGATION_COLORS.incoming,
        outgoing: typeof p.outgoing === 'string' ? p.outgoing : DEFAULT_DELEGATION_COLORS.outgoing,
      };
    }
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_DELEGATION_COLORS };
}

function saveDelegationListColors(c: StoredDelegationColors) {
  try {
    localStorage.setItem(DELEGATION_HUB_COLORS_KEY, JSON.stringify(c));
  } catch {
    /* ignore */
  }
}

function ListColorSwatches({ value, onChange, labelledBy }: { value: string; onChange: (key: string) => void; labelledBy: string }) {
  return (
    <div className="flex flex-wrap gap-1 justify-end content-start max-w-[7.5rem]" role="group" aria-labelledby={labelledBy}>
      {DELEGATION_LIST_COLORS.map(c => (
        <button
          key={c.key}
          type="button"
          title={c.label}
          onClick={() => onChange(c.key)}
          className={clsx(
            'h-3.5 w-3.5 rounded-full border shrink-0 transition-transform',
            value === c.key ? 'ring-2 ring-zinc-700 ring-offset-1 scale-110' : 'border-zinc-400/60 hover:scale-110',
          )}
          style={{ backgroundColor: c.hex }}
        />
      ))}
    </div>
  );
}

function CardDelegationRow({
  d,
  mode,
  onChanged,
  incomingGrouped,
  outgoingGrouped,
}: {
  d: OrgCardDelegationData;
  mode: 'incoming' | 'outgoing';
  onChanged: () => void;
  incomingGrouped?: boolean;
  outgoingGrouped?: boolean;
}) {
  const me = getUser()?.id;
  const [loading, setLoading] = useState(false);
  const [extOpen, setExtOpen] = useState(false);
  const [extDate, setExtDate] = useState('');
  const [extNote, setExtNote] = useState('');

  const complete = async () => {
    if (!window.confirm('Marcar esta tarefa delegada como concluída? O card original também será concluído.')) return;
    setLoading(true);
    try {
      await japdailyApi.completeDelegation(d.id);
      toast.success('Concluído.');
      onChanged();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Erro ao concluir.');
    } finally {
      setLoading(false);
    }
  };

  const requestExt = async () => {
    if (!extDate) {
      toast.error('Informe a nova data desejada.');
      return;
    }
    setLoading(true);
    try {
      await japdailyApi.requestDelegationExtension(d.id, {
        extensionRequestedDue: new Date(extDate).toISOString(),
        extensionNote: extNote || null,
      });
      toast.success('Solicitação enviada ao responsável pela delegação.');
      setExtOpen(false);
      onChanged();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Erro.');
    } finally {
      setLoading(false);
    }
  };

  const resolveExt = async (approve: boolean) => {
    setLoading(true);
    try {
      await japdailyApi.resolveDelegationExtension(d.id, approve);
      toast.success(approve ? 'Prazo prorrogado.' : 'Solicitação recusada.');
      onChanged();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Erro.');
    } finally {
      setLoading(false);
    }
  };

  const title = d.sourceCard?.title ?? 'Card';
  const originBoard = d.sourceCard?.list?.board?.name ?? '—';
  const isPending = d.status === 'PENDING';
  const statusLabel =
    d.status === 'DONE' ? 'Concluída' : d.status === 'CANCELLED' ? 'Cancelada' : null;

  return (
    <div
      className={clsx(
        'rounded-xl border p-3 shadow-sm',
        isPending ? 'border-zinc-200 bg-white' : 'border-zinc-100 bg-zinc-50/90 opacity-95',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-zinc-800 truncate">{title}</p>
            {statusLabel && (
              <span className="shrink-0 rounded-lg bg-zinc-200/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-700">
                {statusLabel}
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            {mode === 'incoming' ? (
              incomingGrouped ? (
                <>
                  Quadro de origem: <span className="font-medium text-zinc-600">{originBoard}</span>
                </>
              ) : (
                <>
                  De <span className="font-medium text-zinc-600">{originBoard}</span> · atribuído por{' '}
                  <span className="font-medium">{d.assignedBy.name}</span>
                </>
              )
            ) : outgoingGrouped ? (
              <>
                Para o quadro <span className="font-medium text-zinc-600">{d.targetBoard.name}</span>
              </>
            ) : (
              <>
                Para <span className="font-medium text-zinc-600">{d.targetBoard.name}</span> ·{' '}
                <span className="font-medium">{d.assignee.name}</span>
              </>
            )}
          </p>
          {d.dueDate && (
            <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1">
              <CalendarClock className="h-3 w-3 shrink-0" />
              Prazo: {new Date(d.dueDate).toLocaleString('pt-BR')}
            </p>
          )}
          {d.extensionStatus === 'PENDING' && isPending && (
            <p className="text-xs text-amber-700 mt-1 font-medium">
              Prorrogação solicitada
              {d.extensionRequestedDue && ` → ${new Date(d.extensionRequestedDue).toLocaleString('pt-BR')}`}
            </p>
          )}
          {!isPending && d.completedAt && (
            <p className="text-[11px] text-zinc-500 mt-1">
              Encerrada em {new Date(d.completedAt).toLocaleString('pt-BR')}
            </p>
          )}
        </div>
        {mode === 'incoming' && d.assigneeUserId === me && isPending && (
          <div className="flex flex-wrap gap-1.5 justify-end">
            <button
              type="button"
              disabled={loading}
              onClick={() => setExtOpen(!extOpen)}
              className="rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Prorrogar prazo
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={complete}
              className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
              Concluir
            </button>
          </div>
        )}
        {mode === 'outgoing' &&
          d.assignedByUserId === me &&
          d.extensionStatus === 'PENDING' &&
          isPending && (
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => resolveExt(true)}
                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Aprovar prazo
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => resolveExt(false)}
                className="rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-700"
              >
                Recusar
              </button>
            </div>
          )}
      </div>
      {extOpen && mode === 'incoming' && isPending && (
        <div className="mt-3 pt-3 border-t border-zinc-100 space-y-2">
          <input
            type="datetime-local"
            value={extDate}
            onChange={e => setExtDate(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-2 py-1.5 text-xs"
          />
          <textarea
            value={extNote}
            onChange={e => setExtNote(e.target.value)}
            placeholder="Motivo (opcional)"
            rows={2}
            className="w-full rounded-lg border border-zinc-300 px-2 py-1.5 text-xs"
          />
          <button
            type="button"
            onClick={requestExt}
            disabled={loading}
            className="text-xs font-semibold text-zinc-700 underline"
          >
            Enviar solicitação
          </button>
        </div>
      )}
    </div>
  );
}

function ChecklistItemDelegationRow({
  row,
  mode,
  onChanged,
  incomingGrouped,
  outgoingGrouped,
}: {
  row: OrgChecklistItemAssignmentHubData;
  mode: 'incoming' | 'outgoing';
  onChanged: () => void;
  incomingGrouped?: boolean;
  outgoingGrouped?: boolean;
}) {
  const me = getUser()?.id;
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [comments, setComments] = useState<OrgChecklistItemCommentData[]>(() => row.checklistItem.comments ?? []);
  const [attachments, setAttachments] = useState<OrgChecklistItemAttachmentData[]>(() => row.checklistItem.attachments ?? []);

  const cardTitle = row.checklistItem.checklist.card.title;
  const checklistTitle = row.checklistItem.checklist.title;
  const itemText = row.checklistItem.text;
  const itemId = row.checklistItem.id;
  const boardName = row.checklistItem.checklist.card.list.board.name;
  const isPending = row.status === 'PENDING';
  const statusLabel =
    row.status === 'DONE' ? 'Concluída' : row.status === 'CANCELLED' ? 'Cancelada' : null;

  const canInteract =
    (mode === 'incoming' && row.assigneeUserId === me) || (mode === 'outgoing' && row.assignedByUserId === me);

  useEffect(() => {
    setComments(row.checklistItem.comments ?? []);
    setAttachments(row.checklistItem.attachments ?? []);
  }, [row.id, row.updatedAt]);

  const complete = async () => {
    if (!window.confirm('Marcar este item de checklist como concluído?')) return;
    setLoading(true);
    try {
      await japdailyApi.updateChecklistItem(itemId, { checked: true });
      toast.success('Concluído.');
      onChanged();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Erro ao concluir.');
    } finally {
      setLoading(false);
    }
  };

  const addComment = async () => {
    const t = commentDraft.trim();
    if (!t) return;
    setLoading(true);
    try {
      const { item } = await japdailyApi.addChecklistItemComment(itemId, t);
      setComments(item.comments ?? []);
      setCommentDraft('');
      toast.success('Comentário enviado.');
      onChanged();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Erro ao comentar.');
    } finally {
      setLoading(false);
    }
  };

  const deleteComment = async (commentId: string) => {
    setLoading(true);
    try {
      await japdailyApi.deleteChecklistItemComment(commentId);
      setComments(prev => prev.filter(c => c.id !== commentId));
      toast.success('Comentário removido.');
      onChanged();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Erro ao excluir.');
    } finally {
      setLoading(false);
    }
  };

  const addAttachment = async (files: FileList | null) => {
    if (!files?.length) return;
    for (const file of Array.from(files)) {
      const reader = new FileReader();
      reader.onload = async ev => {
        if (!ev.target?.result) return;
        try {
          const { item } = await japdailyApi.addChecklistItemAttachment(
            itemId,
            file.name,
            ev.target.result as string,
            file.size,
          );
          setAttachments(item.attachments ?? []);
          toast.success(`Anexo: ${file.name}`);
          onChanged();
        } catch {
          toast.error('Erro ao anexar arquivo.');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const deleteAttachment = async (attachmentId: string) => {
    setLoading(true);
    try {
      await japdailyApi.deleteChecklistItemAttachment(attachmentId);
      setAttachments(prev => prev.filter(a => a.id !== attachmentId));
      toast.success('Anexo removido.');
      onChanged();
    } catch {
      toast.error('Erro ao excluir anexo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={clsx(
        'rounded-xl border p-3 shadow-sm',
        isPending ? 'border-zinc-200 bg-white' : 'border-zinc-100 bg-zinc-50/90 opacity-95',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mt-0.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">Item de checklist</p>
            {statusLabel && (
              <span className="shrink-0 rounded-lg bg-zinc-200/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-700">
                {statusLabel}
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-zinc-800 truncate mt-0.5">{itemText}</p>
          <p className="text-xs text-zinc-500 mt-0.5">
            Card: <span className="font-medium text-zinc-700">{cardTitle}</span>
            {' · '}
            {checklistTitle}
          </p>
          <p className="text-xs text-zinc-500 mt-0.5">
            {mode === 'incoming' ? (
              incomingGrouped ? (
                <>
                  Quadro: <span className="font-medium text-zinc-600">{boardName}</span>
                </>
              ) : (
                <>
                  Quadro <span className="font-medium text-zinc-600">{boardName}</span> · atribuído por{' '}
                  <span className="font-medium">{row.assignedBy.name}</span>
                </>
              )
            ) : outgoingGrouped ? (
              <>
                Quadro <span className="font-medium text-zinc-600">{boardName}</span>
              </>
            ) : (
              <>
                Para <span className="font-medium text-zinc-600">{row.assignee.name}</span> · {boardName}
              </>
            )}
          </p>
          {!isPending && row.completedAt && (
            <p className="text-[11px] text-zinc-500 mt-1">
              Concluída em {new Date(row.completedAt).toLocaleString('pt-BR')}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 justify-end">
          {mode === 'incoming' && row.assigneeUserId === me && isPending && (
            <button
              type="button"
              disabled={loading}
              onClick={complete}
              className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
              Concluir
            </button>
          )}
          {canInteract && (
            <button
              type="button"
              onClick={() => setExpanded(e => !e)}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-50"
              title="Comentários e anexos"
            >
              <MessageSquare className="h-3 w-3" />
              Comentar / anexos
              {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      </div>

      {canInteract && expanded && (
        <div className="mt-3 space-y-3 border-t border-zinc-100 pt-3">
          <div>
            <h5 className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-zinc-500">
              <MessageSquare className="h-3 w-3" /> Comentários ({comments.length})
            </h5>
            <div className="max-h-36 space-y-1.5 overflow-y-auto">
              {comments.map(c => (
                <div key={c.id} className="rounded-lg border border-zinc-100 bg-white px-2 py-1.5 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-zinc-700">{c.user?.name ?? '—'}</span>
                    {c.userId === me && (
                      <button
                        type="button"
                        onClick={() => void deleteComment(c.id)}
                        disabled={loading}
                        className="text-zinc-400 hover:text-red-500"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 text-zinc-600">{c.text}</p>
                </div>
              ))}
            </div>
            <div className="mt-1.5 space-y-1">
              <input
                type="text"
                value={commentDraft}
                onChange={e => setCommentDraft(e.target.value)}
                onKeyDown={e => {
                  if (e.key !== 'Enter') return;
                  e.preventDefault();
                  const t = e.currentTarget.value.trim();
                  if (!t) return;
                  void addComment();
                }}
                placeholder="Escreva um comentário neste item..."
                className="w-full rounded-md border border-zinc-200 px-2 py-1.5 text-[11px]"
              />
              <p className="text-[10px] text-zinc-400">Enter para enviar</p>
            </div>
          </div>
          <div>
            <h5 className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-zinc-500">
              <Paperclip className="h-3 w-3" /> Anexos ({attachments.length})
            </h5>
            {attachments.length > 0 && (
              <ul className="mb-1.5 space-y-1">
                {attachments.map(a => (
                  <li key={a.id} className="flex items-center justify-between gap-2 text-[11px] text-zinc-700">
                    <a
                      href={a.fileUrl}
                      download={a.fileName}
                      className="truncate text-indigo-600 hover:underline"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {a.fileName}
                    </a>
                    {a.uploadedById === me && (
                      <button
                        type="button"
                        onClick={() => void deleteAttachment(a.id)}
                        disabled={loading}
                        className="shrink-0 text-zinc-400 hover:text-red-500"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-zinc-300 px-2 py-1.5 text-[10px] text-zinc-600 hover:border-zinc-400">
              <Paperclip className="h-3 w-3" /> Anexar arquivo
              <input type="file" className="hidden" onChange={e => void addAttachment(e.target.files)} />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

function HubDelegationRow({
  row,
  mode,
  onChanged,
  incomingGrouped,
  outgoingGrouped,
}: {
  row: OrgDelegationHubRow;
  mode: 'incoming' | 'outgoing';
  onChanged: () => void;
  incomingGrouped?: boolean;
  outgoingGrouped?: boolean;
}) {
  if (row.kind === 'CHECKLIST_ITEM') {
    return (
      <ChecklistItemDelegationRow
        row={row}
        mode={mode}
        onChanged={onChanged}
        incomingGrouped={incomingGrouped}
        outgoingGrouped={outgoingGrouped}
      />
    );
  }
  const { kind: _k, ...d } = row;
  return (
    <CardDelegationRow
      d={d}
      mode={mode}
      onChanged={onChanged}
      incomingGrouped={incomingGrouped}
      outgoingGrouped={outgoingGrouped}
    />
  );
}

function OutgoingDelegateModal({
  assignee,
  onClose,
  onDone,
}: {
  assignee: { id: string; name: string; email: string };
  onClose: () => void;
  onDone: () => void;
}) {
  const [allBoards, setAllBoards] = useState<OrgBoardData[]>([]);
  useEffect(() => {
    let cancelled = false;
    void japdailyApi
      .getOrganizerBoards()
      .then(b => {
        if (!cancelled) setAllBoards(b);
      })
      .catch(() => {
        if (!cancelled) setAllBoards([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const targetBoardCandidates = useMemo(
    () => allBoards.filter(b => b.members?.some(m => m.userId === assignee.id)),
    [allBoards, assignee.id],
  );

  const [srcBoardId, setSrcBoardId] = useState('');
  const [tgtBoardId, setTgtBoardId] = useState('');
  const [srcBoardDetail, setSrcBoardDetail] = useState<OrgBoardDetailData | null>(null);
  const [tgtBoardDetail, setTgtBoardDetail] = useState<OrgBoardDetailData | null>(null);
  const [srcListId, setSrcListId] = useState('');
  const [srcCardId, setSrcCardId] = useState('');
  const [tgtListId, setTgtListId] = useState('');
  const [due, setDue] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!srcBoardId) {
      setSrcBoardDetail(null);
      setSrcListId('');
      setSrcCardId('');
      return;
    }
    setSrcListId('');
    setSrcCardId('');
    setSrcBoardDetail(null);
    const id = srcBoardId;
    let cancelled = false;
    void japdailyApi
      .getOrganizerBoard(id)
      .then(b => {
        if (cancelled) return;
        if (b.id !== id) return;
        setSrcBoardDetail(b);
      })
      .catch(() => {
        if (cancelled) return;
        setSrcBoardDetail(null);
      });
    return () => {
      cancelled = true;
    };
  }, [srcBoardId]);

  useEffect(() => {
    if (!tgtBoardId) {
      setTgtBoardDetail(null);
      setTgtListId('');
      return;
    }
    setTgtListId('');
    setTgtBoardDetail(null);
    const id = tgtBoardId;
    let cancelled = false;
    void japdailyApi
      .getOrganizerBoard(id)
      .then(b => {
        if (cancelled) return;
        if (b.id !== id) return;
        setTgtBoardDetail(b);
      })
      .catch(() => {
        if (cancelled) return;
        setTgtBoardDetail(null);
      });
    return () => {
      cancelled = true;
    };
  }, [tgtBoardId]);

  useEffect(() => {
    if (!srcBoardDetail?.lists?.length) return;
    const ids = new Set(srcBoardDetail.lists.map(l => l.id));
    if (srcListId && !ids.has(srcListId)) setSrcListId('');
  }, [srcBoardDetail, srcListId]);

  useEffect(() => {
    if (!tgtBoardDetail?.lists?.length) return;
    const ids = new Set(tgtBoardDetail.lists.map(l => l.id));
    if (tgtListId && !ids.has(tgtListId)) setTgtListId('');
  }, [tgtBoardDetail, tgtListId]);

  const srcCards = useMemo(() => {
    const list = srcBoardDetail?.lists?.find(l => l.id === srcListId);
    return list?.cards ?? [];
  }, [srcBoardDetail, srcListId]);

  const inputBase = 'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-[13px] text-zinc-900 outline-none focus:ring-2 focus:ring-zinc-300';

  const submit = async () => {
    if (!srcCardId || !tgtBoardId || !tgtListId) {
      toast.error('Selecione o card de origem, o quadro de destino e a lista de destino.');
      return;
    }
    setLoading(true);
    try {
      await japdailyApi.delegateCard(srcCardId, {
        targetBoardId: tgtBoardId,
        targetListId: tgtListId,
        assigneeUserId: assignee.id,
        dueDate: due ? new Date(due + 'T12:00:00').toISOString() : null,
      });
      toast.success('Delegação criada.');
      onDone();
      onClose();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Erro ao delegar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/50 p-3 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative my-4 w-full max-w-lg max-h-[min(90vh,720px)] overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xl sm:p-6"
        onClick={e => e.stopPropagation()}
      >
        <button type="button" onClick={onClose} className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600">
          <X className="h-5 w-5" />
        </button>
        <h3 className="text-lg font-bold text-zinc-900 pr-8">Nova delegação</h3>
        <p className="text-xs text-zinc-500 mt-1 mb-4">
          Responsável: <span className="font-semibold text-zinc-700">{assignee.name}</span> · {assignee.email}
        </p>

        <div className="space-y-3 text-[13px]">
          <div>
            <label className="text-[10px] font-semibold text-zinc-600 block mb-1">Quadro do card de origem</label>
            <select
              value={srcBoardId}
              onChange={e => {
                setSrcBoardId(e.target.value);
                setSrcListId('');
                setSrcCardId('');
              }}
              className={inputBase}
            >
              <option value="">Selecione…</option>
              {allBoards.map(b => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          {srcBoardId && !srcBoardDetail && (
            <p className="text-[11px] text-zinc-500">Carregando quadro de origem…</p>
          )}
          {srcBoardDetail && srcBoardDetail.id === srcBoardId && (
            <>
              <div>
                <label className="text-[10px] font-semibold text-zinc-600 block mb-1">Lista (origem)</label>
                <select
                  value={srcListId}
                  onChange={e => {
                    setSrcListId(e.target.value);
                    setSrcCardId('');
                  }}
                  className={inputBase}
                >
                  <option value="">Selecione…</option>
                  {srcBoardDetail.lists.map(l => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-semibold text-zinc-600 block mb-1">Card a delegar</label>
                <select value={srcCardId} onChange={e => setSrcCardId(e.target.value)} className={inputBase}>
                  <option value="">Selecione…</option>
                  {srcCards
                    .filter(c => !c.delegationAsSource && !c.delegationAsMirror)
                    .map(c => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                </select>
              </div>
            </>
          )}

          <div>
            <label className="text-[10px] font-semibold text-zinc-600 block mb-1">Quadro de destino (onde fica o espelho)</label>
            <select
              value={tgtBoardId}
              onChange={e => {
                setTgtBoardId(e.target.value);
                setTgtListId('');
              }}
              className={inputBase}
            >
              <option value="">Selecione…</option>
              {targetBoardCandidates.map(b => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            {targetBoardCandidates.length === 0 && (
              <p className="text-[11px] text-amber-700 mt-1">
                {assignee.name} precisa ser membro de um quadro para receber o card espelho. Adicione-o a um quadro primeiro.
              </p>
            )}
          </div>
          {tgtBoardId && !tgtBoardDetail && (
            <p className="text-[11px] text-zinc-500">Carregando listas do quadro de destino…</p>
          )}
          {tgtBoardDetail && tgtBoardDetail.id === tgtBoardId && (
            <div>
              <label className="text-[10px] font-semibold text-zinc-600 block mb-1">Lista no quadro de destino</label>
              {tgtBoardDetail.lists.length === 0 ? (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                  Este quadro não tem listas. Crie uma coluna no Kanban desse quadro antes de delegar.
                </p>
              ) : (
                <select value={tgtListId} onChange={e => setTgtListId(e.target.value)} className={inputBase}>
                  <option value="">Selecione…</option>
                  {tgtBoardDetail.lists.map(l => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div>
            <label className="text-[10px] font-semibold text-zinc-600 block mb-1">Prazo (opcional)</label>
            <input type="date" value={due} onChange={e => setDue(e.target.value)} className={inputBase} />
          </div>

          <button
            type="button"
            disabled={
              loading ||
              targetBoardCandidates.length === 0 ||
              !srcCardId ||
              !tgtBoardId ||
              !tgtListId ||
              !tgtBoardDetail?.lists?.length
            }
            onClick={() => void submit()}
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Criando…' : 'Criar delegação'}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Bloco em Minhas listas: tarefas delegadas por terceiros e atribuídas a mim.
 */
export function OrgDelegationsHub() {
  const [, setSearchParams] = useSearchParams();
  const [listColors, setListColors] = useState<StoredDelegationColors>(() => loadDelegationListColors());
  const [incoming, setIncoming] = useState<OrgDelegationHubRow[] | null>(null);
  const [outgoing, setOutgoing] = useState<OrgDelegationHubRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [delegateAssignee, setDelegateAssignee] = useState<{ id: string; name: string; email: string } | null>(null);

  const setIncomingListColor = useCallback((key: string) => {
    setListColors(prev => {
      const next = { ...prev, incoming: key };
      saveDelegationListColors(next);
      return next;
    });
  }, []);

  const setOutgoingListColor = useCallback((key: string) => {
    setListColors(prev => {
      const next = { ...prev, outgoing: key };
      saveDelegationListColors(next);
      return next;
    });
  }, []);

  const incColorCfg = useMemo(() => getDelegationListColorCfg(listColors.incoming), [listColors.incoming]);
  const outColorCfg = useMemo(() => getDelegationListColorCfg(listColors.outgoing), [listColors.outgoing]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [inc, out] = await Promise.all([
        japdailyApi.getDelegationsIncoming(),
        japdailyApi.getDelegationsOutgoing(),
      ]);
      setIncoming(inc);
      setOutgoing(out);
    } catch {
      setIncoming([]);
      setOutgoing([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const incomingGroups = useMemo(() => {
    const list = incoming ?? [];
    const map = new Map<string, OrgDelegationHubRow[]>();
    for (const d of list) {
      const k = d.assignedByUserId;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(d);
    }
    return Array.from(map.entries()).map(([userId, delegations]) => ({
      userId,
      delegations: delegations.sort((a, b) => delegationHubSortTime(b) - delegationHubSortTime(a)),
    }));
  }, [incoming]);

  const outgoingGroups = useMemo(() => {
    const list = outgoing ?? [];
    const map = new Map<string, OrgDelegationHubRow[]>();
    for (const d of list) {
      const k = d.assigneeUserId;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(d);
    }
    return Array.from(map.entries()).map(([userId, delegations]) => ({
      userId,
      delegations: delegations.sort((a, b) => delegationHubSortTime(b) - delegationHubSortTime(a)),
    }));
  }, [outgoing]);

  const inc = incoming ?? [];
  const out = outgoing ?? [];

  const goToOrganizer = () => setSearchParams({ section: 'organizer' });

  if (loading) {
    return (
      <section className="mb-5" aria-busy="true">
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          <div className="h-52 rounded-2xl border border-zinc-200 bg-zinc-50 animate-pulse" />
          <div className="h-52 rounded-2xl border border-zinc-200 bg-zinc-50 animate-pulse" />
        </div>
      </section>
    );
  }

  return (
    <section className="mb-5">
      {delegateAssignee && (
        <OutgoingDelegateModal
          assignee={delegateAssignee}
          onClose={() => setDelegateAssignee(null)}
          onDone={load}
        />
      )}

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2 xl:items-start">
        {/* Lista 1 — Atribuídos a mim */}
        <div className="flex min-h-[200px] min-w-0 flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div
            className={clsx(
              'px-3 py-2 flex flex-col gap-1.5 border-b border-black/5',
              incColorCfg.header,
              incColorCfg.text,
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h3 className="flex items-center gap-1.5 text-[13px] font-bold tracking-wide">
                  <User className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden />
                  Atribuídos a mim
                </h3>
                <p className="text-[10px] opacity-85 leading-tight mt-0.5">
                  Por solicitante · pendentes e histórico (até 120 registros recentes)
                </p>
              </div>
              <div className="shrink-0 pt-0.5">
                <p id="delegation-incoming-color-label" className="sr-only">
                  Cor da lista Atribuídos a mim
                </p>
                <ListColorSwatches
                  labelledBy="delegation-incoming-color-label"
                  value={listColors.incoming}
                  onChange={setIncomingListColor}
                />
              </div>
            </div>
          </div>
          <div className="max-h-[min(480px,50vh)] flex-1 overflow-y-auto p-2.5 space-y-2.5 bg-white">
            {inc.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/80 px-3 py-6 text-center">
                <p className="text-[13px] text-zinc-600">Nenhuma atribuição recebida ainda.</p>
                <p className="text-[11px] text-zinc-400 mt-1.5 leading-snug">
                  Quando alguém delegar um card ou atribuir um item de checklist a você, aparece aqui — inclusive após
                  concluir (histórico).
                </p>
              </div>
            ) : (
              incomingGroups.map(({ userId, delegations }) => {
                const first = delegations[0]!;
                return (
                  <div
                    key={userId}
                    className="rounded-xl border border-zinc-200 bg-gradient-to-b from-zinc-50/90 to-white p-3 shadow-sm"
                  >
                    <div className="mb-2 pb-2 border-b border-zinc-100">
                      <p className="text-sm font-bold text-zinc-900">{first.assignedBy.name}</p>
                      <p className="text-xs text-zinc-500 break-all">{first.assignedBy.email}</p>
                    </div>
                    <div className="space-y-2">
                      {delegations.map(d => (
                        <HubDelegationRow
                          key={d.kind === 'CARD' ? d.id : `ci-${d.id}`}
                          row={d}
                          mode="incoming"
                          onChanged={load}
                          incomingGrouped
                        />
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Lista 2 — Minhas atribuições */}
        <div className="flex min-h-[200px] min-w-0 flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div
            className={clsx(
              'px-3 py-2 flex flex-col gap-1.5 border-b border-black/5',
              outColorCfg.header,
              outColorCfg.text,
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1.5">
              <div className="min-w-0 flex-1">
                <h3 className="flex items-center gap-1.5 text-[13px] font-bold tracking-wide">
                  <Send className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden />
                  Minhas atribuições
                </h3>
                <p className="text-[10px] opacity-85 leading-tight mt-0.5">
                  Por destinatário · pendentes e histórico (até 120 registros recentes)
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={goToOrganizer}
                  className="rounded-lg border border-zinc-600/20 bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-zinc-900 shadow-sm hover:bg-white"
                >
                  Abrir Quadros
                </button>
                <p id="delegation-outgoing-color-label" className="sr-only">
                  Cor da lista Minhas atribuições
                </p>
                <ListColorSwatches
                  labelledBy="delegation-outgoing-color-label"
                  value={listColors.outgoing}
                  onChange={setOutgoingListColor}
                />
              </div>
            </div>
          </div>
          <div className="max-h-[min(480px,50vh)] flex-1 overflow-y-auto p-2.5 space-y-2.5 bg-white">
            {out.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/80 px-3 py-6 text-center">
                <p className="text-[13px] text-zinc-600">Você ainda não delegou nada por aqui.</p>
                <p className="text-[11px] text-zinc-400 mt-1.5 leading-snug">
                  Delegações de card e itens de checklist atribuídos a outros aparecem aqui — também depois de
                  concluídos.
                </p>
              </div>
            ) : (
              outgoingGroups.map(({ userId, delegations }) => {
                const first = delegations[0]!;
                return (
                  <div
                    key={userId}
                    className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-2.5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-2 pb-2 border-b border-zinc-100">
                      <div>
                        <p className="text-sm font-bold text-zinc-900">{first.assignee.name}</p>
                        <p className="text-xs text-zinc-500 break-all">{first.assignee.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDelegateAssignee({
                            id: first.assignee.id,
                            name: first.assignee.name,
                            email: first.assignee.email,
                          })
                        }
                        className="shrink-0 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-zinc-800"
                      >
                        + Delegar card
                      </button>
                    </div>
                    <div className="space-y-2">
                      {delegations.map(d => (
                        <HubDelegationRow
                          key={d.kind === 'CARD' ? d.id : `ci-${d.id}`}
                          row={d}
                          mode="outgoing"
                          onChanged={load}
                          outgoingGrouped
                        />
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
