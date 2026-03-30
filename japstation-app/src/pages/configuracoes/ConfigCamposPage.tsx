import React, { useState, useMemo, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { Plus, Trash2, ArrowDownAZ, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useConfig } from '@/context/ConfigContext';
import { projetosService } from '@/services/projetos.service';
import { JAP_ROLES, JAP_ROLE_LABELS } from '@/services/permissions.service';
import type { MockCustomField, CustomFieldScope, MemberRoleKey } from '@/data/mockConfiguracoes';
import clsx from 'clsx';

const CAMPO_FILTERS = [
  { id: 'az', label: 'A-Z', icon: ArrowDownAZ },
  { id: 'permissao', label: 'Permissão', icon: Shield },
] as const;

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
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MockCustomField | null>(null);
  const [form, setForm] = useState<{
    name: string;
    type: MockCustomField['type'];
    required: boolean;
    scope: CustomFieldScope;
    projectIds: string[];
    canView: string[];
    canEdit: string[];
  }>({
    name: '',
    type: 'text',
    required: false,
    scope: 'todos',
    projectIds: [],
    canView: ['HEAD', 'DIRETORA', 'DESENVOLVEDOR', 'VISUALIZADOR'],
    canEdit: ['HEAD', 'DIRETORA', 'DESENVOLVEDOR'],
  });

  const [projectOptions, setProjectOptions] = useState<{ id: string; nome: string }[]>([]);

  useEffect(() => {
    projetosService.listar()
      .then((res) => {
        const projs = (res.data as any).data ?? [];
        setProjectOptions(projs.filter((p: any) => !p.arquivado));
      })
      .catch(() => setProjectOptions([]));
  }, []);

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
      canView: [...form.canView] as MemberRoleKey[],
      canEdit: [...form.canEdit] as MemberRoleKey[],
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

  const toggleRole = (arr: 'canView' | 'canEdit', key: string) => {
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

  const displayFields = useMemo(() => {
    let list = [...customFields];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((f) => f.name.toLowerCase().includes(q));
    }
    if (activeFilter === 'az') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    } else if (activeFilter === 'permissao') {
      list.sort((a, b) => a.canEdit.join(',').localeCompare(b.canEdit.join(','), 'pt-BR'));
    }
    return list;
  }, [customFields, search, activeFilter]);

  return (
    <div className={DesignTokens.spacing.section}>
      <PageToolbar
        filters={[...CAMPO_FILTERS]}
        activeFilter={activeFilter}
        onFilterChange={(id) => setActiveFilter((prev) => (prev === id ? '' : id))}
        searchPlaceholder="Buscar campo..."
        searchValue={search}
        onSearchChange={setSearch}
        showPrimaryAction={true}
        primaryActionLabel="Novo campo"
        onPrimaryAction={() => setShowAddModal(true)}
        primaryActionIcon={Plus}
      />

      <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding, 'overflow-hidden')}>
        <div className="overflow-x-auto">
          <table className={`w-full ${DesignTokens.typography.bodySmall}`}>
            <thead>
              <tr className={`border-0 ${DesignTokens.bg.tertiary}`}>
                <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Nome</th>
                <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Tipo</th>
                <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Obrigatório</th>
                <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Aplicado a</th>
                <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Quem vê / Quem edita</th>
                <th className={`text-right py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {displayFields.map((f) => (
                <tr key={f.id} className="border-0 hover:bg-zinc-50/80">
                  <td className={`py-3 px-4 ${DesignTokens.typography.body} ${DesignTokens.text.primary} font-medium`}>{f.name}</td>
                  <td className={`py-3 px-4 ${DesignTokens.text.secondary}`}>{TYPE_LABELS[f.type]}</td>
                  <td className={`py-3 px-4 ${DesignTokens.text.secondary}`}>{f.required ? 'Sim' : 'Não'}</td>
                  <td className={`py-3 px-4 ${DesignTokens.text.secondary}`}>{scopeLabel(f)}</td>
                  <td className={`py-3 px-4 ${DesignTokens.text.secondary}`}>
                    <span className={DesignTokens.typography.bodySmall}>{f.canView.map((r) => JAP_ROLE_LABELS[r as keyof typeof JAP_ROLE_LABELS] ?? r).join(', ')}</span>
                    <span className="text-zinc-400"> / </span>
                    <span className={DesignTokens.typography.bodySmall}>{f.canEdit.map((r) => JAP_ROLE_LABELS[r as keyof typeof JAP_ROLE_LABELS] ?? r).join(', ')}</span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(f)}
                      className={`${DesignTokens.button.icon} hover:bg-red-50 hover:text-red-600`}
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
          <form onSubmit={handleAdd} className={clsx(DesignTokens.spacing.gap, 'max-h-[70vh] overflow-y-auto')}>
            <div>
              <label className={clsx('block', DesignTokens.typography.label)}>{`Nome`}</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className={clsx('mt-1 w-full px-3 py-2', DesignTokens.border.radius, DesignTokens.border.default, DesignTokens.typography.body, DesignTokens.bg.primary)}
                placeholder="Ex: Prioridade"
                required
              />
            </div>
            <div>
              <label className={clsx('block', DesignTokens.typography.label)}>{`Tipo`}</label>
              <select
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as MockCustomField['type'] }))}
                className={clsx('mt-1 w-full px-3 py-2', DesignTokens.border.radius, DesignTokens.border.default, DesignTokens.typography.body, DesignTokens.bg.primary)}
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
                className={clsx('rounded', DesignTokens.border.default)}
              />
              <label htmlFor="required" className={DesignTokens.typography.label}>Obrigatório</label>
            </div>

            <div>
              <label className={clsx('block', DesignTokens.typography.label)}>{`Aplicar a`}</label>
              <div className="mt-2 space-y-2">
                {(Object.keys(SCOPE_LABELS) as CustomFieldScope[]).map((scope) => (
                  <label key={scope} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="scope"
                      checked={form.scope === scope}
                      onChange={() => setForm((f) => ({ ...f, scope, projectIds: scope === 'todos' ? [] : f.projectIds }))}
                      className={DesignTokens.border.default}
                    />
                    <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.primary)}>{SCOPE_LABELS[scope]}</span>
                  </label>
                ))}
              </div>
            </div>

            {(form.scope === 'um_projeto' || form.scope === 'varios') && (
              <div>
                <label className={clsx('block', DesignTokens.typography.label)}>
                  {form.scope === 'um_projeto' ? 'Projeto' : 'Projetos'}
                </label>
                <div className={clsx('mt-2 max-h-40 overflow-y-auto space-y-1.5 p-2', DesignTokens.border.default, DesignTokens.border.radius)}>
                  {projectOptions.map((p) => (
                    <label key={p.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={form.projectIds.includes(p.id)}
                        onChange={() => toggleProject(p.id)}
                        className={clsx('rounded', DesignTokens.border.default)}
                      />
                      <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.primary)}>{p.nome}</span>
                      {(p as any).codigoInterno && (
                        <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>({(p as any).codigoInterno})</span>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className={clsx('block', DesignTokens.typography.label)}>{`Quem pode ver`}</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {JAP_ROLES.map((r) => (
                  <label key={r} className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={form.canView.includes(r)}
                      onChange={() => toggleRole('canView', r)}
                      className={clsx('rounded', DesignTokens.border.default)}
                    />
                    <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.primary)}>{JAP_ROLE_LABELS[r]}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className={clsx('block', DesignTokens.typography.label)}>{`Quem pode editar`}</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {JAP_ROLES.map((r) => (
                  <label key={r} className="inline-flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={form.canEdit.includes(r)}
                      onChange={() => toggleRole('canEdit', r)}
                      className={clsx('rounded', DesignTokens.border.default)}
                    />
                    <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.primary)}>{JAP_ROLE_LABELS[r]}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className={clsx('flex justify-end pt-2 sticky bottom-0', DesignTokens.spacing.gapSmall, DesignTokens.bg.primary)}>
              <button type="button" onClick={() => setShowAddModal(false)} className={DesignTokens.button.secondary}>
                Cancelar
              </button>
              <button type="submit" className={DesignTokens.button.primary}>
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
