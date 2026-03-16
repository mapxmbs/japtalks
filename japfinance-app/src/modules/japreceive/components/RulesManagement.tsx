import { useState } from 'react';
import { Edit2, Save, X } from 'lucide-react';

interface Rule {
  id: number;
  title: string;
  description: string;
  category: string;
}

/** Dados vindos da API; inicial vazio até integração. */
const EMPTY_RULES: Rule[] = [];

export function RulesManagement() {
  const [rules, setRules] = useState(EMPTY_RULES);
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
        <h2 className="text-[30px] font-semibold text-black">Gestão de Regras</h2>
        <p className="text-[#827F7F] mt-2">Visualize e edite as regras de negócio</p>
      </div>

      <div className="space-y-4">
        {rules.map((rule) => (
          <div key={rule.id} className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 duration-200 transition-all">
            {editingId === rule.id ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-[14px] font-medium text-[#827F7F] mb-2">Categoria</label>
                  <input
                    type="text"
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    className="w-full px-4 py-2 h-11 border border-[#F0EFEE] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-medium text-[#827F7F] mb-2">Título</label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="w-full px-4 py-2 h-11 border border-[#F0EFEE] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-medium text-[#827F7F] mb-2">Descrição</label>
                  <textarea
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 border border-[#F0EFEE] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={saveEdit} className="px-4 py-2 h-11 bg-blue-600 text-white rounded-[12px] hover:bg-blue-700 flex items-center gap-2">
                    <Save className="w-4 h-4" />
                    Salvar
                  </button>
                  <button type="button" onClick={cancelEdit} className="px-4 py-2 h-11 bg-[#F0EFEE] text-[#827F7F] rounded-[12px] hover:bg-[#F0EFEE] flex items-center gap-2">
                    <X className="w-4 h-4" />
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-[12px] font-medium">
                      {rule.category}
                    </span>
                  </div>
                  <h3 className="font-semibold text-[18px] text-black mb-2">{rule.title}</h3>
                  <p className="text-[#827F7F]">{rule.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => startEditing(rule)}
                  className="p-2 bg-[#F0EFEE] text-[#827F7F] rounded-[12px] hover:bg-[#F0EFEE] flex items-center gap-2"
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
