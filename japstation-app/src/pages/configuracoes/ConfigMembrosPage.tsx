import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { Plus, Trash2, Eye, Power, ArrowDownAZ, Shield, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';
import { teamService, type AccessMember } from '@/services/team.service';
import { JAP_ROLES, JAP_ROLE_LABELS } from '@/services/permissions.service';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Skeleton } from '@/components/ui/Skeleton';
import clsx from 'clsx';

const MEMBER_FILTERS = [
  { id: 'az', label: 'A-Z', icon: ArrowDownAZ },
  { id: 'permissao', label: 'Papel', icon: Shield },
] as const;

const JAP_ROLE_COLORS: Record<string, string> = {
  HEAD: 'bg-violet-100 text-violet-800',
  DIRETORA: 'bg-blue-100 text-blue-800',
  DESENVOLVEDOR: 'bg-cyan-100 text-cyan-800',
  ESTAGIARIO: 'bg-yellow-100 text-yellow-800',
  SUPORTE: 'bg-orange-100 text-orange-800',
  VISUALIZADOR: 'bg-zinc-200 text-zinc-700',
  MEMBRO: 'bg-zinc-200 text-zinc-700',
};

function japRoleLabel(role: string) {
  return JAP_ROLE_LABELS[role as keyof typeof JAP_ROLE_LABELS] ?? role ?? 'Membro';
}

export function ConfigMembrosPage() {
  const { user } = useAuthGuard();

  const isAdminOrGerente = React.useMemo(() => {
    if (!user) return false;
    const role = (user.role || '').toUpperCase();
    const email = (user.email || '').toLowerCase();
    const name = (user.name || '').toLowerCase();
    if (email === 'admin@japura.com.br' || email.includes('admin')) return true;
    return role === 'ADMIN' || role === 'GERENTE' || role === 'HEAD' ||
      role === 'ADMINISTRADOR' || name.includes('admin') || name.includes('gerente');
  }, [user]);

  const [members, setMembers] = useState<AccessMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AccessMember | null>(null);
  const [viewMember, setViewMember] = useState<AccessMember | null>(null);
  const [toggleTarget, setToggleTarget] = useState<AccessMember | null>(null);
  const [addEmail, setAddEmail] = useState('');
  const [addJapRole, setAddJapRole] = useState<string>('MEMBRO');
  const [saving, setSaving] = useState(false);

  // role edit inline
  const [editingRole, setEditingRole] = useState<string | null>(null);
  const [editRoleValue, setEditRoleValue] = useState<string>('');

  const loadMembers = useCallback(() => {
    setLoading(true);
    teamService
      .listAccess()
      .then((res) => {
        const data = (res.data as { data?: AccessMember[] })?.data ?? [];
        setMembers(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        toast.error('Erro ao carregar membros.');
        setMembers([]);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (isAdminOrGerente) loadMembers();
  }, [isAdminOrGerente, loadMembers]);

  if (!isAdminOrGerente) {
    return <Navigate to="/configuracoes" replace />;
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addEmail.trim()) {
      toast.error('Informe o e-mail do usuário.');
      return;
    }
    setSaving(true);
    try {
      await teamService.grantAccess(addEmail.trim(), addJapRole);
      toast.success('Acesso concedido com sucesso!');
      setAddEmail('');
      setAddJapRole('MEMBRO');
      setShowAddModal(false);
      loadMembers();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Erro ao adicionar membro.';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await teamService.revokeAccess(deleteTarget.userId);
      toast.success('Acesso revogado com sucesso.');
      setDeleteTarget(null);
      loadMembers();
    } catch {
      toast.error('Erro ao revogar acesso.');
    }
  };

  const handleToggleActive = async () => {
    if (!toggleTarget) return;
    try {
      await teamService.updateAccess(toggleTarget.userId, !toggleTarget.hasAccess);
      const newStatus = !toggleTarget.hasAccess;
      toast.success(newStatus ? 'Membro ativado.' : 'Membro desativado.');
      setToggleTarget(null);
      loadMembers();
    } catch {
      toast.error('Erro ao alterar status do membro.');
    }
  };

  const handleSaveRole = async (userId: string) => {
    try {
      await teamService.updateAccess(userId, true, editRoleValue);
      setMembers((prev) =>
        prev.map((m) => (m.userId === userId ? { ...m, japRole: editRoleValue } : m))
      );
      toast.success('Papel atualizado.');
      setEditingRole(null);
    } catch {
      toast.error('Erro ao atualizar papel.');
    }
  };

  const isCurrentUser = (m: AccessMember) => m.userId === user?.id;

  const displayMembers = useMemo(() => {
    let list = [...members];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (m) => m.name.toLowerCase().includes(q) || (m.email || '').toLowerCase().includes(q)
      );
    }
    if (activeFilter === 'az') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    } else if (activeFilter === 'permissao') {
      list.sort((a, b) => (a.japRole || '').localeCompare(b.japRole || '', 'pt-BR'));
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
        rightActions={
          <button
            type="button"
            onClick={loadMembers}
            disabled={loading}
            className={DesignTokens.button.icon}
            title="Recarregar"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        }
      />

      <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding, 'overflow-hidden')}>
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-12 rounded-lg" />)}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={`w-full ${DesignTokens.typography.bodySmall}`}>
              <thead>
                <tr className={`border-0 ${DesignTokens.bg.tertiary}`}>
                  <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Nome</th>
                  <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>E-mail</th>
                  <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Papel JapStation</th>
                  <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Acesso</th>
                  <th className={`text-right py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {displayMembers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center">
                      <p className={clsx(DesignTokens.text.secondary, 'font-medium')}>Nenhum membro encontrado.</p>
                      <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>
                        {search ? 'Tente outro termo de busca.' : 'Adicione o primeiro membro clicando em "Adicionar membro".'}
                      </p>
                    </td>
                  </tr>
                ) : displayMembers.map((m) => (
                  <tr key={m.id} className={clsx('border-0 hover:bg-zinc-50/80', !m.hasAccess && 'opacity-60')}>
                    <td className={`py-3 px-4 ${DesignTokens.typography.body} ${DesignTokens.text.primary} font-medium`}>{m.name}</td>
                    <td className={`py-3 px-4 ${DesignTokens.text.secondary}`}>{m.email}</td>
                    <td className="py-3 px-4">
                      {editingRole === m.userId ? (
                        <div className="flex items-center gap-2">
                          <select
                            value={editRoleValue}
                            onChange={(e) => setEditRoleValue(e.target.value)}
                            className="text-sm border border-zinc-300 rounded-md px-2 py-1 bg-white focus:ring-1 focus:ring-zinc-400"
                            autoFocus
                          >
                            {JAP_ROLES.map((r) => (
                              <option key={r} value={r}>{japRoleLabel(r)}</option>
                            ))}
                            <option value="MEMBRO">Membro</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleSaveRole(m.userId)}
                            className="text-xs text-emerald-600 font-medium hover:underline"
                          >
                            Salvar
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingRole(null)}
                            className="text-xs text-zinc-400 hover:underline"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          title="Clique para editar papel"
                          onClick={() => {
                            if (!isCurrentUser(m)) {
                              setEditingRole(m.userId);
                              setEditRoleValue(m.japRole || 'MEMBRO');
                            }
                          }}
                          disabled={isCurrentUser(m)}
                          className={clsx(
                            'inline-flex px-2.5 py-1 rounded text-xs font-medium transition-opacity',
                            JAP_ROLE_COLORS[m.japRole] ?? 'bg-zinc-200 text-zinc-700',
                            !isCurrentUser(m) && 'hover:opacity-80 cursor-pointer',
                            isCurrentUser(m) && 'cursor-default'
                          )}
                        >
                          {japRoleLabel(m.japRole || 'MEMBRO')}
                        </button>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={clsx(
                        DesignTokens.border.radiusSmall, 'px-2.5 py-1',
                        DesignTokens.typography.bodySmall, 'font-medium',
                        m.hasAccess ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-200 text-zinc-800'
                      )}>
                        {m.hasAccess ? 'Ativo' : 'Desativado'}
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
                        {!isCurrentUser(m) && (
                          <>
                            <button
                              type="button"
                              onClick={() => setToggleTarget(m)}
                              className={clsx(
                                DesignTokens.button.icon,
                                m.hasAccess ? 'hover:bg-amber-50 hover:text-amber-600' : 'hover:bg-emerald-50 hover:text-emerald-600'
                              )}
                              title={m.hasAccess ? 'Desativar acesso' : 'Ativar acesso'}
                            >
                              <Power className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(m)}
                              className={`${DesignTokens.button.icon} hover:bg-red-50 hover:text-red-600`}
                              title="Revogar acesso"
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
        )}
      </div>

      {/* Modal: adicionar membro */}
      {showAddModal && (
        <Modal open title="Adicionar membro" onClose={() => { setShowAddModal(false); setAddEmail(''); setAddJapRole('MEMBRO'); }}>
          <form onSubmit={handleAdd} className={DesignTokens.spacing.gap}>
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary)}>
              O usuário precisa estar cadastrado na plataforma. Informe o e-mail para conceder acesso ao JapStation.
            </p>
            <div>
              <label className={`block ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>E-mail</label>
              <input
                type="email"
                value={addEmail}
                onChange={(e) => setAddEmail(e.target.value)}
                className={`mt-1 w-full ${DesignTokens.border.radius} ${DesignTokens.border.strong} px-3 py-2 ${DesignTokens.typography.body} ${DesignTokens.bg.primary}`}
                placeholder="usuario@empresa.com"
                required
                autoFocus
              />
            </div>
            <div>
              <label className={`block ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Papel no JapStation</label>
              <select
                value={addJapRole}
                onChange={(e) => setAddJapRole(e.target.value)}
                className={`mt-1 w-full ${DesignTokens.border.radius} ${DesignTokens.border.strong} px-3 py-2 ${DesignTokens.typography.body} ${DesignTokens.bg.primary}`}
              >
                <option value="MEMBRO">Membro (padrão)</option>
                {JAP_ROLES.map((r) => (
                  <option key={r} value={r}>{japRoleLabel(r)}</option>
                ))}
              </select>
            </div>
            <div className={`flex justify-end ${DesignTokens.spacing.gapSmall} pt-2`}>
              <button type="button" onClick={() => { setShowAddModal(false); setAddEmail(''); setAddJapRole('MEMBRO'); }} className={DesignTokens.button.secondary}>
                Cancelar
              </button>
              <button type="submit" disabled={saving} className={clsx(DesignTokens.button.primary, 'disabled:opacity-50')}>
                {saving ? 'Adicionando...' : 'Adicionar'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: visualizar membro */}
      {viewMember && (
        <Modal open title="Detalhes do membro" onClose={() => setViewMember(null)}>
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
              <p className={`${DesignTokens.typography.sectionSubtitle} ${DesignTokens.text.tertiary}`}>Papel JapStation</p>
              <span className={clsx(
                'inline-flex px-2.5 py-1 mt-1 rounded text-xs font-medium',
                JAP_ROLE_COLORS[viewMember.japRole] ?? 'bg-zinc-200 text-zinc-700'
              )}>
                {japRoleLabel(viewMember.japRole || 'MEMBRO')}
              </span>
            </div>
            <div>
              <p className={`${DesignTokens.typography.sectionSubtitle} ${DesignTokens.text.tertiary}`}>Acesso JapStation</p>
              <span className={clsx(DesignTokens.border.radiusSmall, 'px-2.5 py-1 mt-1 inline-flex', DesignTokens.typography.bodySmall, 'font-medium', viewMember.hasAccess ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-200 text-zinc-800')}>
                {viewMember.hasAccess ? 'Ativo' : 'Desativado'}
              </span>
            </div>
            <div>
              <p className={`${DesignTokens.typography.sectionSubtitle} ${DesignTokens.text.tertiary}`}>Adicionado em</p>
              <p className={`mt-0.5 ${DesignTokens.text.secondary}`}>
                {new Date(viewMember.addedAt).toLocaleDateString('pt-BR')}
              </p>
            </div>
            <div className="flex justify-end pt-2">
              <button type="button" onClick={() => setViewMember(null)} className={DesignTokens.button.primary}>Fechar</button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Revogar acesso"
        message={deleteTarget ? <>Revogar acesso de <strong>{deleteTarget.name}</strong> ao JapStation? Esta ação pode ser revertida adicionando o usuário novamente.</> : ''}
        confirmLabel="Revogar"
        variant="danger"
      />

      <ConfirmDialog
        open={!!toggleTarget}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleToggleActive}
        title={toggleTarget?.hasAccess ? 'Desativar acesso' : 'Ativar acesso'}
        message={toggleTarget ? (
          toggleTarget.hasAccess
            ? <>Desativar acesso de <strong>{toggleTarget.name}</strong>? O membro não poderá acessar o JapStation.</>
            : <>Ativar acesso de <strong>{toggleTarget.name}</strong>? O membro poderá acessar o JapStation novamente.</>
        ) : ''}
        confirmLabel={toggleTarget?.hasAccess ? 'Desativar' : 'Ativar'}
        variant={toggleTarget?.hasAccess ? 'danger' : 'default'}
      />
    </div>
  );
}
