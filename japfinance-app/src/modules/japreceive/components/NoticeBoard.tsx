import { useState } from 'react';
import { Plus, Pin, Trash2, Bell, Clock, ChevronRight } from 'lucide-react';

interface Notice {
  id: number;
  title: string;
  content: string;
  author: string;
  date: string;
  pinned: boolean;
}

interface UpdateHistoryEntry {
  id: string;
  description: string;
  author: string;
  dateTime: string;
}

const mockNotices: Notice[] = [
  { id: 1, title: 'Atualização do Sistema', content: 'O sistema terá manutenção programada no próximo sábado das 8h às 12h.', author: 'Admin', date: '2026-01-27', pinned: true },
  { id: 2, title: 'Meta Mensal', content: 'Estamos a 85% da meta mensal. Vamos com tudo para alcançar 100%!', author: 'Jame', date: '2026-01-26', pinned: true },
  { id: 3, title: 'Reunião Semanal', content: 'Reunião de equipe toda segunda-feira às 9h para alinhamento.', author: 'Admin', date: '2026-01-25', pinned: false },
];

const mockUpdateHistory: UpdateHistoryEntry[] = [
  { id: '1', description: 'Admin atualizou regras gerais de cobrança', author: 'Admin', dateTime: '2026-01-25 14:30' },
  { id: '2', description: 'Admin atualizou suas regras de cobrança', author: 'Admin', dateTime: '2026-01-24 10:15' },
  { id: '3', description: 'Admin atualizou sua meta mensal', author: 'Admin', dateTime: '2026-01-23 16:45' },
  { id: '4', description: 'Admin criou novas diretrizes de cobrança', author: 'Admin', dateTime: '2026-01-22 09:20' },
];

const LAST_UPDATE_DAYS_AGO = 2;

interface NoticeBoardProps {
  /** Admin: Mural com criar/fixar/excluir. User: apenas leitura com histórico de atualizações. */
  mode?: 'admin' | 'user';
  /** No modo user, chamado ao clicar no botão Voltar dentro do card laranja. */
  onClose?: () => void;
}

export function NoticeBoard({ mode = 'admin', onClose }: NoticeBoardProps) {
  const [notices, setNotices] = useState(mockNotices);
  const [isAddingNotice, setIsAddingNotice] = useState(false);
  const [newNotice, setNewNotice] = useState({ title: '', content: '' });

  const handleAddNotice = () => {
    if (newNotice.title && newNotice.content) {
      const notice: Notice = {
        id: Date.now(),
        title: newNotice.title,
        content: newNotice.content,
        author: 'Admin',
        date: new Date().toISOString().split('T')[0],
        pinned: false,
      };
      setNotices([notice, ...notices]);
      setNewNotice({ title: '', content: '' });
      setIsAddingNotice(false);
    }
  };

  const togglePin = (id: number) => {
    setNotices(notices.map(notice =>
      notice.id === id ? { ...notice, pinned: !notice.pinned } : notice
    ));
  };

  const deleteNotice = (id: number) => {
    setNotices(notices.filter(notice => notice.id !== id));
  };

  const sortedNotices = [...notices].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return 0;
  });

  // ---------- Modo usuário: Avisos & Histórico de Atualizações (somente leitura) ----------
  if (mode === 'user') {
    return (
      <div className="p-0">
        {/* Cabeçalho laranja */}
        <div
          className="rounded-t-xl px-6 py-5 text-white"
          style={{ backgroundColor: '#FF6600' }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h2 className="text-2xl font-semibold">Avisos & Histórico de Atualizações</h2>
              <div className="flex items-center gap-2 mt-2 text-white/95 text-sm">
                <Clock className="w-4 h-4 shrink-0" />
                Última atualização do Admin: {LAST_UPDATE_DAYS_AGO} dias atrás
              </div>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-sm font-medium transition-colors"
              >
                Voltar
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Alerta amarelo */}
        <div className="rounded-b-xl border border-yellow-200 bg-amber-50 px-6 py-4 flex items-start gap-3">
          <Bell className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-900">Atenção!</p>
            <p className="text-sm text-amber-800 mt-1">
              Faz {LAST_UPDATE_DAYS_AGO} dias atrás desde a última atualização das regras. Considere revisar e atualizar as configurações.
            </p>
          </div>
        </div>

        {/* Histórico de Atualizações */}
        <div className="px-6 pb-6">
          <h3 className="text-lg font-semibold text-gray-900 mt-8 mb-4">Histórico de Atualizações</h3>
          <div className="space-y-4">
            {mockUpdateHistory.map((entry) => (
              <div
                key={entry.id}
                className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm"
              >
                <p className="text-gray-900 font-medium">{entry.description}</p>
                <p className="text-sm text-gray-500 mt-2">
                  {entry.author} • {entry.dateTime}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ---------- Modo admin: Mural de Avisos (criar, fixar, excluir) ----------
  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-semibold text-gray-900">Mural de Avisos</h2>
          <p className="text-gray-600 mt-2">Comunicados e informações importantes</p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddingNotice(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Novo Aviso
        </button>
      </div>

      {isAddingNotice && (
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <h3 className="font-semibold text-lg text-gray-900 mb-4">Criar Novo Aviso</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Título</label>
              <input
                type="text"
                value={newNotice.title}
                onChange={(e) => setNewNotice({ ...newNotice, title: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Digite o título do aviso"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Conteúdo</label>
              <textarea
                value={newNotice.content}
                onChange={(e) => setNewNotice({ ...newNotice, content: e.target.value })}
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Digite o conteúdo do aviso"
              />
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={handleAddNotice} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                Publicar
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAddingNotice(false);
                  setNewNotice({ title: '', content: '' });
                }}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {sortedNotices.map((notice) => (
          <div key={notice.id} className={`bg-white rounded-lg border p-6 ${notice.pinned ? 'border-blue-300 shadow-md' : 'border-gray-200'}`}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  {notice.pinned && <Pin className="w-5 h-5 text-blue-600 fill-blue-600" />}
                  <h3 className="font-semibold text-lg text-gray-900">{notice.title}</h3>
                </div>
                <p className="text-gray-700 mb-3">{notice.content}</p>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <span className="font-medium">{notice.author}</span>
                  <span>•</span>
                  <span>{new Date(notice.date).toLocaleDateString('pt-BR')}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => togglePin(notice.id)}
                  className={`p-2 rounded-lg ${notice.pinned ? 'bg-blue-50 text-blue-600' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
                  title={notice.pinned ? 'Desafixar' : 'Fixar'}
                >
                  <Pin className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteNotice(notice.id)}
                  className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
                  title="Excluir"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
