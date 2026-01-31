import { useState } from 'react';
import { Edit2, Save, X } from 'lucide-react';

interface Rule {
  id: number;
  title: string;
  description: string;
  category: string;
}

const mockRules: Rule[] = [
  { id: 1, title: 'Meta de Cobranças', description: 'Cada colaborador deve realizar no mínimo 25 cobranças por mês.', category: 'Metas' },
  { id: 2, title: 'Prazo de Resposta', description: 'O prazo máximo de resposta ao cliente é de 24 horas.', category: 'Atendimento' },
  { id: 3, title: 'Documentação', description: 'Todas as cobranças devem ter notas atualizadas diariamente.', category: 'Processos' },
  { id: 4, title: 'Pontuação Mínima', description: 'A pontuação mínima aceitável é 60. Abaixo disso, o colaborador entra em plano de melhoria.', category: 'Desempenho' },
];

export function RulesManagement() {
  const [rules, setRules] = useState(mockRules);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ title: '', description: '', category: '' });

  const startEditing = (rule: Rule) => {
    setEditingId(rule.id);
    setEditForm({ title: rule.title, description: rule.description, category: rule.category });
  };

  const saveEdit = () => {
    if (editingId) {
      setRules(rules.map(rule =>
        rule.id === editingId
          ? { ...rule, title: editForm.title, description: editForm.description, category: editForm.category }
          : rule
      ));
      setEditingId(null);
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({ title: '', description: '', category: '' });
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-semibold text-gray-900">Gestão de Regras</h2>
        <p className="text-gray-600 mt-2">Visualize e edite as regras de negócio</p>
      </div>

      <div className="space-y-4">
        {rules.map((rule) => (
          <div key={rule.id} className="bg-white rounded-lg border border-gray-200 p-6">
            {editingId === rule.id ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Categoria</label>
                  <input
                    type="text"
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Título</label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Descrição</label>
                  <textarea
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={saveEdit} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2">
                    <Save className="w-4 h-4" />
                    Salvar
                  </button>
                  <button type="button" onClick={cancelEdit} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2">
                    <X className="w-4 h-4" />
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                      {rule.category}
                    </span>
                  </div>
                  <h3 className="font-semibold text-lg text-gray-900 mb-2">{rule.title}</h3>
                  <p className="text-gray-700">{rule.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => startEditing(rule)}
                  className="p-2 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 flex items-center gap-2"
                >
                  <Edit2 className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
