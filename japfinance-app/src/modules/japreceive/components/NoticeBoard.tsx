import { useState, useEffect, useCallback, useMemo, forwardRef, useImperativeHandle, type Ref } from 'react';
import {
  Plus,
  Pin,
  Trash2,
  Bell,
  Clock,
  ChevronRight,
  Pencil,
  Megaphone,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import clsx from 'clsx';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import {
  jappayToolbarIconClass,
  jappayMetricGrid3,
  jappaySurfaceCard,
  jappaySurfaceCardHeader,
  jappayNestedListRow,
} from '../../jappay/jappayUi';
import { LoadingView } from '../../../components/ui/LoadingView';
import { japreceiveApi, type JapReceiveAvisoItem } from '../../../services/japreceive/japreceiveApi';

/** Fallback ilustrativo (API vazia ou erro) — IDs `demo-avisos-*` são editáveis só no estado local. */
const MOCK_AVISOS: JapReceiveAvisoItem[] = [
  {
    id: 'demo-avisos-1',
    title: 'Atualização da régua D+5',
    content:
      'A partir de segunda-feira, os envios da régua D+5 passam a incluir lembrete por WhatsApp além do e-mail. Cobradores devem priorizar retorno de clientes que abriram o link nos últimos 7 dias.',
    author: 'Admin Financeiro',
    date: '2026-03-30T09:00:00.000Z',
    pinned: true,
  },
  {
    id: 'demo-avisos-2',
    title: 'Fechamento mensal — março',
    content:
      'Prazo para conferência de baixas manuais: 05/04 até 18h. Dúvidas abrir chamado no canal #cobranca-japura.',
    author: 'Coordenação',
    date: '2026-03-28T14:30:00.000Z',
    pinned: true,
  },
  {
    id: 'demo-avisos-3',
    title: 'Integração Solute / CobCloud',
    content:
      'Consultas de títulos e ocorrências estão disponíveis na aba Solute para perfis admin. Em homologação, use filtros com cautela.',
    author: 'TI JAPHub',
    date: '2026-03-25T11:15:00.000Z',
    pinned: false,
  },
  {
    id: 'demo-avisos-4',
    title: 'Meta de ligações — abril',
    content: 'Meta mínima de contatos ativos: 20 por cobrador/dia útil. Relatório de aderência sai toda sexta às 17h.',
    author: 'RH + Operações',
    date: '2026-03-22T08:45:00.000Z',
    pinned: false,
  },
];

function isDemoAvisoId(id: string): boolean {
  return id.startsWith('demo-avisos-');
}

const FIELD =
  'h-9 w-full rounded-lg border border-japhub-gray-medium/20 bg-white px-3 text-sm text-japhub-black placeholder:text-japhub-gray-medium/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20';
const FIELD_AREA =
  'min-h-[88px] w-full resize-y rounded-lg border border-japhub-gray-medium/20 bg-white px-3 py-2 text-sm text-japhub-black placeholder:text-japhub-gray-medium/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20';

type NoticeCardProps = {
  notice: JapReceiveAvisoItem;
  variant: 'admin' | 'user';
  saving: boolean;
  onEdit?: () => void;
  onPin?: () => void;
  onDelete?: () => void;
};

function NoticeCard({ notice, variant, saving, onEdit, onPin, onDelete }: NoticeCardProps) {
  const pinned = notice.pinned;
  return (
    <article
      className={clsx(
        jappayNestedListRow,
        'group relative p-3 sm:p-3.5',
        'border-l-[3px]',
        pinned
          ? 'border-l-amber-500 bg-gradient-to-br from-amber-50/90 to-white'
          : 'border-l-violet-400/80 bg-white hover:border-l-violet-500/90'
      )}
    >
      <div className="flex gap-2.5">
        <div
          className={clsx(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
            pinned ? 'bg-amber-100 text-amber-800' : 'bg-violet-100 text-violet-800'
          )}
        >
          {pinned ? <Pin className="h-3.5 w-3.5" strokeWidth={2} /> : <Bell className="h-3.5 w-3.5" strokeWidth={2} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold leading-snug text-japhub-black line-clamp-2">{notice.title}</h3>
            {variant === 'admin' && (
              <div className="flex shrink-0 gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={onEdit}
                  disabled={saving}
                  className="rounded-md p-1.5 text-japhub-gray-medium hover:bg-japhub-gray-light hover:text-japhub-black disabled:opacity-40"
                  title="Editar"
                >
                  <Pencil className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={onPin}
                  disabled={saving}
                  className={clsx(
                    'rounded-md p-1.5 disabled:opacity-40',
                    pinned ? 'bg-amber-100 text-amber-900 hover:bg-amber-200' : 'text-japhub-gray-medium hover:bg-japhub-gray-light'
                  )}
                  title={pinned ? 'Desafixar' : 'Fixar'}
                >
                  <Pin className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  disabled={saving}
                  className="rounded-md p-1.5 text-error-600 hover:bg-error-50 disabled:opacity-40"
                  title="Excluir"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              </div>
            )}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-japhub-gray-medium line-clamp-4 whitespace-pre-wrap">
            {notice.content}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-japhub-gray-medium">
            <span className="inline-flex items-center gap-1 rounded-md bg-japhub-gray-light/80 px-1.5 py-0.5 font-medium text-japhub-gray-dark">
              <UserRound className="h-3 w-3 opacity-70" strokeWidth={2} />
              {notice.author}
            </span>
            <span className="tabular-nums text-japhub-gray-medium/90">
              {new Date(notice.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

export interface NoticeBoardRef {
  openAdd: () => void;
}

interface NoticeBoardProps {
  mode?: 'admin' | 'user';
  onClose?: () => void;
  embedded?: boolean;
  parentSearch?: string;
}

export const NoticeBoard = forwardRef(function NoticeBoard(
  { mode = 'admin', onClose, embedded = false, parentSearch }: NoticeBoardProps,
  ref: Ref<NoticeBoardRef>,
) {
  const [notices, setNotices] = useState<JapReceiveAvisoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddingNotice, setIsAddingNotice] = useState(false);
  const [newNotice, setNewNotice] = useState({ title: '', content: '' });
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const effectiveSearch = embedded ? (parentSearch ?? '') : search;

  useImperativeHandle(ref, () => ({
    openAdd: () => { setEditingId(null); setNewNotice({ title: '', content: '' }); setIsAddingNotice(true); },
  }), []);

  const fetchNotices = useCallback(async () => {
    setLoading(true);
    try {
      const list = await japreceiveApi.getAvisos();
      setNotices(list.length === 0 ? MOCK_AVISOS : list);
    } catch {
      setNotices(MOCK_AVISOS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  const handleAddNotice = async () => {
    if (!newNotice.title.trim() || !newNotice.content.trim() || saving) return;
    const title = newNotice.title.trim();
    const content = newNotice.content.trim();
    if (editingId && isDemoAvisoId(editingId)) {
      setNotices((prev) =>
        prev.map((n) => (n.id === editingId ? { ...n, title, content } : n))
      );
      setNewNotice({ title: '', content: '' });
      setIsAddingNotice(false);
      setEditingId(null);
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await japreceiveApi.patchAviso(editingId, { title, content });
      } else {
        await japreceiveApi.postAviso({ title, content });
      }
      setNewNotice({ title: '', content: '' });
      setIsAddingNotice(false);
      setEditingId(null);
      await fetchNotices();
    } catch {
      // erro já tratado pelo interceptor
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (notice: JapReceiveAvisoItem) => {
    setEditingId(notice.id);
    setNewNotice({ title: notice.title, content: notice.content });
    setIsAddingNotice(true);
  };

  const togglePin = async (id: string) => {
    const notice = notices.find((n) => n.id === id);
    if (!notice || saving) return;
    if (isDemoAvisoId(id)) {
      setNotices((prev) => prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));
      return;
    }
    setSaving(true);
    try {
      await japreceiveApi.patchAviso(id, { pinned: !notice.pinned });
      await fetchNotices();
    } catch {
      // erro já tratado pelo interceptor
    } finally {
      setSaving(false);
    }
  };

  const deleteNotice = async (id: string) => {
    if (saving) return;
    if (isDemoAvisoId(id)) {
      setNotices((prev) => prev.filter((n) => n.id !== id));
      return;
    }
    setSaving(true);
    try {
      await japreceiveApi.deleteAviso(id);
      await fetchNotices();
    } catch {
      // erro já tratado pelo interceptor
    } finally {
      setSaving(false);
    }
  };

  const sortedNotices = useMemo(() =>
    [...notices].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return 0;
    }), [notices]
  );

  const filteredNotices = useMemo(() => {
    if (!effectiveSearch.trim()) return sortedNotices;
    const q = effectiveSearch.toLowerCase();
    return sortedNotices.filter((n) =>
      n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
    );
  }, [sortedNotices, effectiveSearch]);

  const avisoStats = useMemo(() => {
    const pinned = notices.filter((n) => n.pinned).length;
    const lastMs =
      notices.length > 0 ? Math.max(...notices.map((n) => new Date(n.date).getTime())) : 0;
    return {
      total: notices.length,
      pinned,
      lastLabel: lastMs > 0 ? new Date(lastMs).toLocaleDateString('pt-BR') : '—',
    };
  }, [notices]);

  const hasDemoData = useMemo(() => notices.some((n) => isDemoAvisoId(n.id)), [notices]);

  const lastUpdateDate = notices.length > 0
    ? new Date(Math.max(...notices.map((n) => new Date(n.date).getTime())))
    : null;
  const lastUpdateDaysAgo = lastUpdateDate
    ? Math.floor((Date.now() - lastUpdateDate.getTime()) / (24 * 60 * 60 * 1000))
    : null;

  // ---------- Modo usuário: Avisos (somente leitura) ----------
  if (mode === 'user') {
    return (
      <JappayPageScaffold
        toolbar={
          <PageToolbar
            searchPlaceholder="Buscar avisos..."
            searchValue={search}
            onSearchChange={setSearch}
            rightActions={
              onClose ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-shrink-0 h-10 inline-flex items-center gap-1.5 px-3 whitespace-nowrap rounded-lg bg-white border border-zinc-200 text-japhub-gray-dark hover:border-zinc-300 text-sm font-medium transition-colors"
                >
                  Voltar
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : undefined
            }
          />
        }
      >
        {!loading && lastUpdateDaysAgo != null && lastUpdateDaysAgo > 2 && (
          <div className="flex gap-3 rounded-xl border border-warning-200 bg-gradient-to-r from-warning-50/90 to-amber-50/50 px-4 py-3">
            <Bell className="h-5 w-5 shrink-0 text-warning-700 mt-0.5" strokeWidth={2} />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-japhub-black">Mural desatualizado</p>
              <p className="mt-1 text-xs leading-relaxed text-japhub-gray-dark">
                Faz {lastUpdateDaysAgo} dias sem novos avisos. Fale com o admin se precisar de orientação atualizada.
              </p>
            </div>
          </div>
        )}

        {loading ? (
          <div className={clsx(jappaySurfaceCard, 'p-8')}>
            <LoadingView inline />
          </div>
        ) : filteredNotices.length === 0 ? (
          <div className={clsx(jappaySurfaceCard, 'p-10 text-center')}>
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-japhub-gray-light">
              <Bell className="h-5 w-5 text-japhub-gray-medium" strokeWidth={1.5} />
            </div>
            <p className="text-sm text-japhub-gray-medium">
              {notices.length === 0 ? 'Nenhum aviso publicado ainda.' : 'Nenhum aviso encontrado para a busca.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {filteredNotices.map((notice) => (
              <NoticeCard key={notice.id} notice={notice} variant="user" saving={false} />
            ))}
          </div>
        )}
      </JappayPageScaffold>
    );
  }

  const adminKpiSection = (
    <section className={jappayMetricGrid3}>
      <div className="flex items-center gap-2.5 rounded-xl border border-japhub-gray-medium/15 bg-white p-2.5 shadow-sm">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-800">
          <Bell className="h-3.5 w-3.5" strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <p className="text-base font-bold tabular-nums leading-none text-japhub-black">{avisoStats.total}</p>
          <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-japhub-gray-medium">No mural</p>
        </div>
      </div>
      <div className="flex items-center gap-2.5 rounded-xl border border-japhub-gray-medium/15 bg-white p-2.5 shadow-sm">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-900">
          <Pin className="h-3.5 w-3.5" strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <p className="text-base font-bold tabular-nums leading-none text-japhub-black">{avisoStats.pinned}</p>
          <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-japhub-gray-medium">Fixados</p>
        </div>
      </div>
      <div className="flex items-center gap-2.5 rounded-xl border border-japhub-gray-medium/15 bg-white p-2.5 shadow-sm">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-800">
          <Clock className="h-3.5 w-3.5" strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <p className="text-base font-bold tabular-nums leading-none text-japhub-black">{avisoStats.lastLabel}</p>
          <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-japhub-gray-medium">Última data</p>
        </div>
      </div>
    </section>
  );

  const demoNoticeBanner = hasDemoData ? (
    <div className="flex gap-3 rounded-xl border border-info-200 bg-gradient-to-r from-info-50 via-sky-50/60 to-white px-4 py-3 shadow-sm">
      <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-info-600" strokeWidth={2} />
      <p className="text-xs leading-relaxed text-japhub-gray-dark sm:text-sm">
        <span className="font-semibold text-info-950">Modo demonstração.</span> Sem avisos na API, mostramos exemplos.
        Ao publicar de verdade, a lista sincroniza com o servidor. Nos itens demo, ações valem só nesta sessão.
      </p>
    </div>
  ) : null;

  const adminFormBlock = isAddingNotice ? (
    <div className={jappaySurfaceCard}>
      <div className={clsx(jappaySurfaceCardHeader, 'flex items-center gap-3 px-4 py-3')}>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-dark text-white shadow-sm">
          <Megaphone className="h-4 w-4" strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-japhub-gray-medium">
            {editingId ? 'Editar publicação' : 'Nova publicação'}
          </p>
          <p className="text-sm font-semibold text-japhub-black">
            {editingId ? 'Atualizar aviso do mural' : 'Comunicado para o time de cobrança'}
          </p>
        </div>
      </div>
      <div className="space-y-3 p-4 sm:p-4">
        <div>
          <label htmlFor="aviso-titulo" className="mb-1 block text-xs font-medium text-japhub-gray-medium">
            Título
          </label>
          <input
            id="aviso-titulo"
            type="text"
            value={newNotice.title}
            onChange={(e) => setNewNotice({ ...newNotice, title: e.target.value })}
            className={FIELD}
            placeholder="Ex.: Mudança na régua de envio"
            maxLength={200}
          />
        </div>
        <div>
          <label htmlFor="aviso-conteudo" className="mb-1 block text-xs font-medium text-japhub-gray-medium">
            Mensagem
          </label>
          <textarea
            id="aviso-conteudo"
            value={newNotice.content}
            onChange={(e) => setNewNotice({ ...newNotice, content: e.target.value })}
            rows={3}
            className={FIELD_AREA}
            placeholder="Texto que os cobradores verão no mural…"
          />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-japhub-gray-medium/10 pt-3">
          <button
            type="button"
            onClick={() => {
              setIsAddingNotice(false);
              setEditingId(null);
              setNewNotice({ title: '', content: '' });
            }}
            disabled={saving}
            className="h-9 rounded-lg border border-japhub-gray-medium/20 bg-white px-4 text-sm font-medium text-japhub-gray-dark hover:bg-japhub-gray-light/80 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleAddNotice}
            disabled={saving || !newNotice.title.trim() || !newNotice.content.trim()}
            className="h-9 rounded-lg bg-japhub-gray-dark px-4 text-sm font-medium text-white shadow-sm hover:bg-japhub-black disabled:opacity-50"
          >
            {saving ? 'Salvando…' : editingId ? 'Salvar alterações' : 'Publicar no mural'}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  const adminListBlock = loading ? (
    <div className={clsx(jappaySurfaceCard, 'p-8')}>
      <LoadingView inline />
    </div>
  ) : filteredNotices.length === 0 ? (
    <div className={clsx(jappaySurfaceCard, 'p-10 text-center')}>
      <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-violet-100">
        <Bell className="h-5 w-5 text-violet-700" strokeWidth={1.5} />
      </div>
      <p className="text-sm text-japhub-gray-medium">
        {notices.length === 0
          ? 'Nenhum aviso ainda. Use "Novo Aviso" na barra para publicar.'
          : 'Nenhum aviso corresponde à busca.'}
      </p>
    </div>
  ) : (
    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
      {filteredNotices.map((notice) => (
        <NoticeCard
          key={notice.id}
          notice={notice}
          variant="admin"
          saving={saving}
          onEdit={() => startEdit(notice)}
          onPin={() => togglePin(notice.id)}
          onDelete={() => deleteNotice(notice.id)}
        />
      ))}
    </div>
  );

  const adminBody = (
    <div className="space-y-3">
      {adminFormBlock}
      {adminListBlock}
    </div>
  );

  if (embedded) {
    return (
      <div className="pb-6 space-y-3">
        {adminKpiSection}
        {demoNoticeBanner}
        {adminBody}
      </div>
    );
  }

  const pillBtn = clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive);

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          searchPlaceholder="Buscar avisos..."
          searchValue={search}
          onSearchChange={setSearch}
          rightActions={
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setNewNotice({ title: '', content: '' });
                setIsAddingNotice(true);
              }}
              disabled={saving}
              className={pillBtn}
            >
              <Plus className={jappayToolbarIconClass} strokeWidth={2} />
              <span className="hidden sm:inline">Novo Aviso</span>
            </button>
          }
        />
      }
      notice={demoNoticeBanner}
      metrics={adminKpiSection}
    >
      {adminBody}
    </JappayPageScaffold>
  );
})
