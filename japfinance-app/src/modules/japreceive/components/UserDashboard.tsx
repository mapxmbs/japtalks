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
      <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center">
        <p className="text-japhub-gray-medium">Carregando...</p>
      </div>
    );
  }

  if (error || !detalhe) {
    return (
      <div className="min-h-screen bg-japhub-gray-light p-8">
        <div className="rounded-lg bg-error-50 text-error-700 p-4">{error ?? 'Dados não encontrados'}</div>
      </div>
    );
  }

  const trendLabel = detalhe.performance >= 0 ? `+${detalhe.performance.toFixed(1)}%` : `${detalhe.performance.toFixed(1)}%`;
  const trendUp = detalhe.performance >= 0;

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
    green: 'bg-japhub-gray-light',
    blue: 'bg-japhub-gray-light',
    purple: 'bg-japhub-gray-light',
    orange: 'bg-japhub-gray-light',
    cyan: 'bg-japhub-gray-light',
    indigo: 'bg-japhub-gray-light',
    gray: 'bg-japhub-gray-light',
  };
  const iconColorMap = {
    green: 'text-japhub-gray-dark',
    blue: 'text-japhub-gray-dark',
    purple: 'text-japhub-gray-dark',
    orange: 'text-japhub-gray-dark',
    cyan: 'text-japhub-gray-dark',
    indigo: 'text-japhub-gray-dark',
    gray: 'text-japhub-gray-dark',
  };

  return (
    <div className="min-h-screen bg-japhub-gray-light">
      <div className="bg-white border-b border-japhub-gray-light px-8 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-japhub-black">Dashboard de Cobrança</h1>
            <p className="text-sm text-japhub-gray-medium mt-1">Acompanhamento em tempo real das atividades de cobrança</p>
          </div>
        </div>
      </div>

      <div className="p-8">
        <div className="bg-white rounded-xl shadow-sm border border-japhub-gray-light p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            {metricsCobranca.map((metric, index) => {
              const Icon = metric.icon;
              return (
                <div
                  key={index}
                  className="bg-white border border-japhub-gray-light rounded-xl p-5 hover:shadow-lg hover:-translate-y-1 duration-200"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 rounded-lg ${iconBgMap[metric.colorClass]} flex items-center justify-center`}>
                      <Icon className={`w-5 h-5 ${iconColorMap[metric.colorClass]}`} />
                    </div>
                    {metric.trend && (
                      <div className={`flex items-center gap-1 ${metric.trendUp ? 'text-success-600' : 'text-error-600'}`}>
                        <TrendingUp className={`w-4 h-4 ${!metric.trendUp ? 'rotate-180' : ''}`} />
                        <span className="text-sm font-semibold">{metric.trend}</span>
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-japhub-gray-medium mb-1">{metric.label}</p>
                  <p className="text-2xl font-bold text-japhub-black">{metric.value}</p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {secondRowMetrics.map((metric, index) => {
              const Icon = metric.icon;
              return (
                <div
                  key={index}
                  className="bg-white border border-japhub-gray-light rounded-xl p-5 hover:shadow-lg hover:-translate-y-1 duration-200"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`w-10 h-10 rounded-lg ${iconBgMap[metric.colorClass]} flex items-center justify-center`}>
                      <Icon className={`w-5 h-5 ${iconColorMap[metric.colorClass]}`} />
                    </div>
                  </div>
                  <p className="text-sm text-japhub-gray-medium mb-1">{metric.label}</p>
                  <p className="text-2xl font-bold text-japhub-black">{metric.value}</p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-japhub-gray-light p-6">
              <h3 className="font-semibold text-xl text-japhub-black mb-4">Atividades Recentes de Cobrança</h3>
              <div className="space-y-4">
                {recentActivities.length === 0 ? (
                  <p className="text-sm text-japhub-gray-medium">Nenhuma tarefa recente na fila.</p>
                ) : (
                  recentActivities.map((activity, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 pb-4 border-b border-japhub-gray-light last:border-0 last:pb-0"
                    >
                      <div className="w-8 h-8 rounded-full bg-japhub-gray-dark flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-semibold text-sm">{activity.user.charAt(0)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-japhub-black">
                          <span className="font-medium">{activity.user}</span> {activity.action}
                        </p>
                        <p className="text-sm text-japhub-gray-medium">
                          {activity.target} • {activity.time}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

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
