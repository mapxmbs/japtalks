import { useState } from 'react';
import { Plus, Pin, Trash2 } from 'lucide-react';

interface Notice {
  id: number;
  title: string;
  content: string;
  author: string;
  date: string;
  pinned: boolean;
}

const mockNotices: Notice[] = [
  { id: 1, title: 'Atualização do Sistema', content: 'O sistema terá manutenção programada no próximo sábado das 8h às 12h.', author: 'Admin', date: '2026-01-27', pinned: true },
  { id: 2, title: 'Meta Mensal', content: 'Estamos a 85% da meta mensal. Vamos com tudo para alcançar 100%!', author: 'Jame', date: '2026-01-26', pinned: true },
  { id: 3, title: 'Reunião Semanal', content: 'Reunião de equipe toda segunda-feira às 9h para alinhamento.', author: 'Admin', date: '2026-01-25', pinned: false },
];

export function NoticeBoard() {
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
