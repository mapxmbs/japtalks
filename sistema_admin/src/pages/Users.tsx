import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Download,
  Edit,
  Trash2,
  Users as UsersIcon,
  CheckCircle,
  XCircle,
  UserCheck,
  UserX,
  Shield,
} from 'lucide-react';
import { User, UserCreateRequest, UserUpdateRequest } from '../types/user';
import { UserCreateModal } from '../components/users/UserCreateModal';
import { UserEditModal } from '../components/users/UserEditModal';
import axios from 'axios';
import toast from 'react-hot-toast';
import { buildApiUrl, getAuthHeaders } from '../utils/apiConfig';
import { icons } from '../config/icons';

export const Users: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  /** Filtro rápido pelos cards: total | active | inactive | admins */
  const [cardFilter, setCardFilter] = useState<'total' | 'active' | 'inactive' | 'admins'>('total');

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

  const filteredUsers = users.filter((user) => {
    const matchesCard =
      cardFilter === 'total' ||
      (cardFilter === 'active' && user.isActive) ||
      (cardFilter === 'inactive' && !user.isActive) ||
      (cardFilter === 'admins' && user.role === 'admin');
    const matchesSearch =
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.department && user.department.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && user.isActive) ||
      (statusFilter === 'inactive' && !user.isActive);
    return matchesCard && matchesSearch && matchesRole && matchesStatus;
  });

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
  const active = users.filter((u) => u.isActive).length;
  const admins = users.filter((u) => u.role === 'admin').length;
  const inactive = users.filter((u) => !u.isActive).length;

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-japhub-gray-light min-h-[60vh]">
        <div className="text-center">
          <img
            src={icons.logoJaphub}
            alt=""
            className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin object-contain"
            aria-hidden
          />
          <p className="text-japhub-gray-dark text-sm font-medium">Carregando</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-japhub-gray-light overflow-x-hidden">
      <div className="max-w-7xl mx-auto w-full min-w-0">
        {/* Título e ações — padrão JAPForm: rounded-xl, focus-visible ring */}
        <section className="mb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold text-japhub-black">Usuários</h1>
              <p className="text-sm text-japhub-gray-medium mt-0.5">Gerencie usuários do sistema</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-japhub-gray-dark shadow-sm transition-colors hover:bg-japhub-gray-light hover:border-japhub-gray-dark/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
              >
                <Download className="h-4 w-4" strokeWidth={2} />
                <span>Exportar</span>
              </button>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-japhub-gray-dark px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-japhub-gray-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
                <span>Novo Usuário</span>
              </button>
            </div>
          </div>
        </section>

        {/* Cards de resumo — clicáveis como filtros */}
        <section className="mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-japhub-gray-dark mb-2">Resumo</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setCardFilter('total')}
              className={`rounded-xl border p-4 shadow-sm transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 ${
                cardFilter === 'total'
                  ? 'border-japhub-gray-dark bg-japhub-gray-dark ring-1 ring-japhub-gray-dark/40 text-white'
                  : 'border-gray-200 bg-white hover:shadow-md hover:border-japhub-gray-dark/30'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${cardFilter === 'total' ? 'bg-white/20' : 'bg-japhub-gray-light'}`}>
                  <UsersIcon className={`h-4 w-4 ${cardFilter === 'total' ? 'text-white' : 'text-japhub-gray-dark'}`} strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className={`text-xs font-semibold uppercase tracking-wide truncate ${cardFilter === 'total' ? 'text-white/90' : 'text-japhub-gray-medium'}`}>Total</p>
                  <p className={`text-xl font-bold tabular-nums ${cardFilter === 'total' ? 'text-white' : 'text-japhub-black'}`}>{total}</p>
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setCardFilter('active')}
              className={`rounded-xl border p-4 shadow-sm transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 ${
                cardFilter === 'active'
                  ? 'border-success-500 bg-success-50 ring-1 ring-success-500/40'
                  : 'border-gray-200 bg-white hover:shadow-md hover:border-success-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-success-100 flex items-center justify-center flex-shrink-0">
                  <UserCheck className="h-4 w-4 text-success-600" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium truncate">Ativos</p>
                  <p className="text-xl font-bold text-japhub-black tabular-nums">{active}</p>
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setCardFilter('admins')}
              className={`rounded-xl border p-4 shadow-sm transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 ${
                cardFilter === 'admins'
                  ? 'border-japhub-gray-dark bg-japhub-gray-dark ring-1 ring-japhub-gray-dark/40 text-white'
                  : 'border-gray-200 bg-white hover:shadow-md hover:border-japhub-gray-dark/30'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${cardFilter === 'admins' ? 'bg-white/20' : 'bg-japhub-gray-dark'}`}>
                  <Shield className="h-4 w-4 text-white" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className={`text-xs font-semibold uppercase tracking-wide truncate ${cardFilter === 'admins' ? 'text-white/90' : 'text-japhub-gray-medium'}`}>Admins</p>
                  <p className={`text-xl font-bold tabular-nums ${cardFilter === 'admins' ? 'text-white' : 'text-japhub-black'}`}>{admins}</p>
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setCardFilter('inactive')}
              className={`rounded-xl border p-4 shadow-sm transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 ${
                cardFilter === 'inactive'
                  ? 'border-error-500 bg-error-50 ring-1 ring-error-500/40'
                  : 'border-gray-200 bg-white hover:shadow-md hover:border-error-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-error-100 flex items-center justify-center flex-shrink-0">
                  <UserX className="h-4 w-4 text-error-600" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium truncate">Inativos</p>
                  <p className="text-xl font-bold text-japhub-black tabular-nums">{inactive}</p>
                </div>
              </div>
            </button>
          </div>
        </section>

        {/* Filtros — padrão JAPForm: rounded-xl, text-sm, focus:ring-2 */}
        <section className="mb-3">
          <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
            <div className="flex flex-col lg:flex-row gap-2 lg:items-center">
              <div className="relative flex-1 min-w-0">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-japhub-gray-medium">
                  <Search className="h-4 w-4" strokeWidth={2} />
                </span>
                <input
                  type="text"
                  placeholder="Buscar por nome, e-mail ou departamento..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-with-icon-left w-full rounded-lg border border-gray-200 bg-white py-2 pr-3 text-sm text-japhub-black placeholder:text-japhub-gray-medium focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                />
              </div>
              <div className="flex flex-wrap gap-2 lg:flex-shrink-0">
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-black focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                >
                  <option value="all">Todos os perfis</option>
                  <option value="admin">Administrador</option>
                  <option value="user">Usuário</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-black focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                >
                  <option value="all">Todos os status</option>
                  <option value="active">Ativos</option>
                  <option value="inactive">Inativos</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Tabela — sem scroll horizontal: table-fixed + truncate */}
        <section className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden min-w-0">
          <div className="overflow-hidden min-w-0 w-full">
            <table className="w-full table-fixed divide-y divide-gray-200">
              <thead className="bg-japhub-gray-dark border-b-2 border-japhub-gray-dark">
                <tr>
                  <th scope="col" className="w-[22%] px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white">
                    Usuário
                  </th>
                  <th scope="col" className="w-[10%] px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white">
                    Perfil
                  </th>
                  <th scope="col" className="w-[14%] px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white">
                    Depto
                  </th>
                  <th scope="col" className="w-[10%] px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white">
                    Status
                  </th>
                  <th scope="col" className="w-[14%] px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white hidden xl:table-cell">
                    Último login
                  </th>
                  <th scope="col" className="w-[10%] px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white hidden lg:table-cell">
                    Criado
                  </th>
                  <th scope="col" className="w-[20%] px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-widest text-white">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-japhub-gray-light/50 transition-colors">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="h-8 w-8 flex-shrink-0 rounded-full bg-japhub-gray-dark flex items-center justify-center text-xs font-semibold text-white">
                          {user?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?'}
                        </div>
                        <div className="min-w-0 flex-1 overflow-hidden">
                          <p className="text-sm font-medium text-japhub-black truncate" title={user?.name || ''}>
                            {user?.name || 'N/A'}
                          </p>
                          <p className="text-xs text-japhub-gray-medium truncate" title={user?.email || ''}>
                            {user?.email || 'N/A'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex px-2.5 py-0.5 text-xs font-medium rounded ${
                          user.role === 'admin' ? 'bg-japhub-gray-dark text-white' : 'bg-success-100 text-success-800'
                        }`}
                      >
                        {getRoleLabel(user.role)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 overflow-hidden">
                      <span className="block text-sm text-japhub-black truncate" title={user.department || ''}>
                        {user.department || '–'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex items-center gap-0.5 px-2.5 py-0.5 text-xs font-medium rounded ${
                          user.isActive ? 'bg-success-100 text-success-800' : 'bg-error-100 text-error-800'
                        }`}
                      >
                        {user.isActive ? <CheckCircle className="h-3.5 w-3.5" strokeWidth={2} /> : <XCircle className="h-3.5 w-3.5" strokeWidth={2} />}
                        {user.isActive ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-sm text-japhub-gray-medium hidden xl:table-cell truncate" title={user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString('pt-BR') : 'Nunca'}>
                      {user.lastLoginAt
                        ? new Date(user.lastLoginAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                        : 'Nunca'}
                    </td>
                    <td className="px-3 py-2.5 text-sm text-japhub-gray-medium hidden lg:table-cell">
                      {new Date(user.createdAt).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-0.5">
                        <button
                          type="button"
                          onClick={() => { setSelectedUser(user); setIsEditModalOpen(true); }}
                          className="p-1.5 rounded text-japhub-gray-dark hover:bg-japhub-gray-light transition-colors"
                          title="Editar"
                        >
                          <Edit className="h-3.5 w-3.5" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(user.id)}
                          className={`p-1.5 rounded transition-colors ${user.isActive ? 'text-error-600 hover:bg-error-50' : 'text-success-600 hover:bg-success-50'}`}
                          title={user.isActive ? 'Desativar' : 'Ativar'}
                        >
                          {user.isActive ? <XCircle className="h-3.5 w-3.5" strokeWidth={2} /> : <CheckCircle className="h-3.5 w-3.5" strokeWidth={2} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(user.id)}
                          className="p-1.5 rounded text-error-600 hover:bg-error-50 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredUsers.length === 0 && (
            <div className="py-8 px-4 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-japhub-gray-dark mb-3">
                <UsersIcon className="h-5 w-5 text-white" strokeWidth={2} />
              </div>
              <h3 className="text-base font-semibold text-japhub-black mb-1">Nenhum usuário encontrado</h3>
              <p className="text-sm text-japhub-gray-medium mb-4 max-w-xs mx-auto">
                {searchTerm || roleFilter !== 'all' || statusFilter !== 'all' || cardFilter !== 'total'
                  ? 'Tente ajustar os filtros ou clique em "Total" para ver todos.'
                  : 'Comece criando um novo usuário.'}
              </p>
              {!searchTerm && roleFilter === 'all' && statusFilter === 'all' && cardFilter === 'total' && (
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-japhub-gray-dark px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-japhub-gray-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
                >
                  <Plus className="h-4 w-4" strokeWidth={2} />
                  Novo Usuário
                </button>
              )}
            </div>
          )}
        </section>
      </div>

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
