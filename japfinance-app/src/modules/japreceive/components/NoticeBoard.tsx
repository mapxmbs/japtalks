import { useState, useEffect, useCallback, useMemo, forwardRef, useImperativeHandle, type Ref } from 'react';
import { Plus, Pin, Trash2, Bell, Clock, ChevronRight, Pencil } from 'lucide-react';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import clsx from 'clsx';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayToolbarIconClass, jappayMetricGrid3 } from '../../jappay/jappayUi';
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
          <div className="border border-japhub-gray-light bg-japhub-gray-light px-6 py-4 rounded-lg flex items-start gap-3">
            <Bell className="w-5 h-5 text-japhub-gray-medium shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-japhub-gray-dark">Atenção!</p>
              <p className="text-sm text-japhub-gray-medium mt-1">
                Faz {lastUpdateDaysAgo} dias desde a última atualização. Considere revisar as regras com o admin.
              </p>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden shadow-sm">
          {loading ? (
            <div className="p-6">
              <LoadingView inline />
            </div>
          ) : filteredNotices.length === 0 ? (
            <div className="p-8 text-center">
              <Bell className="w-10 h-10 mx-auto mb-2 text-japhub-gray-medium/30" strokeWidth={1.5} />
              <p className="text-sm text-japhub-gray-medium">
                {notices.length === 0 ? 'Nenhum aviso publicado ainda.' : 'Nenhum aviso encontrado para a busca.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-japhub-gray-medium/10">
              {filteredNotices.map((notice) => (
                <div key={notice.id} className="px-4 py-4 sm:px-5">
                  <div className="flex items-center gap-2 mb-1.5">
                    {notice.pinned && <Pin className="w-4 h-4 text-japhub-gray-dark fill-japhub-gray-dark shrink-0" />}
                    <h4 className="font-semibold text-base text-japhub-black">{notice.title}</h4>
                  </div>
                  <p className="text-sm text-japhub-gray-medium whitespace-pre-wrap">{notice.content}</p>
                  <p className="text-xs text-japhub-gray-medium mt-2">
                    {notice.author} • {new Date(notice.date).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </JappayPageScaffold>
    );
  }

  const adminKpiSection = (
    <section className={jappayMetricGrid3}>
      <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3 flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50">
          <Bell className="w-4 h-4 text-violet-700" strokeWidth={1.5} />
        </div>
        <div className="min-w-0">
          <p className="text-lg font-semibold tabular-nums text-japhub-black leading-tight">{avisoStats.total}</p>
          <p className="text-xs text-japhub-gray-medium truncate">Avisos no mural</p>
        </div>
      </div>
      <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3 flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50">
          <Pin className="w-4 h-4 text-amber-700" strokeWidth={1.5} />
        </div>
        <div className="min-w-0">
          <p className="text-lg font-semibold tabular-nums text-japhub-black leading-tight">{avisoStats.pinned}</p>
          <p className="text-xs text-japhub-gray-medium truncate">Fixados no topo</p>
        </div>
      </div>
      <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3 flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50">
          <Clock className="w-4 h-4 text-sky-700" strokeWidth={1.5} />
        </div>
        <div className="min-w-0">
          <p className="text-lg font-semibold tabular-nums text-japhub-black leading-tight">{avisoStats.lastLabel}</p>
          <p className="text-xs text-japhub-gray-medium truncate">Última publicação</p>
        </div>
      </div>
    </section>
  );

  const demoNoticeBanner = hasDemoData ? (
      <div className="rounded-xl border border-japhub-gray-medium/15 bg-japhub-gray-light/40 px-4 py-3 text-sm text-japhub-gray-dark">
        <span className="font-medium text-japhub-black">Dados de demonstração.</span>{' '}
        Sem avisos na API, exibimos exemplos fictícios. Ao publicar na API, a lista passa a refletir o servidor. Nos demos, fixar, editar e excluir vale só nesta sessão.
      </div>
    ) : null;

  const adminFormBlock =
    isAddingNotice ? (
      <div className="border-b border-japhub-gray-medium/15 bg-japhub-gray-light/25 px-4 py-5 sm:px-5">
        <h3 className="font-semibold text-base text-japhub-black mb-4">{editingId ? 'Editar aviso' : 'Novo aviso'}</h3>
        <div className="space-y-4 max-w-3xl">
          <div>
            <label className="block text-xs font-medium text-japhub-gray-medium uppercase tracking-wider mb-1.5">Título</label>
            <input
              type="text"
              value={newNotice.title}
              onChange={(e) => setNewNotice({ ...newNotice, title: e.target.value })}
              className="w-full px-3 py-2 h-10 border border-japhub-gray-medium/20 rounded-lg bg-white text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
              placeholder="Título do aviso"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-japhub-gray-medium uppercase tracking-wider mb-1.5">Conteúdo</label>
            <textarea
              value={newNotice.content}
              onChange={(e) => setNewNotice({ ...newNotice, content: e.target.value })}
              rows={4}
              className="w-full px-3 py-2 border border-japhub-gray-medium/20 rounded-lg bg-white text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
              placeholder="Mensagem para o time de cobrança"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleAddNotice}
              disabled={saving || !newNotice.title.trim() || !newNotice.content.trim()}
              className="px-4 py-2 h-10 text-sm font-medium bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black disabled:opacity-50"
            >
              {saving ? 'Salvando...' : editingId ? 'Salvar' : 'Publicar'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAddingNotice(false);
                setEditingId(null);
                setNewNotice({ title: '', content: '' });
              }}
              disabled={saving}
              className="px-4 py-2 h-10 text-sm font-medium border border-japhub-gray-medium/20 text-japhub-gray-dark rounded-lg hover:bg-japhub-gray-light/80 disabled:opacity-50"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    ) : null;

  const adminListBlock = loading ? (
    <div className="p-6">
      <LoadingView inline />
    </div>
  ) : filteredNotices.length === 0 ? (
    <div className="p-8 text-center">
      <Bell className="w-10 h-10 mx-auto mb-2 text-japhub-gray-medium/30" strokeWidth={1.5} />
      <p className="text-sm text-japhub-gray-medium">
        {notices.length === 0 ? 'Nenhum aviso. Use &quot;Novo Aviso&quot; na barra para publicar.' : 'Nenhum aviso corresponde à busca.'}
      </p>
    </div>
  ) : (
    <div className="divide-y divide-japhub-gray-medium/10">
      {filteredNotices.map((notice) => (
        <div key={notice.id} className="px-4 py-4 sm:px-5 hover:bg-japhub-gray-light/30 transition-colors">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                {notice.pinned && <Pin className="w-4 h-4 text-japhub-gray-dark fill-japhub-gray-dark shrink-0" />}
                <h3 className="font-semibold text-base text-japhub-black">{notice.title}</h3>
              </div>
              <p className="text-sm text-japhub-gray-medium whitespace-pre-wrap mb-2">{notice.content}</p>
              <div className="flex items-center gap-2 text-xs text-japhub-gray-medium">
                <span className="font-medium text-japhub-gray-dark">{notice.author}</span>
                <span>•</span>
                <span>{new Date(notice.date).toLocaleDateString('pt-BR')}</span>
              </div>
            </div>
            <div className="flex gap-1 shrink-0">
              <button
                type="button"
                onClick={() => startEdit(notice)}
                disabled={saving}
                className="p-2 rounded-lg border border-transparent text-japhub-gray-medium hover:bg-japhub-gray-light hover:border-japhub-gray-medium/15 disabled:opacity-50"
                title="Editar"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => togglePin(notice.id)}
                disabled={saving}
                className={clsx(
                  'p-2 rounded-lg border disabled:opacity-50',
                  notice.pinned
                    ? 'border-japhub-gray-medium/20 bg-japhub-gray-light text-japhub-gray-dark'
                    : 'border-transparent text-japhub-gray-medium hover:bg-japhub-gray-light'
                )}
                title={notice.pinned ? 'Desafixar' : 'Fixar'}
              >
                <Pin className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => deleteNotice(notice.id)}
                disabled={saving}
                className="p-2 rounded-lg border border-transparent text-error-600 hover:bg-error-50 hover:border-error-100 disabled:opacity-50"
                title="Excluir"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  const adminMainPanel = (
    <div className="rounded-xl border border-japhub-gray-medium/15 bg-white overflow-hidden shadow-sm">
      {adminFormBlock}
      {adminListBlock}
    </div>
  );

  if (embedded) {
    return (
      <div className="pb-6 space-y-4">
        {adminKpiSection}
        {demoNoticeBanner}
        {adminMainPanel}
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
      {adminMainPanel}
    </JappayPageScaffold>
  );
})
