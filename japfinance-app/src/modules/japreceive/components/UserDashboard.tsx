import { useState, useEffect } from 'react';
import {
  DollarSign,
  Target,
  TrendingUp,
  Users,
  PhoneCall,
  Mail,
  Calendar,
  CheckCircle,
  Clock,
} from 'lucide-react';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { CobradorDetalhe } from '../../../services/japreceive/types';
import { UserPerformanceChart } from './UserPerformanceChart';

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffH = Math.floor(diffMin / 60);
  const diffD = Math.floor(diffH / 24);
  if (diffMin < 60) return `há ${diffMin} min`;
  if (diffH < 24) return `há ${diffH} hora${diffH > 1 ? 's' : ''}`;
  return `há ${diffD} dia${diffD > 1 ? 's' : ''}`;
}

export interface UserDashboardProps {
  /** Quando preenchido (admin visualizando como cobrador), carrega dados deste usuário. */
  viewingUserId?: string;
}

export function UserDashboard({ viewingUserId }: UserDashboardProps = {}) {
  const [detalhe, setDetalhe] = useState<CobradorDetalhe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tarefas, setTarefas] = useState<
    Array<{ titulo?: { valor: number; cliente?: { nome: string } | null } | null; createdAt: string }>
  >([]);

  useEffect(() => {
    let cancelled = false;
    const fetchDetalhe = viewingUserId
      ? japreceiveApi.getCobradorDetalhe(viewingUserId)
      : japreceiveApi.getCobradorMeDetalhe();
    Promise.all([fetchDetalhe, viewingUserId ? Promise.resolve([]) : japreceiveApi.getTarefas()])
      .then(([d, t]) => {
        if (!cancelled) {
          setDetalhe(d ?? null);
          setTarefas(Array.isArray(t) ? t.slice(0, 8) : []);
          setError(d ? null : 'Dados não encontrados');
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e?.response?.data?.message || e?.message || 'Erro ao carregar dashboard');
          setDetalhe(null);
          setTarefas([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [viewingUserId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Carregando...</p>
      </div>
    );
  }

  if (error || !detalhe) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="rounded-lg bg-red-50 text-red-700 p-4">{error ?? 'Dados não encontrados'}</div>
      </div>
    );
  }

  const trendLabel = detalhe.performance >= 0 ? `+${detalhe.performance.toFixed(1)}%` : `${detalhe.performance.toFixed(1)}%`;
  const trendUp = detalhe.performance >= 0;

  // Primeira linha: dados reais da API
  const metricsCobranca = [
    {
      label: 'Total Cobrado Hoje',
      value: `R$ ${detalhe.collected.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
      icon: DollarSign,
      trend: trendLabel,
      trendUp,
      colorClass: 'green' as const,
    },
    {
      label: 'Ligações Realizadas',
      value: String(detalhe.totalCalls),
      icon: PhoneCall,
      trend: trendLabel,
      trendUp,
      colorClass: 'blue' as const,
    },
    {
      label: 'Acordos Fechados',
      value: String(Math.round((detalhe.successRate / 100) * detalhe.totalCalls) || 0),
      icon: CheckCircle,
      trend: `${detalhe.successRate.toFixed(1)}%`,
      trendUp: detalhe.successRate >= 0,
      colorClass: 'purple' as const,
    },
    {
      label: 'Taxa de Conversão',
      value: `${detalhe.performance.toFixed(1)}%`,
      icon: Target,
      trend: trendLabel,
      trendUp,
      colorClass: 'orange' as const,
    },
  ];

  const secondRowMetrics = [
    { label: 'E-mails Enviados', value: '—', icon: Mail, colorClass: 'cyan' as const },
    { label: 'Promessas de Pagamento', value: '—', icon: Calendar, colorClass: 'indigo' as const },
    { label: 'Tempo Médio de Atendimento', value: '—', icon: Clock, colorClass: 'gray' as const },
    { label: 'Títulos Pendentes', value: String(detalhe.pendingTitles), icon: Users, colorClass: 'green' as const },
  ];

  const recentActivities = tarefas.map((t) => ({
    user: 'Você',
    action: 'Tarefa na fila',
    target: `${t.titulo?.cliente?.nome ?? 'Cliente'} • R$ ${t.titulo?.valor != null ? t.titulo.valor.toLocaleString('pt-BR') : '—'}`,
    time: formatTimeAgo(new Date(t.createdAt)),
  }));

  const iconBgMap = {
    green: 'bg-green-100',
    blue: 'bg-blue-100',
    purple: 'bg-purple-100',
    orange: 'bg-orange-100',
    cyan: 'bg-cyan-100',
    indigo: 'bg-indigo-100',
    gray: 'bg-gray-100',
  };
  const iconColorMap = {
    green: 'text-green-600',
    blue: 'text-blue-600',
    purple: 'text-purple-600',
    orange: 'text-orange-600',
    cyan: 'text-cyan-600',
    indigo: 'text-indigo-600',
    gray: 'text-gray-600',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header - idêntico ao design DashboardCobranca */}
      <div className="bg-white border-b border-gray-200 px-8 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard de Cobrança</h1>
            <p className="text-sm text-gray-500 mt-1">Acompanhamento em tempo real das atividades de cobrança</p>
          </div>
        </div>
      </div>

      {/* Content - Todo o dashboard dentro de um card */}
      <div className="p-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
          {/* Primeira Linha de Métricas */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            {metricsCobranca.map((metric, index) => {
              const Icon = metric.icon;
              return (
                <div
                  key={index}
                  className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-12 h-12 rounded-xl ${iconBgMap[metric.colorClass]} flex items-center justify-center`}>
                      <Icon className={`w-6 h-6 ${iconColorMap[metric.colorClass]}`} />
                    </div>
                    {metric.trend && (
                      <div className={`flex items-center gap-1 ${metric.trendUp ? 'text-green-600' : 'text-red-600'}`}>
                        <TrendingUp className={`w-4 h-4 ${!metric.trendUp ? 'rotate-180' : ''}`} />
                        <span className="text-sm font-semibold">{metric.trend}</span>
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mb-1">{metric.label}</p>
                  <p className="text-2xl font-bold text-gray-900">{metric.value}</p>
                </div>
              );
            })}
          </div>

          {/* Segunda Linha de Métricas */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {secondRowMetrics.map((metric, index) => {
              const Icon = metric.icon;
              return (
                <div
                  key={index}
                  className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`w-12 h-12 rounded-xl ${iconBgMap[metric.colorClass]} flex items-center justify-center`}>
                      <Icon className={`w-6 h-6 ${iconColorMap[metric.colorClass]}`} />
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-1">{metric.label}</p>
                  <p className="text-2xl font-bold text-gray-900">{metric.value}</p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Atividades Recentes - mesmo layout do design */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="font-semibold text-lg text-gray-900 mb-4">Atividades Recentes de Cobrança</h3>
              <div className="space-y-4">
                {recentActivities.length === 0 ? (
                  <p className="text-sm text-gray-500">Nenhuma tarefa recente na fila.</p>
                ) : (
                  recentActivities.map((activity, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 pb-4 border-b border-gray-100 last:border-0 last:pb-0"
                    >
                      <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-semibold text-sm">{activity.user.charAt(0)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900">
                          <span className="font-medium">{activity.user}</span> {activity.action}
                        </p>
                        <p className="text-sm text-gray-500">
                          {activity.target} • {activity.time}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Gráfico de desempenho - mantém dados reais */}
            <UserPerformanceChart
              monthlyData={detalhe.monthlyPerformance.map((m) => ({
                month: m.month.length >= 3 ? m.month.slice(0, 3) : m.month,
                cobrado: m.collected,
                meta: m.meta,
              }))}
              metaAtual={detalhe.meta}
              alcancado={detalhe.collected}
              percentual={detalhe.performance}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
