import { useState, useEffect, useCallback } from 'react';
import { Plus, Pin, Trash2, Bell, Clock, ChevronRight, ArrowLeft } from 'lucide-react';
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
  /** No modo user, chamado ao clicar no botão Voltar dentro do card laranja. */
  onClose?: () => void;
}

export function NoticeBoard({ mode = 'admin', onClose }: NoticeBoardProps) {
  const [notices, setNotices] = useState<JapReceiveAvisoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddingNotice, setIsAddingNotice] = useState(false);
  const [newNotice, setNewNotice] = useState({ title: '', content: '' });
  const [saving, setSaving] = useState(false);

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

  const sortedNotices = [...notices].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return 0;
  });

  const lastUpdateDate = notices.length > 0
    ? new Date(Math.max(...notices.map((n) => new Date(n.date).getTime())))
    : null;
  const lastUpdateDaysAgo = lastUpdateDate
    ? Math.floor((Date.now() - lastUpdateDate.getTime()) / (24 * 60 * 60 * 1000))
    : null;

  // ---------- Modo usuário: Avisos (somente leitura) ----------
  if (mode === 'user') {
    return (
      <div className="p-0">
        {/* Cabeçalho laranja */}
        <div
          className="rounded-t-[20px] px-6 py-5 text-white"
          style={{ backgroundColor: '#FF6600' }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h2 className="text-[24px] font-semibold">Avisos & Histórico de Atualizações</h2>
              <div className="flex items-center gap-2 mt-2 text-white/95 text-[14px]">
                <Clock className="w-4 h-4 shrink-0" />
                {loading
                  ? 'Carregando...'
                  : lastUpdateDaysAgo != null
                    ? `Última atualização do Admin: ${lastUpdateDaysAgo === 0 ? 'hoje' : lastUpdateDaysAgo === 1 ? '1 dia atrás' : `${lastUpdateDaysAgo} dias atrás`}`
                    : 'Nenhum aviso publicado ainda'}
              </div>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] bg-white/20 hover:bg-white/30 text-white text-[14px] font-medium transition-colors"
              >
                Voltar
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Alerta amarelo (só se há avisos e última atualização há mais de 2 dias) */}
        {!loading && lastUpdateDaysAgo != null && lastUpdateDaysAgo > 2 && (
          <div className="rounded-b-[20px] border border-yellow-200 bg-amber-50 px-6 py-4 flex items-start gap-3">
            <Bell className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-900">Atenção!</p>
              <p className="text-[14px] text-amber-800 mt-1">
                Faz {lastUpdateDaysAgo} dias desde a última atualização. Considere revisar as regras com o admin.
              </p>
            </div>
          </div>
        )}

        {/* Lista de Avisos */}
        <div className="px-6 pb-6">
          <h3 className="text-[18px] font-semibold text-black mt-6 mb-4">Avisos</h3>
          {loading ? (
            <p className="text-[#827F7F]">Carregando avisos...</p>
          ) : sortedNotices.length === 0 ? (
            <p className="text-[#827F7F]">Nenhum aviso publicado ainda.</p>
          ) : (
            <div className="space-y-4">
              {sortedNotices.map((notice) => (
                <div
                  key={notice.id}
                  className={`bg-white rounded-[20px] border p-5 shadow-sm ${notice.pinned ? 'border-blue-300' : 'border-[#F0EFEE]'}`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    {notice.pinned && <Pin className="w-5 h-5 text-blue-600 fill-blue-600 shrink-0" />}
                    <h4 className="font-semibold text-black">{notice.title}</h4>
                  </div>
                  <p className="text-[#827F7F] whitespace-pre-wrap">{notice.content}</p>
                  <p className="text-[14px] text-[#827F7F] mt-2">
                    {notice.author} • {new Date(notice.date).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Histórico de Atualizações (placeholder para futura integração) */}
          {EMPTY_UPDATE_HISTORY.length > 0 && (
            <>
              <h3 className="text-[18px] font-semibold text-black mt-8 mb-4">Histórico de Atualizações</h3>
              <div className="space-y-4">
                {EMPTY_UPDATE_HISTORY.map((entry) => (
                  <div
                    key={entry.id}
                    className="bg-white rounded-[20px] border border-[#F0EFEE] p-5 shadow-sm"
                  >
                    <p className="text-black font-medium">{entry.description}</p>
                    <p className="text-[14px] text-[#827F7F] mt-2">
                      {entry.author} • {entry.dateTime}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // ---------- Modo admin: Mural de Avisos (criar, fixar, excluir) ----------
  return (
    <div className="p-8">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 mb-5 text-sm font-medium text-[#827F7F] hover:text-black transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para Painel do Admin
        </button>
      )}

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-[30px] font-semibold text-black">Mural de Avisos</h2>
          <p className="text-[#827F7F] mt-2">Comunicados e informações importantes (visíveis para todos os cobradores)</p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddingNotice(true)}
          disabled={saving}
          className="px-4 py-2 h-11 bg-blue-600 text-white rounded-[12px] hover:bg-blue-700 flex items-center gap-2 disabled:opacity-50"
        >
          <Plus className="w-5 h-5" />
          Novo Aviso
        </button>
      </div>

      {isAddingNotice && (
        <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 mb-6">
          <h3 className="font-semibold text-[18px] text-black mb-4">Criar Novo Aviso</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-[14px] font-medium text-[#827F7F] mb-2">Título</label>
              <input
                type="text"
                value={newNotice.title}
                onChange={(e) => setNewNotice({ ...newNotice, title: e.target.value })}
                className="w-full px-4 py-2 h-11 border border-[#F0EFEE] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Digite o título do aviso"
              />
            </div>
            <div>
              <label className="block text-[14px] font-medium text-[#827F7F] mb-2">Conteúdo</label>
              <textarea
                value={newNotice.content}
                onChange={(e) => setNewNotice({ ...newNotice, content: e.target.value })}
                rows={4}
                className="w-full px-4 py-2 border border-[#F0EFEE] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Digite o conteúdo do aviso"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleAddNotice}
                disabled={saving || !newNotice.title.trim() || !newNotice.content.trim()}
                className="px-4 py-2 h-11 bg-blue-600 text-white rounded-[12px] hover:bg-blue-700 disabled:opacity-50"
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
                className="px-4 py-2 h-11 bg-[#F0EFEE] text-[#827F7F] rounded-[12px] hover:bg-[#e5e4e3] disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {loading ? (
          <p className="text-[#827F7F]">Carregando avisos...</p>
        ) : sortedNotices.length === 0 ? (
          <p className="text-[#827F7F]">Nenhum aviso. Clique em &quot;Novo Aviso&quot; para publicar.</p>
        ) : (
          sortedNotices.map((notice) => (
            <div key={notice.id} className={`bg-white rounded-[20px] border p-6 ${notice.pinned ? 'border-blue-300 shadow-md' : 'border-[#F0EFEE]'}`}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    {notice.pinned && <Pin className="w-5 h-5 text-blue-600 fill-blue-600" />}
                    <h3 className="font-semibold text-[18px] text-black">{notice.title}</h3>
                  </div>
                  <p className="text-[#827F7F] mb-3 whitespace-pre-wrap">{notice.content}</p>
                  <div className="flex items-center gap-2 text-[14px] text-[#827F7F]">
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
                    className={`p-2 rounded-[12px] disabled:opacity-50 ${notice.pinned ? 'bg-blue-50 text-blue-600' : 'bg-[#F0EFEE] text-[#827F7F] hover:bg-[#e5e4e3]'}`}
                    title={notice.pinned ? 'Desafixar' : 'Fixar'}
                  >
                    <Pin className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNotice(notice.id)}
                    disabled={saving}
                    className="p-2 bg-red-50 text-red-600 rounded-[12px] hover:bg-red-100 disabled:opacity-50"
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
    </div>
  );
}
