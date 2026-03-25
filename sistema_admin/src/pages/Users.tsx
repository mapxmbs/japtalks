import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Plus,
  Download,
  Edit,
  Trash2,
  Users as UsersIcon,
  CheckCircle,
  XCircle,
  UserCheck,
  UserX,
  Shield,
  ArrowUpDown,
  Check,
} from 'lucide-react';
import { User, UserCreateRequest, UserUpdateRequest } from '../types/user';
import { UserCreateModal } from '../components/users/UserCreateModal';
import { UserEditModal } from '../components/users/UserEditModal';
import axios from 'axios';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { buildApiUrl, getAuthHeaders } from '../utils/apiConfig';
import { DesignTokens, LoadingSpinner, PageToolbar, type PageToolbarProps } from '@japhub/shared';

export const Users: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [cardFilter, setCardFilter] = useState<'total' | 'users' | 'admins' | 'active' | 'inactive'>('total');
  const [sortBy, setSortBy] = useState<'az' | 'za' | 'newest' | 'oldest' | 'lastLogin'>('newest');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const sortOptions = [
    { id: 'az' as const, label: 'Nome A–Z' },
    { id: 'za' as const, label: 'Nome Z–A' },
    { id: 'newest' as const, label: 'Mais recente' },
    { id: 'oldest' as const, label: 'Mais antigo' },
    { id: 'lastLogin' as const, label: 'Último login' },
  ];

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setIsLoading(true);
      const response = await axios.get(buildApiUrl('/users'), {
        headers: { ...getAuthHeaders() },
      });
      if (response.data.success) {
        setUsers(response.data.data);
      } else {
        toast.error('Erro ao carregar usuários');
      }
    } catch (error: any) {
      console.error('Erro ao carregar usuários:', error);
      toast.error(error.response?.data?.message || 'Erro ao carregar usuários');
    } finally {
      setIsLoading(false);
    }
  };

  const sortUsers = useCallback((list: User[]) => {
    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'az':
          return a.name.localeCompare(b.name, 'pt-BR');
        case 'za':
          return b.name.localeCompare(a.name, 'pt-BR');
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'lastLogin': {
          const aLogin = a.lastLoginAt ? new Date(a.lastLoginAt).getTime() : 0;
          const bLogin = b.lastLoginAt ? new Date(b.lastLoginAt).getTime() : 0;
          return bLogin - aLogin;
        }
        case 'newest':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
  }, [sortBy]);

  const filteredUsers = sortUsers(users.filter((user) => {
    const matchesCard =
      cardFilter === 'total' ||
      (cardFilter === 'users' && user.role === 'user') ||
      (cardFilter === 'admins' && user.role === 'admin') ||
      (cardFilter === 'active' && user.isActive) ||
      (cardFilter === 'inactive' && !user.isActive);
    const matchesSearch =
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.department && user.department.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCard && matchesSearch;
  }));

  const handleCreateUser = async (data: UserCreateRequest) => {
    try {
      const requestData: Record<string, unknown> = {
        email: data.email,
        name: data.name,
        role: data.role,
        department: data.department,
      };
      if (!data.isPendingGoogleAuth && data.password) {
        requestData.password = data.password;
      }
      const response = await axios.post(buildApiUrl('/users'), requestData, {
        headers: { ...getAuthHeaders() },
      });
      if (response.data.success) {
        toast.success(
          data.isPendingGoogleAuth
            ? 'Usuário pendente criado. Aguardando autenticação Google.'
            : 'Usuário criado com sucesso!'
        );
        setIsCreateModalOpen(false);
        loadUsers();
      } else {
        toast.error(response.data.message || 'Erro ao criar usuário');
      }
    } catch (error: any) {
      console.error('Erro ao criar usuário:', error);
      toast.error(error.response?.data?.message || 'Erro ao criar usuário');
    }
  };

  const handleUpdateUser = async (userId: string, data: UserUpdateRequest) => {
    try {
      const response = await axios.put(buildApiUrl(`/users/${userId}`), data, {
        headers: { ...getAuthHeaders() },
      });
      if (response.data.success) {
        toast.success('Usuário atualizado com sucesso!');
        setIsEditModalOpen(false);
        setSelectedUser(null);
        loadUsers();
      } else {
        toast.error(response.data.message || 'Erro ao atualizar usuário');
      }
    } catch (error: any) {
      console.error('Erro ao atualizar usuário:', error);
      toast.error(error.response?.data?.message || 'Erro ao atualizar usuário');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir este usuário?')) return;
    try {
      const response = await axios.delete(buildApiUrl(`/users/${userId}`), {
        headers: { ...getAuthHeaders() },
      });
      if (response.data.success) {
        toast.success('Usuário excluído com sucesso!');
        loadUsers();
      } else {
        toast.error(response.data.message || 'Erro ao excluir usuário');
      }
    } catch (error: any) {
      console.error('Erro ao excluir usuário:', error);
      toast.error(error.response?.data?.message || 'Erro ao excluir usuário');
    }
  };

  const handleToggleStatus = async (userId: string) => {
    const user = users.find((u) => u.id === userId);
    if (!user) return;
    try {
      const response = await axios.put(
        buildApiUrl(`/users/${userId}`),
        { isActive: !user.isActive },
        { headers: { ...getAuthHeaders() } }
      );
      if (response.data.success) {
        toast.success(`Usuário ${user.isActive ? 'desativado' : 'ativado'} com sucesso!`);
        loadUsers();
      } else {
        toast.error(response.data.message || 'Erro ao atualizar status');
      }
    } catch (error: any) {
      console.error('Erro ao atualizar status:', error);
      toast.error(error.response?.data?.message || 'Erro ao atualizar status');
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin':
        return 'Administrador';
      case 'user':
        return 'Usuário';
      default:
        return role;
    }
  };

  const total = users.length;
  const regularUsers = users.filter((u) => u.role === 'user').length;
  const admins = users.filter((u) => u.role === 'admin').length;
  const active = users.filter((u) => u.isActive).length;
  const inactive = users.filter((u) => !u.isActive).length;

  const pillBase = clsx(
    'flex-shrink-0 h-10 inline-flex items-center gap-2 px-3 text-sm font-medium',
    DesignTokens.border.radiusSmall,
    DesignTokens.animation.transition,
    DesignTokens.bg.secondary, 'border-0 shadow-sm',
    DesignTokens.text.primary,
    'hover:bg-zinc-200/70'
  );


  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-[60vh]">
        <LoadingSpinner />
      </div>
    );
  }

  const filterOptions: PageToolbarProps['filters'] = [
    { id: 'total', label: 'Total', icon: UsersIcon as any, badge: total },
    { id: 'users', label: 'Usuários', icon: UsersIcon as any, badge: regularUsers },
    { id: 'admins', label: 'Admins', icon: Shield as any, badge: admins },
    { id: 'active', label: 'Ativos', icon: UserCheck as any, badge: active },
    { id: 'inactive', label: 'Inativos', icon: UserX as any, badge: inactive },
  ];

  const handleExport = () => {
    const headers = ['Nome', 'Email', 'Perfil', 'Departamento', 'Status', 'Último Login', 'Criado em'];
    const rows = filteredUsers.map((u) => [
      u.name,
      u.email,
      getRoleLabel(u.role),
      u.department || '',
      u.isActive ? 'Ativo' : 'Inativo',
      u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString('pt-BR') : 'Nunca',
      new Date(u.createdAt).toLocaleDateString('pt-BR'),
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `usuarios-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${filteredUsers.length} usuários exportados`);
  };

  return (
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0')}>
      <PageToolbar
        filters={filterOptions}
        activeFilter={cardFilter}
        onFilterChange={(id) => setCardFilter(id as typeof cardFilter)}
        searchPlaceholder="Buscar por nome, e-mail ou departamento..."
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        primaryActionIcon={Plus as PageToolbarProps['primaryActionIcon']}
        primaryActionLabel="Novo Usuário"
        onPrimaryAction={() => setIsCreateModalOpen(true)}
        showPrimaryAction
        customActions={
          <>
            <div ref={sortRef} className="relative">
              <button
                type="button"
                onClick={() => setSortMenuOpen((v) => !v)}
                className={clsx(pillBase, sortMenuOpen && 'bg-zinc-200/70')}
              >
                <ArrowUpDown className="h-4 w-4 flex-shrink-0" strokeWidth={2} />
                <span>{sortOptions.find((o) => o.id === sortBy)?.label}</span>
              </button>
              {sortMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 z-50 min-w-[180px] rounded-xl bg-white ring-1 ring-zinc-200/70 shadow-lg py-1">
                  {sortOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => { setSortBy(opt.id); setSortMenuOpen(false); }}
                      className={clsx(
                        'w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors text-left',
                        sortBy === opt.id
                          ? 'bg-zinc-100 text-zinc-900 font-medium'
                          : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900',
                      )}
                    >
                      <Check className={clsx('h-3.5 w-3.5 flex-shrink-0', sortBy === opt.id ? 'opacity-100' : 'opacity-0')} strokeWidth={2.5} />
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button type="button" onClick={handleExport} className={pillBase}>
              <Download className="h-4 w-4 flex-shrink-0" strokeWidth={2} />
              <span>Exportar</span>
            </button>
          </>
        }
      />

      <section className="overflow-hidden rounded-xl bg-zinc-50 ring-1 ring-zinc-200/70">
        {filteredUsers.length > 0 ? (
          <ul className="divide-y divide-zinc-200/60">
            {filteredUsers.map((user) => (
              <li
                key={user.id}
                className={clsx(
                  'flex items-center gap-4 px-4 py-3 group',
                  DesignTokens.animation.transition,
                  'hover:bg-zinc-100/60',
                )}
              >
                <div className={clsx(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                  user.role === 'admin' ? 'bg-zinc-800 text-white' : 'bg-zinc-200 text-zinc-600',
                )}>
                  {user?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?'}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-zinc-900 truncate">{user?.name || 'N/A'}</p>
                    <span className={clsx(
                      'inline-flex shrink-0 items-center px-2 py-0.5 text-[11px] font-semibold rounded-md ring-1 ring-inset',
                      user.role === 'admin'
                        ? 'bg-zinc-800 text-white ring-zinc-700'
                        : (user.role as string) === 'manager'
                          ? 'bg-amber-50 text-amber-700 ring-amber-200'
                          : 'bg-zinc-100 text-zinc-600 ring-zinc-200',
                    )}>
                      {getRoleLabel(user.role)}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 truncate mt-0.5">{user?.email || 'N/A'}</p>
                </div>

                <div className="hidden sm:flex items-center gap-3 shrink-0 text-sm text-zinc-500">
                  {user.department && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-600">
                      {user.department}
                    </span>
                  )}
                  <span className={clsx(
                    'inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md ring-1 ring-inset',
                    user.isActive
                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                      : 'bg-red-50 text-red-600 ring-red-200',
                  )}>
                    {user.isActive
                      ? <><CheckCircle className="h-3 w-3" strokeWidth={2.5} /> Ativo</>
                      : <><XCircle className="h-3 w-3" strokeWidth={2.5} /> Inativo</>
                    }
                  </span>
                </div>

                <div className="hidden lg:flex flex-col items-end shrink-0 text-right min-w-[100px]">
                  <span className="text-xs font-medium text-zinc-500">
                    {user.lastLoginAt
                      ? new Date(user.lastLoginAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
                      : 'Nunca'}
                  </span>
                  <span className="text-[11px] text-zinc-400 mt-0.5">
                    Criado {new Date(user.createdAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>

                <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-all duration-200">
                  <button type="button" onClick={() => { setSelectedUser(user); setIsEditModalOpen(true); }} className="p-1.5 rounded-lg hover:bg-zinc-200/70 text-zinc-400 hover:text-zinc-600 transition-colors" title="Editar">
                    <Edit className="h-4 w-4" strokeWidth={2} />
                  </button>
                  <button type="button" onClick={() => handleToggleStatus(user.id)} className={clsx('p-1.5 rounded-lg transition-colors', user.isActive ? 'text-zinc-400 hover:text-red-500 hover:bg-red-50' : 'text-zinc-400 hover:text-emerald-500 hover:bg-emerald-50')} title={user.isActive ? 'Desativar' : 'Ativar'}>
                    {user.isActive ? <XCircle className="h-4 w-4" strokeWidth={2} /> : <CheckCircle className="h-4 w-4" strokeWidth={2} />}
                  </button>
                  <button type="button" onClick={() => handleDeleteUser(user.id)} className="p-1.5 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-50 transition-colors" title="Excluir">
                    <Trash2 className="h-4 w-4" strokeWidth={2} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-4 py-12 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 mb-3">
              <UsersIcon className="h-5 w-5 text-white" strokeWidth={2} />
            </div>
            <h3 className="text-sm font-semibold text-zinc-900 mb-1">Nenhum usuário encontrado</h3>
            <p className="text-sm text-zinc-400 mb-4 max-w-xs mx-auto">
              {searchTerm || cardFilter !== 'total'
                ? 'Tente ajustar os filtros ou clique em "Total" para ver todos.'
                : 'Comece criando um novo usuário.'}
            </p>
            {!searchTerm && cardFilter === 'total' && (
              <button type="button" onClick={() => setIsCreateModalOpen(true)} className={clsx(DesignTokens.japhub.button.primary)}>
                <Plus className="h-4 w-4" strokeWidth={2} />
                Novo Usuário
              </button>
            )}
          </div>
        )}
      </section>

      <UserCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateUser}
      />
      <UserEditModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedUser(null);
        }}
        user={selectedUser}
        onSubmit={handleUpdateUser}
      />
    </div>
  );
};
