import React, { useState, useMemo } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useConfig } from '@/context/ConfigContext';
import { buildMockProjects } from '@/data/mockProjetos';
import type { MockCustomField, CustomFieldScope, MemberRoleKey } from '@/data/mockConfiguracoes';
import { MOCK_ROLES } from '@/data/mockConfiguracoes';

const TYPE_LABELS: Record<MockCustomField['type'], string> = {
  text: 'Texto',
  number: 'Número',
  date: 'Data',
  select: 'Lista (select)',
  checkbox: 'Sim/Não',
};

const SCOPE_LABELS: Record<CustomFieldScope, string> = {
  um_projeto: 'Um único projeto',
  varios: 'Vários projetos',
  todos: 'Todos os projetos',
};

export function ConfigCamposPage() {
  const { user } = useAuthGuard();
  const { customFields, addCustomField, removeCustomField, addActivityLog } = useConfig();
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MockCustomField | null>(null);
  const [form, setForm] = useState<{
    name: string;
    type: MockCustomField['type'];
    required: boolean;
    scope: CustomFieldScope;
    projectIds: string[];
    canView: MemberRoleKey[];
    canEdit: MemberRoleKey[];
  }>({
    name: '',
    type: 'text',
    required: false,
    scope: 'todos',
    projectIds: [],
    canView: ['HEAD', 'DIRETORA', 'DESENVOLVEDOR', 'VISUALIZADOR'],
    canEdit: ['HEAD', 'DIRETORA', 'DESENVOLVEDOR'],
  });

  const canAccessCampos = useMemo(() => {
    if (!user) return false;
    const role = (user.role || '').toUpperCase();
    const email = (user.email || '').toLowerCase();
    const name = (user.name || '').toLowerCase();
    if (email === 'admin@japura.com.br' || email.includes('admin')) return true;
    return (
      role === 'ADMIN' ||
      role === 'GERENTE' ||
      role === 'HEAD' ||
      role === 'ADMINISTRADOR' ||
      name.includes('admin') ||
      name.includes('gerente')
    );
  }, [user]);

  const projectOptions = buildMockProjects().filter((p) => !(p as { arquivado?: boolean }).arquivado);

  if (!canAccessCampos) {
    return <Navigate to="/configuracoes" replace />;
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Informe o nome do campo.');
      return;
    }
    if ((form.scope === 'um_projeto' || form.scope === 'varios') && form.projectIds.length === 0) {
      toast.error('Selecione ao menos um projeto.');
      return;
    }
    const newField: MockCustomField = {
      id: `f-${Date.now()}`,
      name: form.name.trim(),
      type: form.type,
      required: form.required,
      scope: form.scope,
      projectIds: form.scope === 'todos' ? [] : [...form.projectIds],
      canView: [...form.canView],
      canEdit: [...form.canEdit],
    };
    addCustomField(newField);
    addActivityLog({
      userId: 'm1',
      userName: 'Você (Admin)',
      action: `Criou o campo customizado "${newField.name}" e aplicou a ${form.scope === 'todos' ? 'todos os projetos' : form.scope === 'um_projeto' ? 'um projeto' : 'vários projetos'}.`,
      entityType: 'campo',
      entityName: newField.name,
    });
    setForm({
      name: '',
      type: 'text',
      required: false,
      scope: 'todos',
      projectIds: [],
      canView: ['HEAD', 'DIRETORA', 'DESENVOLVEDOR', 'VISUALIZADOR'],
      canEdit: ['HEAD', 'DIRETORA', 'DESENVOLVEDOR'],
    });
    setShowAddModal(false);
    toast.success('Campo adicionado.');
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    removeCustomField(deleteTarget.id);
    addActivityLog({
      userId: 'm1',
      userName: 'Você (Admin)',
      action: `Excluiu o campo customizado "${deleteTarget.name}" da configuração global.`,
      entityType: 'campo',
      entityName: deleteTarget.name,
    });
    setDeleteTarget(null);
    toast.success('Campo removido.');
  };

  const toggleRole = (arr: 'canView' | 'canEdit', key: MemberRoleKey) => {
    setForm((f) => ({
      ...f,
      [arr]: f[arr].includes(key) ? f[arr].filter((r) => r !== key) : [...f[arr], key],
    }));
  };

  const toggleProject = (id: string) => {
    setForm((f) => ({
      ...f,
      projectIds: f.projectIds.includes(id)
        ? f.projectIds.filter((p) => p !== id)
        : form.scope === 'um_projeto'
          ? [id]
          : [...f.projectIds, id],
    }));
  };

  const scopeLabel = (f: MockCustomField): string => {
    if (f.scope === 'todos') return 'Todos';
    if (f.scope === 'um_projeto') return f.projectIds[0] ? `1 projeto` : '—';
    return `${f.projectIds.length} projetos`;
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-card overflow-hidden">
        <div className="flex items-center justify-between gap-4 p-6 border-b border-zinc-200">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-japhub-text px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Novo campo
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50">
                <th className="text-left py-3 px-4 font-medium text-zinc-700">Nome</th>
                <th className="text-left py-3 px-4 font-medium text-zinc-700">Tipo</th>
                <th className="text-left py-3 px-4 font-medium text-zinc-700">Obrigatório</th>
                <th className="text-left py-3 px-4 font-medium text-zinc-700">Aplicado a</th>
                <th className="text-left py-3 px-4 font-medium text-zinc-700">Quem vê / Quem edita</th>
                <th className="text-right py-3 px-4 font-medium text-zinc-700">Ações</th>
              </tr>
            </thead>
            <tbody>
              {customFields.map((f) => (
                <tr key={f.id} className="border-b border-zinc-100 hover:bg-zinc-50/50">
                  <td className="py-3 px-4 font-medium text-zinc-900">{f.name}</td>
                  <td className="py-3 px-4 text-zinc-600">{TYPE_LABELS[f.type]}</td>
                  <td className="py-3 px-4">{f.required ? 'Sim' : 'Não'}</td>
                  <td className="py-3 px-4 text-zinc-600">{scopeLabel(f)}</td>
                  <td className="py-3 px-4 text-zinc-600">
                    <span className="text-xs">{f.canView.map((r) => MOCK_ROLES.find((x) => x.key === r)?.name ?? r).join(', ')}</span>
                    <span className="text-zinc-400"> / </span>
                    <span className="text-xs">{f.canEdit.map((r) => MOCK_ROLES.find((x) => x.key === r)?.name ?? r).join(', ')}</span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(f)}
                      className="p-2 rounded-lg hover:bg-red-50 text-zinc-500 hover:text-red-600"
                      title="Excluir"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <Modal open title="Novo campo customizado" onClose={() => setShowAddModal(false)}>
          <form onSubmit={handleAdd} className="space-y-4 max-h-[70vh] overflow-y-auto">
            <div>
              <label className="block text-sm font-medium text-zinc-700">Nome</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="mt-1 w-full rounded-xl border-2 border-zinc-300 px-3 py-2 text-sm"
                placeholder="Ex: Prioridade"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700">Tipo</label>
              <select
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as MockCustomField['type'] }))}
                className="mt-1 w-full rounded-xl border-2 border-zinc-300 px-3 py-2 text-sm bg-white"
              >
                {(Object.keys(TYPE_LABELS) as MockCustomField['type'][]).map((t) => (
                  <option key={t} value={t}>{TYPE_LABELS[t]}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="required"
                checked={form.required}
                onChange={(e) => setForm((f) => ({ ...f, required: e.target.checked }))}
                className="rounded border-zinc-300"
              />
              <label htmlFor="required" className="text-sm font-medium text-zinc-700">Obrigatório</label>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700">Aplicar a</label>
              <div className="mt-2 space-y-2">
                {(Object.keys(SCOPE_LABELS) as CustomFieldScope[]).map((scope) => (
                  <label key={scope} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="scope"
                      checked={form.scope === scope}
                      onChange={() => setForm((f) => ({ ...f, scope, projectIds: scope === 'todos' ? [] : f.projectIds }))}
                      className="border-zinc-300"
                    />
                    <span className="text-sm text-zinc-800">{SCOPE_LABELS[scope]}</span>
                  </label>
                ))}
              </div>
            </div>

            {(form.scope === 'um_projeto' || form.scope === 'varios') && (
              <div>
                <label className="block text-sm font-medium text-zinc-700">
                  {form.scope === 'um_projeto' ? 'Projeto' : 'Projetos'}
                </label>
                <div className="mt-2 max-h-40 overflow-y-auto space-y-1.5 border border-zinc-200 rounded-xl p-2">
                  {projectOptions.map((p) => (
                    <label key={p.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={form.projectIds.includes(p.id)}
                        onChange={() => toggleProject(p.id)}
                        className="rounded border-zinc-300"
                      />
                      <span className="text-sm text-zinc-800">{p.nome}</span>
                      <span className="text-xs text-zinc-500">({p.codigoInterno})</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-zinc-700">Quem pode ver</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {MOCK_ROLES.map((r) => (
                  <label key={r.id} className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={form.canView.includes(r.key)}
                      onChange={() => toggleRole('canView', r.key)}
                      className="rounded border-zinc-300"
                    />
                    <span className="text-xs text-zinc-800">{r.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700">Quem pode editar</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {MOCK_ROLES.map((r) => (
                  <label key={r.id} className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={form.canEdit.includes(r.key)}
                      onChange={() => toggleRole('canEdit', r.key)}
                      className="rounded border-zinc-300"
                    />
                    <span className="text-xs text-zinc-800">{r.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 sticky bottom-0 bg-white">
              <button type="button" onClick={() => setShowAddModal(false)} className="rounded-xl border-2 border-zinc-400 bg-zinc-100 px-4 py-2 text-sm font-medium text-japhub-text hover:bg-zinc-200">
                Cancelar
              </button>
              <button type="submit" className="rounded-xl bg-japhub-text px-4 py-2 text-sm font-medium text-white hover:opacity-90">
                Adicionar
              </button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir campo"
        message={deleteTarget ? <>Remover o campo <strong>{deleteTarget.name}</strong>? Ele deixará de aparecer nos projetos em que foi designado.</> : ''}
        confirmLabel="Excluir"
        variant="danger"
      />
    </div>
  );
}
