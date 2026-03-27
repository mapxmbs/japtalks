import { useEffect, useMemo, useState, useCallback } from 'react';
import clsx from 'clsx';
import { Wallet, AlertTriangle, CalendarClock, CheckCircle2, AlertCircle } from 'lucide-react';
import { DesignTokens } from '@japhub/shared';
import { Pie, PieChart, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { japFinanceApi } from '../../../services/japFinanceApi';
import { DashboardMetrics } from '../../../services/types';
import { MetricCard } from '../../../components/ui/MetricCard';
import { formatCurrencyBRL, formatPercent } from '../../../utils/transformers';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Button } from '../../../components/ui/Button';
import toast from 'react-hot-toast';

const PIE_COLORS = ['#202121', '#6B7280', '#9CA3AF', '#D1D5DB'];

export const JAPPayDashboardPage = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchMetrics = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await japFinanceApi.getDashboardMetrics();
      setMetrics(data);
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível carregar as métricas.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  // Listener para atualizar dashboard quando pagamento é executado em outras páginas
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'payment-executed' && e.newValue) {
        // Pagamento foi executado, recarregar métricas
        fetchMetrics();
        // Limpar o evento
        localStorage.removeItem('payment-executed');
      }
    };

    const handlePaymentExecuted = () => {
      // Pagamento foi executado na mesma aba, recarregar métricas
      fetchMetrics();
      localStorage.removeItem('payment-executed');
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('payment-executed', handlePaymentExecuted);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('payment-executed', handlePaymentExecuted);
    };
  }, [fetchMetrics]);

  const requestStatusData = useMemo(() => metrics?.totalsByStatus ?? [], [metrics]);
  const typeData = useMemo(() => metrics?.totalsByType ?? [], [metrics]);

  if (isLoading || !metrics) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm animate-pulse"
          />
        ))}
      </div>
    );
  }

  const approvedCount = requestStatusData
    .filter((item) => item.status === 'PAID' || item.status === 'CLOSED')
    .reduce((acc, curr) => acc + curr.count, 0);

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Solicitações totais"
          value={metrics.totalRequests.toString()}
          caption="Fluxo completo desde a solicitação ao pagamento."
          icon={Wallet}
          variant="neutral"
        />
        <MetricCard
          title="Valor bruto programado"
          value={formatCurrencyBRL(metrics.amounts.gross)}
          caption="Somatório das requisições em aprovação e pagamento."
          icon={CalendarClock}
          variant="neutral"
        />
        <MetricCard
          title="Pagamentos concluídos"
          value={approvedCount.toString()}
          caption="Solicitações finalizadas com comprovante."
          icon={CheckCircle2}
          variant="neutral"
          trend={{
            value: formatPercent((approvedCount / Math.max(metrics.totalRequests, 1)) * 100),
            tone: 'up',
            description: 'Índice de conclusão do fluxo',
          }}
        />
        <MetricCard
          title="Alertas críticos"
          value={`${metrics.overdueCount}`}
          caption="Solicitações fora do SLA ou sem disponibilidade."
          icon={AlertTriangle}
          variant="neutral"
          trend={{
            value: `${metrics.dueSoonCount} proximidades`,
            tone: metrics.overdueCount > 0 ? 'down' : 'neutral',
            description: 'Pagamentos com vencimento em 72h',
          }}
        />
      </section>

      {/* Métrica de despesas não previstas */}
      {metrics.unplannedExpenses && metrics.unplannedExpenses.count > 0 && (
        <section className="grid gap-4 sm:grid-cols-1">
          <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 shadow-sm flex items-center gap-4">
            <div className="flex-shrink-0 rounded-full bg-orange-100 p-3">
              <AlertCircle className="h-6 w-6 text-orange-600" />
            </div>
            <div>
              <h4 className={clsx(DesignTokens.typography.label, 'font-semibold', '!text-orange-800')}>Despesas não previstas</h4>
              <p className={clsx(DesignTokens.typography.value, '!text-orange-700')}>{formatCurrencyBRL(metrics.unplannedExpenses.totalAmount)}</p>
              <p className={clsx(DesignTokens.typography.bodySmall, '!text-xs', '!text-orange-600')}>{metrics.unplannedExpenses.count} solicitação(ões) não prevista(s) no orçamento</p>
            </div>
          </div>
        </section>
      )}

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col items-center justify-center mb-6">
            <h3 className={clsx(DesignTokens.typography.sectionTitle, '!text-japhub-text', 'text-center mb-2')}>Distribuição por tipo</h3>
            <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium', 'text-center mb-4')}>
              Proporção entre pagamentos internos e fornecedores.
            </p>
            <Button variant="secondary" size="sm" onClick={() => toast.success('Exportação em andamento...')}>
              Exportar visão
            </Button>
          </div>
          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={typeData.map((item, index) => ({
                    name: item.requestType === 'INTERNAL' ? 'Pagamentos Internos' : 'Contas e Fornecedores',
                    value: item.count,
                    color: PIE_COLORS[index % PIE_COLORS.length],
                  }))}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="#F0EFEE"
                  strokeWidth={2}
                >
                  {typeData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [`${value} solicitações`, 'Total']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(0,0,0,0.05)',
                    background: 'rgba(255,255,255,0.95)',
                    fontFamily: 'Inter, sans-serif',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col items-center justify-center mb-6">
            <h3 className={clsx(DesignTokens.typography.sectionTitle, '!text-japhub-text', 'text-center')}>Status do fluxo</h3>
            <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium', 'text-center mt-2')}>Monitore a evolução de cada etapa da jornada de pagamento.</p>
          </div>
          <div className="mt-6 grid gap-4">
            {requestStatusData.map((item) => (
              <div
                key={item.status}
                className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-5 py-3 shadow-sm"
              >
                <div className="flex flex-col gap-1">
                  <StatusBadge value={item.status} withDescription />
                </div>
                <span className={clsx(DesignTokens.typography.valueSmall, '!text-lg', '!text-japhub-text')}>{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

