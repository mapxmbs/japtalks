import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users as UsersIcon,
  Shield,
  Settings,
  Activity,
  UserCheck,
  UserX,
  RefreshCw,
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { User } from '../types/user';
import { buildApiUrl, getAuthHeaders } from '../utils/apiConfig';
import { icons } from '../config/icons';

interface Stats {
  total: number;
  active: number;
  inactive: number;
  admins: number;
  managers: number;
}

export const Dashboard: React.FC = () => {
  const [, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const computeStats = (items: User[]): Stats => {
    const total = items.length;
    const active = items.filter((user) => user.isActive).length;
    const inactive = items.filter((user) => !user.isActive).length;
    const admins = items.filter((user) => ['admin'].includes(user.role)).length;
    const managers = 0; // Não há mais role 'manager'

    return { total, active, inactive, admins, managers };
  };

  const [stats, setStats] = useState<Stats>(() => computeStats([]));

  const loadUsers = async (showLoading = true) => {
    try {
      if (showLoading) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }

      const response = await axios.get(buildApiUrl('/users'), {
        headers: getAuthHeaders(),
        timeout: 15000,
      });

      if (response.data?.success) {
        setUsers(response.data.data);
        setStats(computeStats(response.data.data));
      } else {
        toast.error(response.data?.message || 'Erro ao carregar estatísticas de usuários');
      }
    } catch (error: any) {
      console.error('Erro ao carregar usuários:', error);
      const isNetwork = !error.response && (error.code === 'ERR_NETWORK' || error.message?.includes('Network'));
      const msg = isNetwork
        ? 'Backend não respondeu. Inicie o backend: na pasta JAPHub execute npm run dev (ou npm run dev:with-dashboard para incluir o dashboard).'
        : (error.response?.data?.message || 'Erro ao carregar usuários');
      toast.error(msg, { duration: isNetwork ? 8000 : 5000 });
    } finally {
      if (showLoading) {
        setIsLoading(false);
      } else {
        setIsRefreshing(false);
      }
    }
  };

  useEffect(() => {
    loadUsers();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const quickActions = [
    { title: 'Gerenciar Usuários', description: 'Criar, editar e desativar contas no ecossistema JAPHub.', icon: UsersIcon, to: '/users' },
    { title: 'Configurar Permissões', description: 'Defina acesso aos aplicativos e módulos disponíveis.', icon: Shield, to: '/permissions' },
    { title: 'Preferências do Sistema', description: 'Ajuste identidade visual, notificações e políticas.', icon: Settings, to: '/settings' },
  ];

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-japhub-gray-light min-h-screen">
        <div className="text-center">
          <img src={icons.logoJaphub} alt="" className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin object-contain" aria-hidden />
          <p className="text-japhub-gray-dark text-sm font-medium">Carregando</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-japhub-gray-light">
      <div className="max-w-7xl mx-auto px-6 pt-0 pb-8">
        <section className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
            <h2 className="text-[10px] font-semibold uppercase tracking-widest text-japhub-gray-medium">
              Indicadores principais
            </h2>
            <button
              onClick={() => loadUsers(false)}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-japhub-gray-dark hover:bg-white bg-white shadow-sm disabled:opacity-50 transition-colors self-start sm:self-center"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} strokeWidth={2} />
              Atualizar métricas
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-japhub-gray-medium">Total de usuários</p>
                  <p className="mt-2 text-3xl font-bold text-japhub-black">{stats.total}</p>
                </div>
                <div className="rounded-xl bg-japhub-gray-light p-3">
                  <UsersIcon className="h-6 w-6 text-japhub-gray-dark" strokeWidth={2} />
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-japhub-gray-medium">Usuários ativos</p>
                  <p className="mt-2 text-3xl font-bold text-japhub-black">{stats.active}</p>
                </div>
                <div className="rounded-xl bg-japhub-gray-light p-3">
                  <UserCheck className="h-6 w-6 text-japhub-gray-dark" strokeWidth={2} />
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-japhub-gray-medium">Usuários inativos</p>
                  <p className="mt-2 text-3xl font-bold text-japhub-black">{stats.inactive}</p>
                </div>
                <div className="rounded-xl bg-japhub-gray-light p-3">
                  <UserX className="h-6 w-6 text-japhub-gray-dark" strokeWidth={2} />
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-japhub-gray-medium">Admins & gestores</p>
                  <p className="mt-2 text-3xl font-bold text-japhub-black">{stats.admins}</p>
                </div>
                <div className="rounded-xl bg-japhub-gray-light p-3">
                  <Shield className="h-6 w-6 text-japhub-gray-dark" strokeWidth={2} />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-[10px] font-semibold uppercase tracking-widest text-japhub-gray-medium mb-4">
            Atalhos operacionais
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.title}
                  to={action.to}
                  className="group flex h-full flex-col justify-between rounded-2xl border border-gray-200 bg-white p-6 shadow-sm hover:border-japhub-gray-dark/30 hover:shadow-md transition-all"
                >
                  <div>
                    <div className="inline-flex items-center justify-center rounded-xl w-10 h-10 bg-japhub-gray-dark p-3">
                      <Icon className="h-5 w-5 text-white" strokeWidth={2} />
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-japhub-black">{action.title}</h3>
                    <p className="mt-2 text-sm text-japhub-gray-medium leading-relaxed">{action.description}</p>
                  </div>
                  <div className="mt-6 inline-flex items-center text-sm font-semibold text-japhub-gray-dark group-hover:underline">
                    Acessar
                    <Activity className="ml-2 h-4 w-4" strokeWidth={2} />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="text-[10px] font-semibold uppercase tracking-widest text-japhub-gray-medium mb-4">
            Última sincronização
          </h2>
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-6 text-sm text-japhub-gray-medium shadow-sm">
            <p>
              Dados atualizados a partir do endpoint <code className="rounded bg-japhub-gray-light px-1.5 py-0.5 text-japhub-gray-dark">/api/users</code>.
              As métricas refletem o número de contas ativas no ecossistema JAPHub.
            </p>
            <p className="mt-2">
              Utilize os atalhos acima para ajustar permissões ou configurações. Todas as operações exigem perfil de administrador.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
