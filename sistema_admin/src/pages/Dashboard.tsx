import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users as UsersIcon,
  Shield,
  Settings,
  Activity,
  UserCheck,
  UserX,
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { DesignTokens, LoadingSpinner } from '@japhub/shared';
import { User } from '../types/user';
import { buildApiUrl, getAuthHeaders } from '../utils/apiConfig';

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


  const computeStats = (items: User[]): Stats => {
    const total = items.length;
    const active = items.filter((user) => user.isActive).length;
    const inactive = items.filter((user) => !user.isActive).length;
    const admins = items.filter((user) => ['admin'].includes(user.role)).length;
    const managers = 0; // Não há mais role 'manager'

    return { total, active, inactive, admins, managers };
  };

  const [stats, setStats] = useState<Stats>(() => computeStats([]));

  const loadUsers = async () => {
    try {
      setIsLoading(true);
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
      setIsLoading(false);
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
      <div className="flex flex-1 items-center justify-center min-h-[60vh]">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0')}>
      <section>
        <h2 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-3')}>
          Indicadores principais
        </h2>
        <div className={clsx('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4', DesignTokens.spacing.gap)}>
          {[
            { label: 'Total de usuários', value: stats.total, Icon: UsersIcon },
            { label: 'Usuários ativos', value: stats.active, Icon: UserCheck },
            { label: 'Usuários inativos', value: stats.inactive, Icon: UserX },
            { label: 'Admins & gestores', value: stats.admins, Icon: Shield },
          ].map(({ label, value, Icon }) => (
            <div key={label} className={clsx(DesignTokens.japhub.card.base, DesignTokens.card.padding)}>
              <div className="flex items-center justify-between">
                <div>
                  <p className={clsx(DesignTokens.typography.sectionSubtitle, 'text-japhub-gray-medium')}>{label}</p>
                  <p className={clsx(DesignTokens.typography.value, 'mt-2')}>{value}</p>
                </div>
                <div className={clsx(DesignTokens.border.radius, 'bg-japhub-gray-dark p-3')}>
                  <Icon className="h-6 w-6 text-white" strokeWidth={2} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-3')}>
          Atalhos operacionais
        </h2>
        <div className={clsx('grid grid-cols-1 md:grid-cols-3', DesignTokens.spacing.gap)}>
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.title}
                to={action.to}
                className={clsx(DesignTokens.japhub.card.base, DesignTokens.card.padding, DesignTokens.card.hover, 'group flex h-full flex-col justify-between')}
              >
                <div>
                  <div className={clsx(DesignTokens.border.radiusSmall, 'inline-flex items-center justify-center w-10 h-10 bg-japhub-gray-dark')}>
                    <Icon className="h-5 w-5 text-white" strokeWidth={2} />
                  </div>
                  <h3 className={clsx(DesignTokens.typography.cardTitle, 'mt-4 !text-japhub-black')}>{action.title}</h3>
                  <p className={clsx(DesignTokens.typography.cardSubtitle, 'mt-2 leading-relaxed !text-japhub-gray-medium')}>{action.description}</p>
                </div>
                <div className={clsx(DesignTokens.typography.label, 'mt-6 inline-flex items-center text-japhub-text group-hover:underline')}>
                  Acessar
                  <Activity className="ml-2 h-4 w-4" strokeWidth={2} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-3')}>
          Última sincronização
        </h2>
        <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.padding)}>
          <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>
            Dados atualizados a partir do endpoint <code className={clsx(DesignTokens.border.radiusSmall, 'bg-japhub-gray-dark/10 px-1.5 py-0.5 text-japhub-text text-xs')}>/api/users</code>.
            As métricas refletem o número de contas ativas no ecossistema JAPHub.
          </p>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2 !text-japhub-gray-medium')}>
            Utilize os atalhos acima para ajustar permissões ou configurações. Todas as operações exigem perfil de administrador.
          </p>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
