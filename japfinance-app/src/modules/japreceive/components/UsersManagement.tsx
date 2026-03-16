import { useState } from 'react';
import { UserPlus, Shield, User } from 'lucide-react';

interface UserAccount {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'user';
  status: 'active' | 'inactive';
}

/** Dados vindos da API (ex.: GET /cobradores ou módulo de usuários); inicial vazio. */
const EMPTY_USERS: UserAccount[] = [];

const roleConfig = {
  admin: { label: 'Administrador', color: 'bg-red-100 text-red-700 border-red-200', icon: Shield },
  manager: { label: 'Gerente', color: 'bg-purple-100 text-purple-700 border-purple-200', icon: Shield },
  user: { label: 'Usuário', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: User },
};

export function UsersManagement() {
  const [users] = useState(EMPTY_USERS);
  const [isAddingUser, setIsAddingUser] = useState(false);

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-[30px] font-semibold text-black">Gestão de Usuários</h2>
          <p className="text-[#827F7F] mt-2">Gerencie usuários e permissões do sistema</p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddingUser(true)}
          className="px-4 py-2 h-11 bg-blue-600 text-white rounded-[12px] hover:bg-blue-700 flex items-center gap-2"
        >
          <UserPlus className="w-5 h-5" />
          Novo Usuário
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-[20px] p-4 mb-6">
        <h3 className="font-semibold text-blue-900 mb-3">Níveis de Permissão</h3>
        <div className="space-y-2 text-[14px] text-[#827F7F]">
          <p><span className="font-medium text-red-700">Administrador:</span> Acesso total ao sistema, incluindo gestão de usuários e regras.</p>
          <p><span className="font-medium text-purple-700">Gerente:</span> Pode gerir rotinas, ver relatórios e atualizar EPU/GPT.</p>
          <p><span className="font-medium text-blue-700">Usuário:</span> Acesso às funcionalidades de cobrança e visualização de dados.</p>
        </div>
      </div>

      <div className="bg-white rounded-[20px] border border-[#F0EFEE] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#F0EFEE] border-b border-[#F0EFEE]">
              <tr>
                <th className="px-6 py-3 text-left text-[14px] font-semibold text-black">Usuário</th>
                <th className="px-6 py-3 text-left text-[14px] font-semibold text-black">Email</th>
                <th className="px-6 py-3 text-left text-[14px] font-semibold text-black">Função</th>
                <th className="px-6 py-3 text-left text-[14px] font-semibold text-black">Status</th>
                <th className="px-6 py-3 text-left text-[14px] font-semibold text-black">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EFEE]">
              {users.map((user) => {
                const RoleIcon = roleConfig[user.role].icon;
                return (
                  <tr key={user.id} className="hover:bg-[#F0EFEE]">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center text-white font-semibold">
                          {user.name.charAt(0)}
                        </div>
                        <span className="font-medium text-black">{user.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-[#827F7F]">{user.email}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-[14px] font-medium border ${roleConfig[user.role].color} flex items-center gap-2 w-fit`}>
                        <RoleIcon className="w-4 h-4" />
                        {roleConfig[user.role].label}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-[14px] font-medium ${
                        user.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-[#F0EFEE] text-[#827F7F]'
                      }`}>
                        {user.status === 'active' ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button type="button" className="text-blue-600 hover:text-blue-700 font-medium text-[14px]">
                        Editar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
