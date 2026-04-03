import { useCallback, useEffect, useState } from 'react';
import clsx from 'clsx';
import { CalendarClock, CheckCircle2, ChevronRight, Loader2, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { DesignTokens } from '@japhub/shared';
import { japdailyApi, type OrgCardDelegationData } from '../../../services/japdailyApi';
import { getUser } from '@japhub/shared';

function DelegationRow({
  d,
  mode,
  onChanged,
}: {
  d: OrgCardDelegationData;
  mode: 'incoming' | 'outgoing';
  onChanged: () => void;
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
              <>
                De <span className="font-medium text-zinc-600">{originBoard}</span> · atribuído por{' '}
                <span className="font-medium">{d.assignedBy.name}</span>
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

/**
 * Bloco em Minhas listas: tarefas delegadas por terceiros e atribuídas a mim.
 */
export function OrgDelegationsHub() {
  const [incoming, setIncoming] = useState<OrgCardDelegationData[] | null>(null);
  const [outgoing, setOutgoing] = useState<OrgCardDelegationData[] | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [inc, out] = await Promise.all([japdailyApi.getDelegationsIncoming(), japdailyApi.getDelegationsOutgoing()]);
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

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-zinc-500 py-4">
        <Loader2 className="h-4 w-4 animate-spin" /> Carregando delegações…
      </div>
    );
  }

  const inc = incoming ?? [];
  const out = outgoing ?? [];

  if (inc.length === 0 && out.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6 mb-8">
      {inc.length > 0 && (
        <section>
          <h3 className={clsx(DesignTokens.typography.sectionTitle, 'text-sm mb-2 flex items-center gap-2')}>
            <User className="h-4 w-4 text-zinc-500" />
            Tarefas atribuídas a mim (outros quadros)
          </h3>
          <p className="text-xs text-zinc-500 mb-3">
            Itens delegados ao seu quadro para você executar. Ao concluir, o card original também é marcado.
          </p>
          <div className="space-y-2">
            {inc.map(d => (
              <DelegationRow key={d.id} d={d} mode="incoming" onChanged={load} />
            ))}
          </div>
        </section>
      )}
      {out.length > 0 && (
        <section>
          <h3 className={clsx(DesignTokens.typography.sectionTitle, 'text-sm mb-2 flex items-center gap-2')}>
            <ChevronRight className="h-4 w-4 text-zinc-500" />
            Tarefas atribuídas a terceiros
          </h3>
          <p className="text-xs text-zinc-500 mb-3">Acompanhamento do que você delegou a outros quadros.</p>
          <div className="space-y-2">
            {out.map(d => (
              <DelegationRow key={d.id} d={d} mode="outgoing" onChanged={load} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
