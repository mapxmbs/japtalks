import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle } from 'lucide-react';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetAlert } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const TIPO_LABEL: Record<string, string> = {
  estouro: 'Estouro de orçamento',
  pagamento_sem_orcamento: 'Pagamento sem orçamento',
  saldo_inativo: 'Saldo inativo (sem lançamento há 45+ dias)',
};

export const BudgetAlertsPage = () => {
  const [alerts, setAlerts] = useState<BudgetAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetch = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await japBudgetApi.getAlerts({ year: new Date().getFullYear() });
      setAlerts(data ?? []);
    } catch (e) {
      console.error(e);
      toast.error('Não foi possível carregar os alertas.');
      setAlerts([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return (
    <div className="space-y-4">
      {isLoading ? (
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white animate-pulse h-48" />
      ) : alerts.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="Nenhum alerta ativo"
          description="Alertas de estouro, pagamento sem orçamento e saldo inativo aparecerão aqui quando o backend estiver ativo. Thresholds configuráveis por ADM."
        />
      ) : (
        <div className="space-y-2">
          {alerts.map((a) => (
            <div
              key={a.id}
              className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 flex items-start gap-3"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-light/80">
                <AlertTriangle className="h-3.5 w-3.5 text-japhub-gray-medium" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-japhub-gray-dark">
                  {TIPO_LABEL[a.tipo] ?? a.tipo}
                </p>
                {(a.itemNome || a.codigoCentroCusto) && (
                  <p className="mt-0.5 text-xs text-japhub-gray-medium">
                    {a.codigoCentroCusto && <span>CC: {a.codigoCentroCusto}</span>}
                    {a.itemNome && <span className="ml-2">Item: {a.itemNome}</span>}
                  </p>
                )}
                {(a.valorOrcado != null || a.valorRealizado != null) && (
                  <p className="mt-0.5 text-xs text-japhub-gray-medium">
                    Orçado: {formatCurrencyBRL(a.valorOrcado)} · Realizado: {formatCurrencyBRL(a.valorRealizado)}
                    {a.pct != null && ` · ${a.pct.toFixed(1)}%`}
                  </p>
                )}
                <p className="mt-1.5 text-xs text-japhub-gray-medium/70">
                  {new Date(a.createdAt).toLocaleString('pt-BR')}
                </p>
              </div>
              {!a.resolvidoEm && (
                <button
                  type="button"
                  onClick={() => toast('Marcar como resolvido disponível quando o backend estiver ativo.')}
                  className="rounded-lg border border-japhub-gray-medium/20 bg-white px-2.5 py-1.5 text-sm font-medium text-japhub-gray-dark hover:bg-japhub-gray-light/50 transition-colors"
                >
                  Resolver
                </button>
              )}
              {a.resolvidoEm && (
                <span className="flex items-center gap-1 text-xs text-japhub-gray-medium">
                  <CheckCircle className="h-3.5 w-3.5" /> Resolvido
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
