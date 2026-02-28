import { useState, useEffect } from 'react';
import { DollarSign, CheckCircle, AlertCircle, FileText } from 'lucide-react';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { CobradorDetalhe } from '../../../services/japreceive/types';
import { StatCard } from './StatCard';
import { UserPerformanceChart } from './UserPerformanceChart';

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffH = Math.floor(diffMin / 60);
  const diffD = Math.floor(diffH / 24);
  if (diffMin < 60) return `${diffMin} min atrás`;
  if (diffH < 24) return `${diffH} hora${diffH > 1 ? 's' : ''} atrás`;
  return `${diffD} dia${diffD > 1 ? 's' : ''} atrás`;
}

export function UserDashboard() {
  const [detalhe, setDetalhe] = useState<CobradorDetalhe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tarefas, setTarefas] = useState<Array<{ titulo?: { valor: number; cliente?: { nome: string } | null } | null; createdAt: string }>>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([japreceiveApi.getCobradorMeDetalhe(), japreceiveApi.getTarefas()])
      .then(([d, t]) => {
        if (!cancelled) {
          setDetalhe(d ?? null);
          setTarefas(Array.isArray(t) ? t.slice(0, 5) : []);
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
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="p-8">
        <h2 className="text-3xl font-semibold text-gray-900">Dashboard</h2>
        <p className="text-gray-600 mt-2">Carregando...</p>
      </div>
    );
  }

  if (error || !detalhe) {
    return (
      <div className="p-8">
        <h2 className="text-3xl font-semibold text-gray-900">Dashboard</h2>
        <div className="mt-4 rounded-lg bg-red-50 text-red-700 p-4">{error ?? 'Dados não encontrados'}</div>
      </div>
    );
  }

  const userStats = [
    { title: 'Previsão de Entrada', value: `R$ ${detalhe.meta.toLocaleString('pt-BR')}`, change: 'Meta do mês', icon: DollarSign, color: 'blue' as const },
    { title: 'Saldo Arrecadado', value: `R$ ${detalhe.collected.toLocaleString('pt-BR')}`, change: `${detalhe.performance}% este mês`, icon: CheckCircle, color: 'green' as const },
    { title: 'Total de Cobranças', value: String(detalhe.totalCalls), change: 'Concluídas', icon: FileText, color: 'purple' as const },
    { title: 'Cobranças Pendentes', value: String(detalhe.pendingTitles), change: 'Na fila', icon: AlertCircle, color: 'orange' as const },
  ];

  const recentActivities = tarefas.map((t) => ({
    action: 'Tarefa na fila',
    target: `Cliente: ${t.titulo?.cliente?.nome ?? '—'}`,
    value: t.titulo?.valor != null ? `R$ ${t.titulo.valor.toLocaleString('pt-BR')}` : '—',
    time: formatTimeAgo(new Date(t.createdAt)),
    status: 'pending' as const,
  }));

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-semibold text-gray-900">Dashboard</h2>
        <p className="text-base text-gray-600 mt-2">Visão geral do seu desempenho de cobranças</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {userStats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
          <h3 className="font-semibold text-lg text-gray-900 mb-4">Atividades Recentes</h3>
          <div className="space-y-4">
            {recentActivities.length === 0 ? (
              <p className="text-gray-500 text-sm">Nenhuma tarefa recente na fila.</p>
            ) : (
              recentActivities.map((activity, index) => (
                <div key={index} className="flex items-start gap-3 pb-4 border-b border-gray-100 last:border-0 last:pb-0">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-yellow-100">
                    <AlertCircle className="w-5 h-5 text-yellow-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{activity.action}</p>
                    <p className="text-sm text-gray-600">{activity.target}</p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-sm font-semibold text-gray-900">{activity.value}</span>
                      <span className="text-xs text-gray-500">{activity.time}</span>
                    </div>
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
  );
}
