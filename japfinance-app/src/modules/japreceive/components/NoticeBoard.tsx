import { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Pin, Trash2, Bell, Clock, ChevronRight } from 'lucide-react';
import { PageToolbar } from '@japhub/shared';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { japreceiveApi, type JapReceiveAvisoItem } from '../../../services/japreceive/japreceiveApi';

interface UpdateHistoryEntry {
  id: string;
  description: string;
  author: string;
  dateTime: string;
}

const EMPTY_UPDATE_HISTORY: UpdateHistoryEntry[] = [];

interface NoticeBoardProps {
  /** Admin: Mural com criar/fixar/excluir. User: apenas leitura com histórico de atualizações. */
  mode?: 'admin' | 'user';
  /** No modo user, chamado ao clicar em Voltar no cabeçalho do modal de avisos. */
  onClose?: () => void;
}

export function NoticeBoard({ mode = 'admin', onClose }: NoticeBoardProps) {
  const [notices, setNotices] = useState<JapReceiveAvisoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddingNotice, setIsAddingNotice] = useState(false);
  const [newNotice, setNewNotice] = useState({ title: '', content: '' });
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const fetchNotices = useCallback(async () => {
    setLoading(true);
    try {
      const list = await japreceiveApi.getAvisos();
      setNotices(list);
    } catch {
      setNotices([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotices();
  }, [fetchNotices]);

  const handleAddNotice = async () => {
    if (!newNotice.title.trim() || !newNotice.content.trim() || saving) return;
    setSaving(true);
    try {
      await japreceiveApi.postAviso({ title: newNotice.title.trim(), content: newNotice.content.trim() });
      setNewNotice({ title: '', content: '' });
      setIsAddingNotice(false);
      await fetchNotices();
    } catch {
      // erro já tratado pelo interceptor
    } finally {
      setSaving(false);
    }
  };

  const togglePin = async (id: string) => {
    const notice = notices.find((n) => n.id === id);
    if (!notice || saving) return;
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
    if (!search.trim()) return sortedNotices;
    const q = search.toLowerCase();
    return sortedNotices.filter((n) =>
      n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
    );
  }, [sortedNotices, search]);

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
                  className="flex-shrink-0 h-10 inline-flex items-center gap-1.5 px-3 whitespace-nowrap rounded-lg bg-white border border-japhub-gray-medium/20 text-japhub-gray-dark hover:bg-japhub-gray-light/50 text-sm font-medium transition-colors"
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

        <div>
          {loading ? (
            <p className="text-japhub-gray-medium">Carregando avisos...</p>
          ) : filteredNotices.length === 0 ? (
            <p className="text-japhub-gray-medium">
              {notices.length === 0 ? 'Nenhum aviso publicado ainda.' : 'Nenhum aviso encontrado para a busca.'}
            </p>
          ) : (
            <div className="space-y-4">
              {filteredNotices.map((notice) => (
                <div
                  key={notice.id}
                  className={`bg-white rounded-xl border p-5 ${notice.pinned ? 'border-japhub-gray-medium/30' : 'border-japhub-gray-light'}`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    {notice.pinned && <Pin className="w-5 h-5 text-japhub-gray-medium fill-japhub-gray-medium shrink-0" />}
                    <h4 className="font-semibold text-japhub-black truncate">{notice.title}</h4>
                  </div>
                  <p className="text-japhub-gray-medium whitespace-pre-wrap">{notice.content}</p>
                  <p className="text-sm text-japhub-gray-medium mt-2">
                    {notice.author} • {new Date(notice.date).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              ))}
            </div>
          )}

          {EMPTY_UPDATE_HISTORY.length > 0 && (
            <>
              <h3 className="text-xl font-semibold text-japhub-black mt-8 mb-4">Histórico de Atualizações</h3>
              <div className="space-y-4">
                {EMPTY_UPDATE_HISTORY.map((entry) => (
                  <div
                    key={entry.id}
                    className="bg-white rounded-xl border border-japhub-gray-light p-5"
                  >
                    <p className="text-japhub-black font-medium">{entry.description}</p>
                    <p className="text-sm text-japhub-gray-medium mt-2">
                      {entry.author} • {entry.dateTime}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </JappayPageScaffold>
    );
  }

  // ---------- Modo admin: Mural de Avisos (criar, fixar, excluir) ----------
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
              onClick={() => setIsAddingNotice(true)}
              disabled={saving}
              className="px-4 py-2 h-10 bg-japhub-gray-dark hover:bg-japhub-gray-dark/90 text-white rounded-lg flex items-center gap-2 disabled:opacity-50"
            >
              <Plus className="w-5 h-5" />
              Novo Aviso
            </button>
          }
        />
      }
    >
      {isAddingNotice && (
        <div className="bg-white rounded-xl border border-japhub-gray-light p-6 mb-6">
          <h3 className="font-semibold text-xl text-japhub-black mb-4">Criar Novo Aviso</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-japhub-gray-medium mb-2">Título</label>
              <input
                type="text"
                value={newNotice.title}
                onChange={(e) => setNewNotice({ ...newNotice, title: e.target.value })}
                className="w-full px-4 py-2 h-11 border border-japhub-gray-medium/20 rounded-lg bg-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
                placeholder="Digite o título do aviso"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-japhub-gray-medium mb-2">Conteúdo</label>
              <textarea
                value={newNotice.content}
                onChange={(e) => setNewNotice({ ...newNotice, content: e.target.value })}
                rows={4}
                className="w-full px-4 py-2 border border-japhub-gray-medium/20 rounded-lg bg-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
                placeholder="Digite o conteúdo do aviso"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleAddNotice}
                disabled={saving || !newNotice.title.trim() || !newNotice.content.trim()}
                className="px-4 py-2 h-11 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black disabled:opacity-50"
              >
                {saving ? 'Publicando...' : 'Publicar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAddingNotice(false);
                  setNewNotice({ title: '', content: '' });
                }}
                disabled={saving}
                className="px-4 py-2 h-11 bg-japhub-gray-light text-japhub-gray-medium rounded-lg hover:bg-japhub-gray-light disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {loading ? (
          <p className="text-japhub-gray-medium">Carregando avisos...</p>
        ) : filteredNotices.length === 0 ? (
          <p className="text-japhub-gray-medium">
            {notices.length === 0
              ? 'Nenhum aviso. Clique em "Novo Aviso" para publicar.'
              : 'Nenhum aviso encontrado para a busca.'}
          </p>
        ) : (
          filteredNotices.map((notice) => (
            <div key={notice.id} className={`bg-white rounded-xl border p-6 ${notice.pinned ? 'border-japhub-gray-medium/30' : 'border-japhub-gray-light'}`}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    {notice.pinned && <Pin className="w-5 h-5 text-japhub-gray-dark fill-japhub-gray-dark" />}
                    <h3 className="font-semibold text-xl text-japhub-black truncate">{notice.title}</h3>
                  </div>
                  <p className="text-japhub-gray-medium mb-3 whitespace-pre-wrap">{notice.content}</p>
                  <div className="flex items-center gap-2 text-sm text-japhub-gray-medium">
                    <span className="font-medium">{notice.author}</span>
                    <span>•</span>
                    <span>{new Date(notice.date).toLocaleDateString('pt-BR')}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => togglePin(notice.id)}
                    disabled={saving}
                    className={`p-2 rounded-lg disabled:opacity-50 ${notice.pinned ? 'bg-japhub-gray-light text-japhub-gray-dark' : 'bg-japhub-gray-light text-japhub-gray-medium hover:bg-japhub-gray-light'}`}
                    title={notice.pinned ? 'Desafixar' : 'Fixar'}
                  >
                    <Pin className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNotice(notice.id)}
                    disabled={saving}
                    className="p-2 bg-error-50 text-error-600 rounded-lg hover:bg-error-100 disabled:opacity-50"
                    title="Excluir"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </JappayPageScaffold>
  );
}
