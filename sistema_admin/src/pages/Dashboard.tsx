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
import { LoadingSpinner } from '@japhub/shared';
import { User } from '../types/user';
import { API_BASE_URL, getAuthHeaders } from '../utils/apiConfig';

interface Stats {
  total: number;
  active: number;
  inactive: number;
  admins: number;
  managers: number;
}

export const Dashboard: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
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

      const response = await axios.get(`${API_BASE_URL}/users`, {
        headers: getAuthHeaders(),
      });

      if (response.data?.success) {
        setUsers(response.data.data);
        setStats(computeStats(response.data.data));
      } else {
        toast.error('Erro ao carregar estatísticas de usuários');
      }
    } catch (error: any) {
      console.error('Erro ao carregar usuários:', error);
      toast.error(error.response?.data?.message || 'Erro ao carregar usuários');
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
    {
      title: 'Gerenciar Usuários',
      description: 'Criar, editar e desativar contas no ecossistema JAPHub.',
      icon: UsersIcon,
      to: '/users',
      color: 'bg-slate-900 text-white',
    },
    {
      title: 'Configurar Permissões',
      description: 'Defina acesso aos aplicativos e módulos disponíveis.',
      icon: Shield,
      to: '/permissions',
      color: 'bg-slate-100 text-slate-900',
    },
    {
      title: 'Preferências do Sistema',
      description: 'Ajuste identidade visual, notificações e políticas.',
      icon: Settings,
      to: '/settings',
      color: 'bg-slate-100 text-slate-900',
    },
  ];

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-2xl bg-slate-900 flex items-center justify-center shadow-lg">
                <UsersIcon className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-slate-900">Administração do Sistema</h1>
                <p className="text-sm text-slate-500 mt-1">
                  Monitore usuários, permissões e parâmetros globais do JAPHub.
                </p>
              </div>
            </div>

            <button
              onClick={() => loadUsers(false)}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Atualizar métricas
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 mb-4">
            Indicadores principais
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total de usuários</p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{stats.total}</p>
                </div>
                <div className="rounded-lg bg-slate-900/10 p-3">
                  <UsersIcon className="h-6 w-6 text-slate-900" />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-green-600">Usuários ativos</p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{stats.active}</p>
                </div>
                <div className="rounded-lg bg-green-100 p-3">
                  <UserCheck className="h-6 w-6 text-green-700" />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-red-600">Usuários inativos</p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{stats.inactive}</p>
                </div>
                <div className="rounded-lg bg-red-100 p-3">
                  <UserX className="h-6 w-6 text-red-700" />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-blue-600">Admins & gestores</p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{stats.admins}</p>
                </div>
                <div className="rounded-lg bg-blue-100 p-3">
                  <Shield className="h-6 w-6 text-blue-700" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 mb-4">
            Atalhos operacionais
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.title}
                  to={action.to}
                  className="group flex h-full flex-col justify-between rounded-xl border border-gray-200 bg-white p-6 hover:border-slate-900 transition-colors"
                >
                  <div>
                    <div className={`inline-flex items-center justify-center rounded-lg p-3 ${action.color}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-slate-900">{action.title}</h3>
                    <p className="mt-2 text-sm text-slate-500 leading-relaxed">{action.description}</p>
                  </div>
                  <div className="mt-6 inline-flex items-center text-sm font-semibold text-slate-900 group-hover:underline">
                    Acessar
                    <Activity className="ml-2 h-4 w-4" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 mb-4">
            Última sincronização
          </h2>
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
            <p>
              Dados atualizados a partir do endpoint <code className="rounded bg-slate-100 px-1 py-0.5">/api/users</code>.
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
