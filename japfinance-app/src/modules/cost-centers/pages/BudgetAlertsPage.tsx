import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle } from 'lucide-react';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetAlert } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';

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
    <div className="space-y-6">
      {isLoading ? (
        <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-md animate-pulse h-48" />
      ) : alerts.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="Nenhum alerta ativo"
          description="Alertas de estouro, pagamento sem orçamento e saldo inativo aparecerão aqui quando o backend estiver ativo. Thresholds configuráveis por ADM."
        />
      ) : (
        <div className="space-y-4">
          {alerts.map((a) => (
            <div
              key={a.id}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-md flex items-start gap-4"
            >
              <div className="rounded-xl p-2.5 bg-japhub-gray-light text-japhub-text">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-japhub-text">{TIPO_LABEL[a.tipo] ?? a.tipo}</p>
                {(a.itemNome || a.codigoCentroCusto) && (
                  <p className="text-sm text-japhub-gray-medium mt-1">
                    {a.codigoCentroCusto && <span>CC: {a.codigoCentroCusto}</span>}
                    {a.itemNome && <span className="ml-2">Item: {a.itemNome}</span>}
                  </p>
                )}
                {(a.valorOrcado != null || a.valorRealizado != null) && (
                  <p className="text-sm text-japhub-gray-medium mt-1">
                    Orçado: {formatCurrencyBRL(a.valorOrcado)} · Realizado: {formatCurrencyBRL(a.valorRealizado)}
                    {a.pct != null && ` · ${a.pct.toFixed(1)}%`}
                  </p>
                )}
                <p className="text-xs text-japhub-gray-medium mt-2">{new Date(a.createdAt).toLocaleString('pt-BR')}</p>
              </div>
              {!a.resolvidoEm && (
                <button
                  type="button"
                  onClick={() => toast('Marcar como resolvido disponível quando o backend estiver ativo.')}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-japhub-text hover:bg-japhub-gray-light"
                >
                  Resolver
                </button>
              )}
              {a.resolvidoEm && (
                <span className="flex items-center gap-1 text-sm text-japhub-gray-medium">
                  <CheckCircle className="h-4 w-4" /> Resolvido
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
