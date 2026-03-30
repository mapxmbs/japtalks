import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { Plus, Trash2, Eye, Power, ArrowDownAZ, Shield, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';
import { teamService, type AccessMember, type AccessCandidate } from '@/services/team.service';
import { isJapStationElevatedUser } from '@/utils/japstationRoles';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Skeleton } from '@/components/ui/Skeleton';
import clsx from 'clsx';

const MEMBER_FILTERS = [
  { id: 'az', label: 'A-Z', icon: ArrowDownAZ },
  { id: 'permissao', label: 'Permissão', icon: Shield },
] as const;

/** Alinhado a `JAPSTATION_GRANTABLE_USER_ROLES` no backend (team/access POST). */
const GRANT_ROLE_OPTIONS: { value: string; label: string }[] = [
  { value: 'user', label: 'Membro' },
  { value: 'manager', label: 'Gerente' },
  { value: 'pm', label: 'PM / Gestão de projeto' },
  { value: 'tech_lead', label: 'Tech lead' },
  { value: 'scrum_master', label: 'Scrum master' },
  { value: 'developer', label: 'Desenvolvedor' },
  { value: 'designer', label: 'Designer (UX/UI)' },
  { value: 'qa', label: 'QA / Qualidade' },
  { value: 'analyst', label: 'Analista' },
  { value: 'head', label: 'Head' },
];

const PLATFORM_ROLE_LABEL: Record<string, string> = {
  ...Object.fromEntries(GRANT_ROLE_OPTIONS.map(({ value, label }) => [value, label])),
  admin: 'Administrador',
};

function formatPlatformRole(role: string): string {
  const k = (role || '').toLowerCase();
  return PLATFORM_ROLE_LABEL[k] ?? role;
}

export function ConfigMembrosPage() {
  const { user } = useAuthGuard();

  const canManageMembros = React.useMemo(() => isJapStationElevatedUser(user), [user]);
  const isPlatformAdmin = React.useMemo(
    () => (user?.role || '').toLowerCase() === 'admin',
    [user?.role]
  );

  const [members, setMembers] = useState<AccessMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AccessMember | null>(null);
  const [viewMember, setViewMember] = useState<AccessMember | null>(null);
  const [toggleTarget, setToggleTarget] = useState<AccessMember | null>(null);
  const [candidates, setCandidates] = useState<AccessCandidate[]>([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('user');
  const [saving, setSaving] = useState(false);

  const loadMembers = useCallback(() => {
    setLoading(true);
    teamService.listAccess()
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
    if (canManageMembros) loadMembers();
  }, [canManageMembros, loadMembers]);

  useEffect(() => {
    if (!showAddModal || !canManageMembros) return;
    setLoadingCandidates(true);
    teamService
      .listAccessCandidates()
      .then((res) => {
        const data = (res.data as { data?: AccessCandidate[] })?.data ?? [];
        setCandidates(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        toast.error('Erro ao carregar usuários disponíveis.');
        setCandidates([]);
      })
      .finally(() => setLoadingCandidates(false));
  }, [showAddModal, canManageMembros]);

  if (!canManageMembros) {
    return <Navigate to="/configuracoes" replace />;
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) {
      toast.error('Selecione um usuário.');
      return;
    }
    setSaving(true);
    try {
      await teamService.grantAccess({ userId: selectedUserId, role: selectedRole });
      toast.success('Acesso concedido com sucesso!');
      setSelectedUserId('');
      setSelectedRole('user');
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
        showPrimaryAction={canManageMembros}
        primaryActionLabel="Adicionar membro"
        onPrimaryAction={() => setShowAddModal(true)}
        primaryActionIcon={Plus}
        rightActions={
          <button
            type="button"
            onClick={loadMembers}
            className={DesignTokens.button.icon}
            title="Recarregar"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        }
      />

      <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding, 'overflow-hidden')}>
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={`w-full ${DesignTokens.typography.bodySmall}`}>
              <thead>
                <tr className={`border-0 ${DesignTokens.bg.tertiary}`}>
                  <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Nome</th>
                  <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>E-mail</th>
                  <th className={`text-left py-3 px-4 ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Perfil</th>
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
                ) : (
                  displayMembers.map((m) => (
                    <tr key={m.id} className={clsx('border-0 hover:bg-zinc-50/80', !m.hasAccess && 'opacity-60')}>
                      <td className={`py-3 px-4 ${DesignTokens.typography.body} ${DesignTokens.text.primary} font-medium`}>{m.name}</td>
                      <td className={`py-3 px-4 ${DesignTokens.text.secondary}`}>{m.email}</td>
                      <td className="py-3 px-4">
                        <span
                          className={clsx(
                            DesignTokens.border.radiusSmall,
                            DesignTokens.bg.dark,
                            'inline-flex px-2.5 py-1',
                            DesignTokens.typography.onDarkSurface
                          )}
                        >
                          {formatPlatformRole(m.role)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={clsx(
                            DesignTokens.border.radiusSmall,
                            'px-2.5 py-1',
                            DesignTokens.typography.bodySmall,
                            'font-medium',
                            m.hasAccess ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-200 text-zinc-800'
                          )}
                        >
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
                                  m.hasAccess
                                    ? 'hover:bg-amber-50 hover:text-amber-600'
                                    : 'hover:bg-emerald-50 hover:text-emerald-600'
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: adicionar membro */}
      {showAddModal && (
        <Modal
          open
          title="Adicionar membro"
          onClose={() => {
            setShowAddModal(false);
            setSelectedUserId('');
            setSelectedRole('user');
          }}
        >
          <form onSubmit={handleAdd} className={DesignTokens.spacing.gap}>
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary)}>
              Escolha um usuário já cadastrado na plataforma que ainda não tenha acesso ativo ao JapStation e defina o perfil
              (permissão na plataforma). Apenas administradores e heads podem incluir membros aqui.
            </p>
            <div>
              <label className={`block ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Usuário</label>
              {loadingCandidates ? (
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2', DesignTokens.text.secondary)}>Carregando…</p>
              ) : (
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className={`mt-1 w-full ${DesignTokens.border.radius} ${DesignTokens.border.strong} px-3 py-2 ${DesignTokens.typography.body} ${DesignTokens.bg.primary}`}
                  required
                >
                  <option value="">Selecione…</option>
                  {candidates.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.email ? ` — ${c.email}` : ''}
                    </option>
                  ))}
                </select>
              )}
              {!loadingCandidates && candidates.length === 0 && (
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2', DesignTokens.text.secondary)}>
                  Não há usuários ativos pendentes de acesso. Todos já possuem entrada ao JapStation ou não há outros cadastros.
                </p>
              )}
            </div>
            <div>
              <label className={`block ${DesignTokens.typography.label} ${DesignTokens.text.primary}`}>Perfil no JapStation</label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className={`mt-1 w-full ${DesignTokens.border.radius} ${DesignTokens.border.strong} px-3 py-2 ${DesignTokens.typography.body} ${DesignTokens.bg.primary}`}
              >
                {GRANT_ROLE_OPTIONS.filter((opt) => isPlatformAdmin || opt.value !== 'head').map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {!isPlatformAdmin && (
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1', DesignTokens.text.tertiary)}>
                  Somente administradores podem atribuir perfil Head.
                </p>
              )}
            </div>
            <div className={`flex justify-end ${DesignTokens.spacing.gapSmall} pt-2`}>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setSelectedUserId('');
                  setSelectedRole('user');
                }}
                className={DesignTokens.button.secondary}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving || !selectedUserId || candidates.length === 0}
                className={clsx(DesignTokens.button.primary, 'disabled:opacity-50')}
              >
                {saving ? 'Adicionando...' : 'Conceder acesso'}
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
              <p className={`${DesignTokens.typography.sectionSubtitle} ${DesignTokens.text.tertiary}`}>Perfil</p>
              <p className="mt-1">
                <span
                  className={clsx(
                    DesignTokens.border.radiusSmall,
                    DesignTokens.bg.dark,
                    'inline-flex px-2.5 py-1',
                    DesignTokens.typography.onDarkSurface
                  )}
                >
                  {formatPlatformRole(viewMember.role)}
                </span>
              </p>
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
