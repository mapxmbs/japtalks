import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { CalendarClock, CheckCircle2, LayoutList, Loader2, Send, User, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { DesignTokens } from '@japhub/shared';
import {
  japdailyApi,
  type OrgBoardData,
  type OrgBoardDetailData,
  type OrgCardDelegationData,
} from '../../../services/japdailyApi';
import { getUser } from '@japhub/shared';

function DelegationRow({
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

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-zinc-800 truncate">{title}</p>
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
          {d.extensionStatus === 'PENDING' && (
            <p className="text-xs text-amber-700 mt-1 font-medium">
              Prorrogação solicitada
              {d.extensionRequestedDue && ` → ${new Date(d.extensionRequestedDue).toLocaleString('pt-BR')}`}
            </p>
          )}
        </div>
        {mode === 'incoming' && d.assigneeUserId === me && d.status === 'PENDING' && (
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
          d.status === 'PENDING' && (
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
      {extOpen && mode === 'incoming' && (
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

function OutgoingDelegateModal({
  assignee,
  allBoards,
  onClose,
  onDone,
}: {
  assignee: { id: string; name: string; email: string };
  allBoards: OrgBoardData[];
  onClose: () => void;
  onDone: () => void;
}) {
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
    let cancelled = false;
    void japdailyApi
      .getOrganizerBoard(srcBoardId)
      .then(b => {
        if (!cancelled) setSrcBoardDetail(b);
      })
      .catch(() => {
        if (!cancelled) setSrcBoardDetail(null);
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
    let cancelled = false;
    void japdailyApi
      .getOrganizerBoard(tgtBoardId)
      .then(b => {
        if (!cancelled) setTgtBoardDetail(b);
      })
      .catch(() => {
        if (!cancelled) setTgtBoardDetail(null);
      });
    return () => {
      cancelled = true;
    };
  }, [tgtBoardId]);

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
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-zinc-200"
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
          {srcBoardDetail && (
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
          {tgtBoardDetail && (
            <div>
              <label className="text-[10px] font-semibold text-zinc-600 block mb-1">Lista no quadro de destino</label>
              <select value={tgtListId} onChange={e => setTgtListId(e.target.value)} className={inputBase}>
                <option value="">Selecione…</option>
                {tgtBoardDetail.lists.map(l => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="text-[10px] font-semibold text-zinc-600 block mb-1">Prazo (opcional)</label>
            <input type="date" value={due} onChange={e => setDue(e.target.value)} className={inputBase} />
          </div>

          <button
            type="button"
            disabled={loading || targetBoardCandidates.length === 0}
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
  const [incoming, setIncoming] = useState<OrgCardDelegationData[] | null>(null);
  const [outgoing, setOutgoing] = useState<OrgCardDelegationData[] | null>(null);
  const [allBoards, setAllBoards] = useState<OrgBoardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [delegateAssignee, setDelegateAssignee] = useState<{ id: string; name: string; email: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [inc, out, boards] = await Promise.all([
        japdailyApi.getDelegationsIncoming(),
        japdailyApi.getDelegationsOutgoing(),
        japdailyApi.getOrganizerBoards().catch(() => [] as OrgBoardData[]),
      ]);
      setIncoming(inc);
      setOutgoing(out);
      setAllBoards(boards);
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
    const map = new Map<string, OrgCardDelegationData[]>();
    for (const d of list) {
      const k = d.assignedByUserId;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(d);
    }
    return Array.from(map.entries()).map(([userId, delegations]) => ({
      userId,
      delegations: delegations.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)),
    }));
  }, [incoming]);

  const outgoingGroups = useMemo(() => {
    const list = outgoing ?? [];
    const map = new Map<string, OrgCardDelegationData[]>();
    for (const d of list) {
      const k = d.assigneeUserId;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(d);
    }
    return Array.from(map.entries()).map(([userId, delegations]) => ({
      userId,
      delegations: delegations.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)),
    }));
  }, [outgoing]);

  const inc = incoming ?? [];
  const out = outgoing ?? [];

  const goToOrganizer = () => setSearchParams({ section: 'organizer' });

  if (loading) {
    return (
      <section className="mb-8" aria-busy="true">
        <div className="mb-4">
          <div className="h-5 w-48 rounded bg-zinc-200 animate-pulse mb-2" />
          <div className="h-3 w-full max-w-md rounded bg-zinc-100 animate-pulse" />
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="h-64 rounded-2xl border border-zinc-200 bg-zinc-50 animate-pulse" />
          <div className="h-64 rounded-2xl border border-zinc-200 bg-zinc-50 animate-pulse" />
        </div>
      </section>
    );
  }

  return (
    <section className="mb-8">
      {delegateAssignee && (
        <OutgoingDelegateModal
          assignee={delegateAssignee}
          allBoards={allBoards}
          onClose={() => setDelegateAssignee(null)}
          onDone={load}
        />
      )}

      <header className="mb-4">
        <div className="flex items-center gap-2 text-zinc-900">
          <LayoutList className="h-5 w-5 text-zinc-500 shrink-0" aria-hidden />
          <h2 className={clsx(DesignTokens.typography.sectionTitle, 'text-base !font-bold')}>
            Delegações (quadros)
          </h2>
        </div>
        <p className="text-xs text-zinc-500 mt-1 max-w-2xl">
          Listas fixas em Minhas listas: o que <span className="font-medium text-zinc-600">outros pediram para você</span> em outros quadros e o que{' '}
          <span className="font-medium text-zinc-600">você delegou</span> para outras pessoas.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 xl:items-start">
        {/* Lista 1 — Atribuídos a mim */}
        <div className="flex min-h-[220px] min-w-0 flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div className="h-2 shrink-0 bg-emerald-400" aria-hidden />
          <div className="border-b border-zinc-100 bg-zinc-50/90 px-4 py-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-900">
              <User className="h-4 w-4 text-emerald-700 shrink-0" />
              Atribuídos a mim
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Agrupado por solicitante · cards espelho em quadros onde você é o responsável
            </p>
          </div>
          <div className="max-h-[min(520px,55vh)] flex-1 overflow-y-auto p-3 space-y-3">
            {inc.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/80 px-4 py-8 text-center">
                <p className="text-sm text-zinc-600">Nenhuma tarefa pendente de outros quadros.</p>
                <p className="text-xs text-zinc-400 mt-2">
                  Quando alguém delegar um card para o seu quadro, aparece aqui.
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
                        <DelegationRow
                          key={d.id}
                          d={d}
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
        <div className="flex min-h-[220px] min-w-0 flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div className="h-2 shrink-0 bg-indigo-400" aria-hidden />
          <div className="border-b border-zinc-100 bg-zinc-50/90 px-4 py-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-900">
                  <Send className="h-4 w-4 text-indigo-700 shrink-0" />
                  Minhas atribuições
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Agrupado por destinatário · o que você delegou para outros quadros
                </p>
              </div>
              <button
                type="button"
                onClick={goToOrganizer}
                className="shrink-0 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-indigo-800 hover:bg-indigo-50"
              >
                Abrir Quadros
              </button>
            </div>
          </div>
          <div className="max-h-[min(520px,55vh)] flex-1 overflow-y-auto p-3 space-y-3">
            {out.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/80 px-4 py-8 text-center">
                <p className="text-sm text-zinc-600">Você ainda não tem delegações ativas.</p>
                <p className="text-xs text-zinc-400 mt-2">
                  Nos Quadros, abra um card e use &quot;Delegar a outro quadro&quot; para criar um card espelho.
                </p>
              </div>
            ) : (
              outgoingGroups.map(({ userId, delegations }) => {
                const first = delegations[0]!;
                return (
                  <div
                    key={userId}
                    className="rounded-xl border border-zinc-200 bg-gradient-to-b from-indigo-50/40 to-white p-3 shadow-sm"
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
                        className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        + Delegar card
                      </button>
                    </div>
                    <div className="space-y-2">
                      {delegations.map(d => (
                        <DelegationRow
                          key={d.id}
                          d={d}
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
