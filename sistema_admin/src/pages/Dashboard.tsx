import React, { useEffect, useState } from 'react';
import {
  Activity,
  TrendingUp,
  CalendarDays,
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { DesignTokens, LoadingSpinner } from '@japhub/shared';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  BarElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { User } from '../types/user';
import { buildApiUrl, getAuthHeaders } from '../utils/apiConfig';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  BarElement,
  Tooltip,
  Legend,
  Filler
);

interface Stats {
  total: number;
  active: number;
  inactive: number;
  admins: number;
  managers: number;
}

type ModuleUsageKey = 'users' | 'permissions' | 'settings';

const MODULE_USAGE_STORAGE_KEY = 'admin_dashboard_module_usage_v1';

const defaultModuleUsage = (): Record<ModuleUsageKey, number> => ({
  users: 0,
  permissions: 0,
  settings: 0,
});

const readModuleUsage = (): Record<ModuleUsageKey, number> => {
  if (typeof window === 'undefined') {
    return defaultModuleUsage();
  }

  try {
    const raw = localStorage.getItem(MODULE_USAGE_STORAGE_KEY);
    if (!raw) {
      return defaultModuleUsage();
    }

    const parsed = JSON.parse(raw);
    return {
      users: Number(parsed?.users) || 0,
      permissions: Number(parsed?.permissions) || 0,
      settings: Number(parsed?.settings) || 0,
    };
  } catch {
    return defaultModuleUsage();
  }
};

export const Dashboard: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [moduleUsage] = useState<Record<ModuleUsageKey, number>>(() => readModuleUsage());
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

  const dailyLoginLabels = Array.from({ length: 14 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (13 - index));
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  });

  const dailyLoginsMap = dailyLoginLabels.reduce<Record<string, number>>((acc, label) => {
    acc[label] = 0;
    return acc;
  }, {});

  users.forEach((user) => {
    if (!user.lastLoginAt) return;
    const loginDate = new Date(user.lastLoginAt);
    if (Number.isNaN(loginDate.getTime())) return;
    const label = loginDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    if (label in dailyLoginsMap) {
      dailyLoginsMap[label] += 1;
    }
  });

  const dailyLogins = dailyLoginLabels.map((label) => dailyLoginsMap[label] || 0);

  const weekdayOrder = [1, 2, 3, 4, 5, 6, 0];
  const weekdayLabelByIndex = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'];
  const weekdayMovementMap = weekdayOrder.reduce<Record<number, number>>((acc, dayIndex) => {
    acc[dayIndex] = 0;
    return acc;
  }, {});

  users.forEach((user) => {
    if (!user.lastLoginAt) return;
    const loginDate = new Date(user.lastLoginAt);
    if (Number.isNaN(loginDate.getTime())) return;
    weekdayMovementMap[loginDate.getDay()] = (weekdayMovementMap[loginDate.getDay()] || 0) + 1;
  });

  const weekdayLabels = weekdayOrder.map((dayIndex) => weekdayLabelByIndex[dayIndex]);
  const weekdayMovement = weekdayOrder.map((dayIndex) => weekdayMovementMap[dayIndex] || 0);

  const moduleLabels = ['Usuários', 'Permissões', 'Configurações'];
  const moduleMovement = [moduleUsage.users, moduleUsage.permissions, moduleUsage.settings];

  const peakDayIndex = weekdayMovement.findIndex((value) => value === Math.max(...weekdayMovement, 0));
  const peakDayLabel = peakDayIndex >= 0 ? weekdayLabels[peakDayIndex] : 'N/A';
  const peakDayValue = peakDayIndex >= 0 ? weekdayMovement[peakDayIndex] : 0;

  const mostAccessedModuleIndex = moduleMovement.findIndex((value) => value === Math.max(...moduleMovement, 0));
  const mostAccessedModule = mostAccessedModuleIndex >= 0 ? moduleLabels[mostAccessedModuleIndex] : 'Sem dados';

  const usersWithRecentLogin = users.filter((user) => {
    if (!user.lastLoginAt) return false;
    const loginDate = new Date(user.lastLoginAt);
    if (Number.isNaN(loginDate.getTime())) return false;
    const diffDays = (Date.now() - loginDate.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays <= 30;
  }).length;

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-[60vh]">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0 space-y-5')}>
      <section>
        <h2 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-3')}>
          Inteligência administrativa
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className={clsx(DesignTokens.japhub.card.base, DesignTokens.card.paddingSmall)}>
            <div className="flex items-start justify-between">
              <div>
                <p className={DesignTokens.typography.sectionSubtitle}>
                  Logins recentes (30 dias)
                </p>
                <p className={clsx(DesignTokens.typography.valueSmall, 'mt-1')}>{usersWithRecentLogin}</p>
              </div>
              <div className={clsx(DesignTokens.border.radius, 'bg-japhub-gray-dark p-2.5')}>
                <TrendingUp className="h-5 w-5 text-white" strokeWidth={2} />
              </div>
            </div>
          </div>

          <div className={clsx(DesignTokens.japhub.card.base, DesignTokens.card.paddingSmall)}>
            <div className="flex items-start justify-between">
              <div>
                <p className={DesignTokens.typography.sectionSubtitle}>
                  Dia com maior movimento
                </p>
                <p className={clsx(DesignTokens.typography.valueSmall, 'mt-1')}>{peakDayLabel}</p>
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>
                  {peakDayValue} logins registrados
                </p>
              </div>
              <div className={clsx(DesignTokens.border.radius, 'bg-japhub-gray-dark p-2.5')}>
                <CalendarDays className="h-5 w-5 text-white" strokeWidth={2} />
              </div>
            </div>
          </div>

          <div className={clsx(DesignTokens.japhub.card.base, DesignTokens.card.paddingSmall)}>
            <div className="flex items-start justify-between">
              <div>
                <p className={DesignTokens.typography.sectionSubtitle}>
                  Módulo mais acessado
                </p>
                <p className={clsx(DesignTokens.typography.valueSmall, 'mt-1')}>{mostAccessedModule}</p>
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>
                  Baseado em cliques do painel
                </p>
              </div>
              <div className={clsx(DesignTokens.border.radius, 'bg-japhub-gray-dark p-2.5')}>
                <Activity className="h-5 w-5 text-white" strokeWidth={2} />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 mt-4">
          <div className={clsx(DesignTokens.japhub.card.base, DesignTokens.card.paddingSmall)}>
            <h3 className={DesignTokens.typography.cardTitle}>
              Usuários ativos vs inativos
            </h3>
            <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 mb-3')}>
              Distribuição atual da base de usuários.
            </p>
            <div className="h-52">
              <Doughnut
                data={{
                  labels: ['Ativos', 'Inativos'],
                  datasets: [
                    {
                      data: [stats.active, stats.inactive],
                      backgroundColor: ['#111827', '#d1d5db'],
                      borderWidth: 0,
                    },
                  ],
                }}
                options={{
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } },
                  },
                }}
              />
            </div>
          </div>

          <div className={clsx(DesignTokens.japhub.card.base, DesignTokens.card.paddingSmall)}>
            <h3 className={DesignTokens.typography.cardTitle}>
              Tendência de logins (14 dias)
            </h3>
            <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 mb-3')}>
              Quantidade de usuários com último acesso por dia.
            </p>
            <div className="h-52">
              <Line
                data={{
                  labels: dailyLoginLabels,
                  datasets: [
                    {
                      label: 'Logins',
                      data: dailyLogins,
                      borderColor: '#111827',
                      backgroundColor: 'rgba(17,24,39,0.15)',
                      pointRadius: 2.5,
                      tension: 0.3,
                      fill: true,
                    },
                  ],
                }}
                options={{
                  maintainAspectRatio: false,
                  scales: {
                    y: {
                      beginAtZero: true,
                      ticks: { precision: 0, font: { size: 11 } },
                    },
                    x: { ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 7, font: { size: 10 } } },
                  },
                  plugins: {
                    legend: { display: false },
                  },
                }}
              />
            </div>
          </div>

          <div className={clsx(DesignTokens.japhub.card.base, DesignTokens.card.paddingSmall)}>
            <h3 className={DesignTokens.typography.cardTitle}>
              Dias de maior peso
            </h3>
            <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 mb-3')}>
              Padrão de movimento por dia da semana.
            </p>
            <div className="h-52">
              <Bar
                data={{
                  labels: weekdayLabels,
                  datasets: [
                    {
                      label: 'Movimento',
                      data: weekdayMovement,
                      backgroundColor: '#1f2937',
                      borderRadius: 6,
                    },
                  ],
                }}
                options={{
                  maintainAspectRatio: false,
                  scales: {
                    y: {
                      beginAtZero: true,
                      ticks: { precision: 0, font: { size: 11 } },
                    },
                    x: { ticks: { font: { size: 10 } } },
                  },
                  plugins: {
                    legend: { display: false },
                  },
                }}
              />
            </div>
          </div>

          <div className={clsx(DesignTokens.japhub.card.base, DesignTokens.card.paddingSmall)}>
            <h3 className={DesignTokens.typography.cardTitle}>
              Módulos mais acessados
            </h3>
            <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 mb-3')}>
              Telemetria local dos atalhos desta tela.
            </p>
            <div className="h-52">
              <Bar
                data={{
                  labels: moduleLabels,
                  datasets: [
                    {
                      label: 'Acessos',
                      data: moduleMovement,
                      backgroundColor: ['#111827', '#374151', '#6b7280'],
                      borderRadius: 6,
                    },
                  ],
                }}
                options={{
                  indexAxis: 'y',
                  maintainAspectRatio: false,
                  scales: {
                    x: {
                      beginAtZero: true,
                      ticks: { precision: 0, font: { size: 11 } },
                    },
                  },
                  plugins: {
                    legend: { display: false },
                  },
                }}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
