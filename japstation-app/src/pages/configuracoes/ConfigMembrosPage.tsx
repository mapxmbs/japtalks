import React, { useState, useMemo } from 'react';
import { Navigate } from 'react-router-dom';
import { Plus, Trash2, Eye, Pencil, Power, ArrowDownAZ, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';
import type { MockMember, MemberRoleKey } from '@/data/mockConfiguracoes';
import { MOCK_MEMBERS as INITIAL_MEMBERS } from '@/data/mockConfiguracoes';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import clsx from 'clsx';

const ROLE_LABELS: Record<MemberRoleKey, string> = {
  HEAD: 'Head',
  DIRETORA: 'Diretora',
  DESENVOLVEDOR: 'Desenvolvedor',
  ESTAGIARIO: 'Estagiário',
  SUPORTE: 'Suporte',
  VISUALIZADOR: 'Visualizador',
};

const ROLE_OPTIONS: MemberRoleKey[] = ['HEAD', 'DIRETORA', 'DESENVOLVEDOR', 'ESTAGIARIO', 'SUPORTE', 'VISUALIZADOR'];

const MEMBER_FILTERS = [
  { id: 'az', label: 'A-Z', icon: ArrowDownAZ },
  { id: 'permissao', label: 'Permissão', icon: Shield },
] as const;

export function ConfigMembrosPage() {
  const { user } = useAuthGuard();
  
  const [members, setMembers] = useState<MockMember[]>(() => 
    INITIAL_MEMBERS.map(m => ({ ...m, active: m.active !== undefined ? m.active : true }))
  );
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MockMember | null>(null);
  const [viewMember, setViewMember] = useState<MockMember | null>(null);
  const [editMember, setEditMember] = useState<MockMember | null>(null);
  const [toggleActiveTarget, setToggleActiveTarget] = useState<MockMember | null>(null);
  const [form, setForm] = useState({ name: '', email: '', role: 'DESENVOLVEDOR' as MemberRoleKey });
  const [editForm, setEditForm] = useState<{ name: string; email: string; role: MemberRoleKey } | null>(null);
  
  // Verificação mais robusta de permissões - DEVE ESTAR ANTES DE QUALQUER RETURN
  const isAdminOrGerente = React.useMemo(() => {
    if (!user) return false;
    const role = (user.role || '').toUpperCase();
    const email = (user.email || '').toLowerCase();
    const name = (user.name || '').toLowerCase();
    
    // Verificar por email (admin padrão)
    if (email === 'admin@japura.com.br' || email.includes('admin')) return true;
    
    // Verificar por role
    return role === 'ADMIN' || role === 'GERENTE' || role === 'HEAD' || 
           role === 'ADMINISTRADOR' || name.includes('admin') || name.includes('gerente');
  }, [user]);

  if (!isAdminOrGerente) {
    return <Navigate to="/configuracoes" replace />;
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      toast.error('Preencha nome e e-mail.');
      return;
    }
    const newMember: MockMember = {
      id: `m-${Date.now()}`,
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,
      addedAt: new Date().toISOString(),
      active: true,
    };
    setMembers((prev) => [...prev, newMember]);
    setForm({ name: '', email: '', role: 'DESENVOLVEDOR' });
    setShowAddModal(false);
    toast.success('Membro adicionado.');
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    setMembers((prev) => prev.filter((m) => m.id !== deleteTarget.id));
    setDeleteTarget(null);
    toast.success('Membro removido.');
  };

  const handleToggleActive = () => {
    if (!toggleActiveTarget) return;
    setMembers((prev) =>
      prev.map((m) =>
        m.id === toggleActiveTarget.id ? { ...m, active: !m.active } : m
      )
    );
    const newStatus = !toggleActiveTarget.active;
    toast.success(newStatus ? 'Membro ativado.' : 'Membro desativado.');
    setToggleActiveTarget(null);
  };

  const openEdit = (m: MockMember) => {
    setEditMember(m);
    setEditForm({ name: m.name, email: m.email, role: m.role });
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editMember || !editForm) return;
    setMembers((prev) =>
      prev.map((m) =>
        m.id === editMember.id 
          ? { ...m, name: editForm.name.trim(), email: editForm.email.trim(), role: editForm.role, active: m.active !== undefined ? m.active : true } 
          : m
      )
    );
    setEditMember(null);
    setEditForm(null);
    toast.success('Membro atualizado.');
  };

  const isCurrentUser = (m: MockMember) => m.email === 'admin@japura.com.br';

  const displayMembers = useMemo(() => {
    let list = [...members];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)
      );
    }
    if (activeFilter === 'az') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    } else if (activeFilter === 'permissao') {
      list.sort((a, b) => a.role.localeCompare(b.role, 'pt-BR'));
    }
    return list;
  }, [members, search, activeFilter]);

  return (
    <div className={DesignTokens.spacing.section}>
      <PageToolbar
        filters={[...MEMBER_FILTERS]}
        activeFilter={activeFilter}
        onFilterChange={(id) => setActiveFilter((prev) => (prev === id ? '' : id))}
        searchPlaceholder="Buscar membro..."
        searchValue={search}
        onSearchChange={setSearch}
        showPrimaryAction={true}
        primaryActionLabel="Adicionar membro"
        onPrimaryAction={() => setShowAddModal(true)}
        primaryActionIcon={Plus}
      />

      <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding, 'overflow-hidden')}>
        <div className="overflow-x-auto">
          <table className={`w-full ${DesignTokens.typography.bodySmall}`}>
            <thead>
              <tr className={`border-0 ${DesignTokens.bg.tertiary}`}>
                <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Nome</th>
                <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>E-mail</th>
                <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Perfil</th>
                <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Status</th>
                <th className={`text-right py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {displayMembers.map((m) => (
                <tr key={m.id} className={clsx('border-0 hover:bg-zinc-50/80', !m.active && 'opacity-60')}>
                  <td className={`py-3 px-4 ${DesignTokens.typography.body} ${DesignTokens.text.primary} font-medium`}>{m.name}</td>
                  <td className={`py-3 px-4 ${DesignTokens.text.secondary}`}>{m.email}</td>
                  <td className="py-3 px-4">
                    <span
                      className={clsx(
                        DesignTokens.border.radiusSmall,
                        DesignTokens.bg.dark,
                        'inline-flex px-2.5 py-1',
                        DesignTokens.typography.bodySmall,
                        'font-medium text-white'
                      )}
                    >
                      {ROLE_LABELS[m.role]}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={clsx(
                      DesignTokens.border.radiusSmall,
                      'px-2.5 py-1',
                      DesignTokens.typography.bodySmall,
                      'font-medium',
                      m.active
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-zinc-200 text-zinc-800'
                    )}>
                      {m.active ? 'Ativo' : 'Desativado'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className={`flex items-center justify-end ${DesignTokens.spacing.gapSmall}`}>
                      <button
                        type="button"
                        onClick={() => setViewMember(m)}
                        className={DesignTokens.button.icon}
                        title="Visualizar"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(m)}
                        className={DesignTokens.button.icon}
                        title="Editar cargo"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      {!isCurrentUser(m) && (
                        <>
                          <button
                            type="button"
                            onClick={() => setToggleActiveTarget(m)}
                            className={clsx(
                              DesignTokens.button.icon,
                              m.active
                                ? 'hover:bg-amber-50 hover:text-amber-600'
                                : 'hover:bg-emerald-50 hover:text-emerald-600'
                            )}
                            title={m.active ? 'Desativar membro' : 'Ativar membro'}
                          >
                            <Power className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(m)}
                            className={`${DesignTokens.button.icon} hover:bg-red-50 hover:text-red-600`}
                            title="Excluir"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <Modal open title="Adicionar membro" onClose={() => setShowAddModal(false)}>
          <form onSubmit={handleAdd} className={DesignTokens.spacing.gap}>
            <div>
              <label className={`block ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Nome</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className={`mt-1 w-full ${DesignTokens.border.radius} ${DesignTokens.border.strong} px-3 py-2 ${DesignTokens.typography.body} ${DesignTokens.bg.primary}`}
                placeholder="Ex: Carla Souza"
                required
              />
            </div>
            <div>
              <label className={`block ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>E-mail</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className={`mt-1 w-full ${DesignTokens.border.radius} ${DesignTokens.border.strong} px-3 py-2 ${DesignTokens.typography.body} ${DesignTokens.bg.primary}`}
                placeholder="carla@empresa.com"
                required
              />
            </div>
            <div>
              <label className={`block ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Perfil</label>
              <select
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as MemberRoleKey }))}
                className={`mt-1 w-full ${DesignTokens.border.radius} ${DesignTokens.border.strong} px-3 py-2 ${DesignTokens.typography.body} ${DesignTokens.bg.primary}`}
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </select>
            </div>
            <div className={`flex justify-end ${DesignTokens.spacing.gapSmall} pt-2`}>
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

      {viewMember && (
        <Modal open title="Visualizar membro" onClose={() => setViewMember(null)}>
          <div className={DesignTokens.spacing.gap}>
            <div>
              <p className={`${DesignTokens.typography.sectionSubtitle} ${DesignTokens.text.tertiary}`}>Nome</p>
              <p className={`mt-0.5 ${DesignTokens.typography.body} ${DesignTokens.text.primary} font-medium`}>{viewMember.name}</p>
            </div>
            <div>
              <p className={`${DesignTokens.typography.sectionSubtitle} ${DesignTokens.text.tertiary}`}>E-mail</p>
              <p className={`mt-0.5 ${DesignTokens.text.secondary}`}>{viewMember.email}</p>
            </div>
            <div>
              <p className={`${DesignTokens.typography.sectionSubtitle} ${DesignTokens.text.tertiary}`}>Perfil</p>
              <p className="mt-1">
                <span
                  className={clsx(
                    DesignTokens.border.radiusSmall,
                    DesignTokens.bg.dark,
                    'inline-flex px-2.5 py-1',
                    DesignTokens.typography.bodySmall,
                    'font-medium text-white'
                  )}
                >
                  {ROLE_LABELS[viewMember.role]}
                </span>
              </p>
            </div>
            <div>
              <p className={`${DesignTokens.typography.sectionSubtitle} ${DesignTokens.text.tertiary}`}>Status</p>
              <p className="mt-1">
                <span
                  className={clsx(
                    DesignTokens.border.radiusSmall,
                    'px-2.5 py-1',
                    DesignTokens.typography.bodySmall,
                    'font-medium',
                    viewMember.active ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-200 text-zinc-800'
                  )}
                >
                  {viewMember.active ? 'Ativo' : 'Desativado'}
                </span>
              </p>
            </div>
            <div className={`flex justify-end pt-2`}>
              <button
                type="button"
                onClick={() => setViewMember(null)}
                className={DesignTokens.button.primary}
              >
                Fechar
              </button>
            </div>
          </div>
        </Modal>
      )}

      {editMember && editForm && (
        <Modal open title="Editar membro" onClose={() => { setEditMember(null); setEditForm(null); }}>
          <form onSubmit={saveEdit} className={DesignTokens.spacing.gap}>
            <div>
              <label className={`block ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Nome</label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm((f) => f ? { ...f, name: e.target.value } : null)}
                className={`mt-1 w-full ${DesignTokens.border.radius} ${DesignTokens.border.strong} px-3 py-2 ${DesignTokens.typography.body} ${DesignTokens.bg.primary}`}
                required
              />
            </div>
            <div>
              <label className={`block ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>E-mail</label>
              <input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm((f) => f ? { ...f, email: e.target.value } : null)}
                className={`mt-1 w-full ${DesignTokens.border.radius} ${DesignTokens.border.strong} px-3 py-2 ${DesignTokens.typography.body} ${DesignTokens.bg.primary}`}
                required
              />
            </div>
            <div>
              <label className={`block ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Perfil</label>
              <select
                value={editForm.role}
                onChange={(e) => setEditForm((f) => f ? { ...f, role: e.target.value as MemberRoleKey } : null)}
                className={`mt-1 w-full ${DesignTokens.border.radius} ${DesignTokens.border.strong} px-3 py-2 ${DesignTokens.typography.body} ${DesignTokens.bg.primary}`}
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </select>
            </div>
            <div className={`flex justify-end ${DesignTokens.spacing.gapSmall} pt-2`}>
              <button
                type="button"
                onClick={() => { setEditMember(null); setEditForm(null); }}
                className={DesignTokens.button.secondary}
              >
                Cancelar
              </button>
              <button type="submit" className={DesignTokens.button.primary}>
                Salvar
              </button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Excluir membro"
        message={deleteTarget ? <>Remover <strong>{deleteTarget.name}</strong> do módulo? Esta ação não pode ser desfeita.</> : ''}
        confirmLabel="Excluir"
        variant="danger"
      />

      <ConfirmDialog
        open={!!toggleActiveTarget}
        onClose={() => setToggleActiveTarget(null)}
        onConfirm={handleToggleActive}
        title={toggleActiveTarget?.active ? 'Desativar membro' : 'Ativar membro'}
        message={toggleActiveTarget ? (
          toggleActiveTarget.active ? (
            <>Desativar <strong>{toggleActiveTarget.name}</strong>? O membro não poderá mais acessar o módulo.</>
          ) : (
            <>Ativar <strong>{toggleActiveTarget.name}</strong>? O membro poderá acessar o módulo novamente.</>
          )
        ) : ''}
        confirmLabel={toggleActiveTarget?.active ? 'Desativar' : 'Ativar'}
        variant={toggleActiveTarget?.active ? 'danger' : 'default'}
      />
    </div>
  );
}
