import { useState, useEffect } from 'react';
import { TrendingUp, DollarSign, AlertCircle, CheckCircle, XCircle, Scale, CheckCheck } from 'lucide-react';
import { StatCard } from './StatCard';
import { PerformanceChart } from './PerformanceChart';
import { useJapReceiveConfig } from '../hooks/useJapReceiveConfig';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { JapReceiveDashboardStats } from '../../../services/japreceive/types';

function formatCurrency(n: number): string {
  if (n === 0) return 'R$ 0';
  return `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

export function AdminDashboard() {
  useJapReceiveConfig();
  const [stats, setStats] = useState<JapReceiveDashboardStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    japreceiveApi.getDashboardStats()
      .then((data) => setStats(data ?? null))
      .catch(() => setStats(null))
      .finally(() => setLoadingStats(false));
  }, []);

  const firstRow = stats
    ? [
        { title: 'Previsão de Entrada', value: formatCurrency(stats.previsaoEntrada), change: '—', icon: DollarSign, color: 'blue' as const },
        { title: 'Total em Aberto', value: String(stats.totalTitulosAbertos), change: '—', icon: AlertCircle, color: 'orange' as const },
        { title: 'Total de Cobranças', value: String(stats.totalCobrancas), change: '—', icon: TrendingUp, color: 'purple' as const },
        { title: 'Títulos Pagos', value: String(stats.totalTitulosPagos), change: '—', icon: DollarSign, color: 'blue' as const },
      ]
    : [];

  const secondRow = stats
    ? [
        { title: 'Cobranças Pendentes', value: String(stats.cobrancasPendentes), change: '—', icon: AlertCircle, color: 'orange' as const },
        { title: 'Tarefas Pendentes', value: String(stats.tarefasPendentes), change: '—', icon: XCircle, color: 'red' as const },
        { title: 'Jurídico', value: String(stats.totalJuridico), change: '—', icon: Scale, color: 'purple' as const },
        { title: 'Ligações Reativas', value: String(stats.ligacoesReativasPendentes), change: '—', icon: CheckCheck, color: 'green' as const },
      ]
    : [];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-semibold text-gray-900">Dashboard</h2>
        <p className="text-gray-600 mt-2">Visão geral do sistema de cobrança - Painel Administrativo</p>
      </div>

      {loadingStats && (
        <p className="text-gray-500 mb-4">Carregando estatísticas...</p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {(firstRow.length ? firstRow : [
          { title: 'Previsão de Entrada', value: '—', change: '—', icon: DollarSign, color: 'blue' as const },
          { title: 'Total em Aberto', value: '—', change: '—', icon: AlertCircle, color: 'orange' as const },
          { title: 'Total de Cobranças', value: '—', change: '—', icon: TrendingUp, color: 'purple' as const },
          { title: 'Títulos Pagos', value: '—', change: '—', icon: DollarSign, color: 'blue' as const },
        ]).map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {(secondRow.length ? secondRow : [
          { title: 'Cobranças Pendentes', value: '—', change: '—', icon: AlertCircle, color: 'orange' as const },
          { title: 'Tarefas Pendentes', value: '—', change: '—', icon: XCircle, color: 'red' as const },
          { title: 'Jurídico', value: '—', change: '—', icon: Scale, color: 'purple' as const },
          { title: 'Ligações Reativas', value: '—', change: '—', icon: CheckCheck, color: 'green' as const },
        ]).map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
          <h3 className="font-semibold text-lg text-gray-900 mb-4">Atividades Recentes</h3>
          <div className="space-y-4">
            <p className="text-sm text-gray-500">Nenhuma atividade recente registrada.</p>
          </div>
        </div>
        <PerformanceChart />
      </div>
    </div>
  );
}
