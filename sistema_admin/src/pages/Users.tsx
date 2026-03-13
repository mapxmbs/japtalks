import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Download, 
  Edit, 
  Trash2, 
  UserPlus, 
  CheckCircle,
  XCircle
} from 'lucide-react';
import { User, UserCreateRequest, UserUpdateRequest } from '../types/user';
import { ModernLoading } from '../components/ui/ModernLoading';
import { UserCreateModal } from '../components/users/UserCreateModal';
import { UserEditModal } from '../components/users/UserEditModal';
import axios from 'axios';
import toast from 'react-hot-toast';
import { buildApiUrl, getAuthHeaders } from '../utils/apiConfig';

export const Users: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Carregar usuários da API
  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setIsLoading(true);
      const response = await axios.get(buildApiUrl('/users'), {
        headers: {
          ...getAuthHeaders(),
        }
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

  // Filtrar usuários
  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (user.department && user.department.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && user.isActive) ||
                         (statusFilter === 'inactive' && !user.isActive);
    
    return matchesSearch && matchesRole && matchesStatus;
  });

  const handleCreateUser = async (data: UserCreateRequest) => {
    try {
      // Preparar dados para envio
      const requestData: any = {
        email: data.email,
        name: data.name,
        role: data.role,
        department: data.department
      };

      // Se não for usuário pendente, incluir senha
      if (!data.isPendingGoogleAuth && data.password) {
        requestData.password = data.password;
      }
      // Se for usuário pendente, não enviar senha (backend criará com 'pending-google-auth')

      const response = await axios.post(
        buildApiUrl('/users'),
        requestData,
        { headers: { ...getAuthHeaders() } }
      );
      
      if (response.data.success) {
        const message = data.isPendingGoogleAuth 
          ? 'Usuário pendente criado com sucesso! Aguardando autenticação Google.'
          : 'Usuário criado com sucesso!';
        toast.success(message);
        setIsCreateModalOpen(false);
        loadUsers(); // Recarregar lista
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
      const response = await axios.put(
        buildApiUrl(`/users/${userId}`),
        data,
        { headers: { ...getAuthHeaders() } }
      );
      
      if (response.data.success) {
        toast.success('Usuário atualizado com sucesso!');
        setIsEditModalOpen(false);
        setSelectedUser(null);
        loadUsers(); // Recarregar lista
      } else {
        toast.error(response.data.message || 'Erro ao atualizar usuário');
      }
    } catch (error: any) {
      console.error('Erro ao atualizar usuário:', error);
      toast.error(error.response?.data?.message || 'Erro ao atualizar usuário');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (window.confirm('Tem certeza que deseja excluir este usuário?')) {
      try {
        const response = await axios.delete(
          buildApiUrl(`/users/${userId}`),
          { headers: { ...getAuthHeaders() } }
        );
        
        if (response.data.success) {
          toast.success('Usuário excluído com sucesso!');
          loadUsers(); // Recarregar lista
        } else {
          toast.error(response.data.message || 'Erro ao excluir usuário');
        }
      } catch (error: any) {
        console.error('Erro ao excluir usuário:', error);
        toast.error(error.response?.data?.message || 'Erro ao excluir usuário');
      }
    }
  };

  const handleToggleStatus = async (userId: string) => {
    try {
      const user = users.find(u => u.id === userId);
      
      if (!user) return;
      
      const response = await axios.put(
        buildApiUrl(`/users/${userId}`),
        { isActive: !user.isActive },
        { headers: { ...getAuthHeaders() } }
      );
      
      if (response.data.success) {
        toast.success(`Usuário ${user.isActive ? 'desativado' : 'ativado'} com sucesso!`);
        loadUsers(); // Recarregar lista
      } else {
        toast.error(response.data.message || 'Erro ao atualizar status');
      }
    } catch (error: any) {
      console.error('Erro ao atualizar status:', error);
      toast.error(error.response?.data?.message || 'Erro ao atualizar status');
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-red-100 text-red-800';
      case 'user': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin': return 'Administrador';
      case 'user': return 'Usuário';
      default: return role;
    }
  };

  if (isLoading) {
    return <ModernLoading text="Carregando usuários..." />;
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F0EFEE' }}>
      {/* Header com Nova Identidade Visual */}
      <div className="border-b" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-2xl flex items-center justify-center shadow-lg" style={{ backgroundColor: '#3E3F40' }}>
                <UserPlus className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold" style={{ color: '#000000' }}>Usuários</h1>
                <p className="text-sm mt-1" style={{ color: '#827F7F' }}>
                  Gerencie usuários do sistema
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 hover:bg-gray-50 border" style={{ color: '#827F7F', borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' }}>
                <Download className="h-4 w-4" />
                <span>Exportar</span>
              </button>
              <button 
                onClick={() => setIsCreateModalOpen(true)}
                className="inline-flex items-center gap-2 px-6 py-3 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                style={{ backgroundColor: '#3E3F40' }}
              >
                <Plus className="h-5 w-5" />
                <span>Novo Usuário</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-col gap-8">

        {/* Stats Cards com Nova Identidade Visual */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Total */}
          <div className="rounded-lg shadow-md p-6 border" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
            <div className="flex items-center">
              <div className="flex-shrink-0 rounded-lg p-3 shadow-md" style={{ backgroundColor: '#3E3F40' }}>
                <UserPlus className="h-7 w-7 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium" style={{ color: '#827F7F' }}>Total</p>
                <p className="text-3xl font-bold" style={{ color: '#000000' }}>{users.length}</p>
              </div>
            </div>
          </div>

          {/* Ativos */}
          <div className="rounded-lg shadow-md p-6 border" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
            <div className="flex items-center">
              <div className="flex-shrink-0 rounded-lg p-3 shadow-md" style={{ backgroundColor: '#059669' }}>
                <CheckCircle className="h-7 w-7 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium" style={{ color: '#827F7F' }}>Ativos</p>
                <p className="text-3xl font-bold" style={{ color: '#000000' }}>{users.filter(u => u.isActive).length}</p>
              </div>
            </div>
          </div>

          {/* Administradores */}
          <div className="rounded-lg shadow-md p-6 border" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
            <div className="flex items-center">
              <div className="flex-shrink-0 rounded-lg p-3 shadow-md" style={{ backgroundColor: '#2563EB' }}>
                <UserPlus className="h-7 w-7 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium" style={{ color: '#827F7F' }}>Admins</p>
                <p className="text-3xl font-bold" style={{ color: '#000000' }}>{users.filter(u => u.role === 'admin').length}</p>
              </div>
            </div>
          </div>

          {/* Inativos */}
          <div className="rounded-lg shadow-md p-6 border" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
            <div className="flex items-center">
              <div className="flex-shrink-0 rounded-lg p-3 shadow-md" style={{ backgroundColor: '#DC2626' }}>
                <XCircle className="h-7 w-7 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium" style={{ color: '#827F7F' }}>Inativos</p>
                <p className="text-3xl font-bold" style={{ color: '#000000' }}>{users.filter(u => !u.isActive).length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filtros - Nova Identidade Visual */}
        <div className="rounded-lg shadow-sm border p-6" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
          <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
            {/* Search Bar */}
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5" style={{ color: '#827F7F' }} />
              </div>
              <input
                type="text"
                placeholder="Buscar usuários por nome, email ou departamento..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full input-with-icon-left pr-4 py-3 border rounded-lg text-sm transition-all focus:outline-none focus:ring-2 focus:ring-opacity-20"
                style={{ 
                  backgroundColor: '#FFFFFF', 
                  borderColor: '#827F7F',
                  color: '#000000'
                }}
              />
            </div>
            
            {/* Filtros */}
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-4 py-3 border rounded-lg text-sm transition-all focus:outline-none focus:ring-2 focus:ring-opacity-20"
              style={{ 
                backgroundColor: '#FFFFFF', 
                borderColor: '#827F7F',
                color: '#000000'
              }}
            >
              <option value="all">Todos os Roles</option>
              <option value="admin">Administrador</option>
              <option value="user">Usuário</option>
            </select>
            
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-3 border rounded-lg text-sm transition-all focus:outline-none focus:ring-2 focus:ring-opacity-20"
              style={{ 
                backgroundColor: '#FFFFFF', 
                borderColor: '#827F7F',
                color: '#000000'
              }}
            >
              <option value="all">Todos os Status</option>
              <option value="active">Ativos</option>
              <option value="inactive">Inativos</option>
            </select>
          </div>
        </div>

      {/* Tabela de usuários */}
      <div className="rounded-lg shadow overflow-hidden" style={{ backgroundColor: '#FFFFFF' }}>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y" style={{ borderColor: '#E5E7EB' }}>
            <thead style={{ backgroundColor: '#F0EFEE' }}>
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: '#827F7F' }}>
                  Usuário
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: '#827F7F' }}>
                  Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: '#827F7F' }}>
                  Departamento
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: '#827F7F' }}>
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: '#827F7F' }}>
                  Último Login
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: '#827F7F' }}>
                  Criado em
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider" style={{ color: '#827F7F' }}>
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E7EB' }}>
              {filteredUsers.map((user) => (
                <tr key={user.id} className="transition-colors duration-200" style={{ backgroundColor: '#FFFFFF' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#F0EFEE'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#FFFFFF'}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-3">
                      <div className="h-10 w-10 rounded-full flex items-center justify-center" style={{ backgroundColor: '#3E3F40' }}>
                        <span className="text-sm font-medium text-white">
                          {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?'}
                        </span>
                      </div>
                      <div className="flex flex-col space-y-1">
                        <div className="text-sm font-medium" style={{ color: '#000000' }}>{user?.name || 'N/A'}</div>
                        <div className="text-sm" style={{ color: '#827F7F' }}>{user?.email || 'N/A'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex px-2.5 py-0.5 text-xs font-medium rounded-full text-white" 
                          style={{ backgroundColor: user.role === 'admin' ? '#DC2626' : '#059669' }}>
                      {getRoleLabel(user.role)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: '#000000' }}>
                    {user.department || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-medium text-white" 
                          style={{ backgroundColor: user.isActive ? '#059669' : '#DC2626' }}>
                      {user.isActive ? (
                        <>
                          <CheckCircle className="h-3 w-3" />
                          <span>Ativo</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3 w-3" />
                          <span>Inativo</span>
                        </>
                      )}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: '#827F7F' }}>
                    {user.lastLoginAt 
                      ? new Date(user.lastLoginAt).toLocaleString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : <span style={{ color: '#9CA3AF' }}>Nunca</span>
                    }
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: '#827F7F' }}>
                    {new Date(user.createdAt).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => {
                          setSelectedUser(user);
                          setIsEditModalOpen(true);
                        }}
                        className="p-1.5 rounded-md transition-colors duration-200 hover:bg-gray-100"
                        style={{ color: '#2563EB' }}
                        title="Editar usuário"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleToggleStatus(user.id)}
                        className="p-1.5 rounded-md transition-colors duration-200 hover:bg-gray-100"
                        style={{ color: user.isActive ? '#DC2626' : '#059669' }}
                        title={user.isActive ? 'Desativar usuário' : 'Ativar usuário'}
                      >
                        {user.isActive ? <XCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="p-1.5 rounded-md transition-colors duration-200 hover:bg-gray-100"
                        style={{ color: '#DC2626' }}
                        title="Excluir usuário"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {filteredUsers.length === 0 && (
          <div className="text-center py-12">
            <div className="relative mx-auto w-24 h-24 mb-6">
              <div className="absolute inset-0 rounded-full" style={{ backgroundColor: '#F0EFEE' }}></div>
              <div className="absolute inset-2 rounded-full" style={{ backgroundColor: '#827F7F' }}></div>
              <div className="absolute inset-4 rounded-full flex items-center justify-center shadow-lg" style={{ backgroundColor: '#FFFFFF' }}>
                <UserPlus className="h-8 w-8" style={{ color: '#3E3F40' }} />
              </div>
            </div>
            <h3 className="text-lg font-bold mb-2" style={{ color: '#000000' }}>Nenhum usuário encontrado</h3>
            <p className="text-sm mb-6" style={{ color: '#827F7F' }}>
              {searchTerm || roleFilter !== 'all' || statusFilter !== 'all'
                ? 'Tente ajustar os filtros de busca.'
                : 'Comece criando um novo usuário.'
              }
            </p>
            {!searchTerm && roleFilter === 'all' && statusFilter === 'all' && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="inline-flex items-center space-x-2 px-6 py-3 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
                style={{ backgroundColor: '#3E3F40' }}
              >
                <Plus className="h-4 w-4" />
                <span>Novo Usuário</span>
              </button>
            )}
          </div>
        )}
      </div>

        </div>
      </div>

      {/* Modais */}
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