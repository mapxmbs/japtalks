import { useCallback, useEffect, useState, useMemo } from 'react';
import { AlertTriangle, CheckCircle } from 'lucide-react';
import { PageToolbar } from '@japhub/shared';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type BudgetAlert } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayCardStack, jappaySelect } from '../../jappay/jappayUi';
import { LoadingView } from '../../../components/ui/LoadingView';

const TIPO_LABEL: Record<string, string> = {
  estouro: 'Estouro de orçamento',
  pagamento_sem_orcamento: 'Pagamento sem orçamento',
  saldo_inativo: 'Saldo inativo (sem lançamento há 45+ dias)',
};

type AlertTabKey = 'all' | 'open' | 'resolved';

export const BudgetAlertsPage = () => {
  const [alerts, setAlerts] = useState<BudgetAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [tabFilter, setTabFilter] = useState<AlertTabKey>('all');
  const [year, setYear] = useState(new Date().getFullYear());

  const fetchAlerts = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await japBudgetApi.getAlerts({ year });
      setAlerts(data ?? []);
    } catch (e) {
      console.error(e);
      toast.error('Não foi possível carregar os alertas.');
      setAlerts([]);
    } finally {
      setIsLoading(false);
    }
  }, [year]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const filtered = useMemo(() => {
    let result = alerts;
    if (tabFilter === 'open') result = result.filter((a) => !a.resolvidoEm);
    if (tabFilter === 'resolved') result = result.filter((a) => !!a.resolvidoEm);
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      result = result.filter(
        (a) =>
          (TIPO_LABEL[a.tipo] ?? a.tipo).toLowerCase().includes(q) ||
          a.codigoCentroCusto?.toLowerCase().includes(q) ||
          a.itemNome?.toLowerCase().includes(q),
      );
    }
    return result;
  }, [alerts, searchTerm, tabFilter]);

  const tabs: Array<{ id: AlertTabKey; label: string }> = [
    { id: 'all', label: 'Todos' },
    { id: 'open', label: 'Abertos' },
    { id: 'resolved', label: 'Resolvidos' },
  ];

  const handleResolve = useCallback(async (alertId: string) => {
    try {
      await japBudgetApi.resolveAlert(alertId);
      setAlerts((prev) =>
        prev.map((a) =>
          a.id === alertId ? { ...a, resolvidoEm: new Date().toISOString() } : a,
        ),
      );
      toast.success('Alerta marcado como resolvido.');
    } catch (e) {
      console.error(e);
      toast.error('Erro ao resolver alerta.');
    }
  }, []);

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={tabs}
          activeFilter={tabFilter}
          onFilterChange={(id) => setTabFilter(id as AlertTabKey)}
          onSearchChange={setSearchTerm}
          searchValue={searchTerm}
          searchPlaceholder="Buscar alerta, centro de custo, item..."
          customActions={
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={jappaySelect}>
              {[new Date().getFullYear(), new Date().getFullYear() - 1, new Date().getFullYear() - 2].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          }
        />
      }
    >
      {isLoading ? (
        <LoadingView inline />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title={searchTerm ? 'Nenhum resultado' : 'Nenhum alerta ativo'}
          description={searchTerm ? `Nenhum alerta corresponde a "${searchTerm}".` : `Nenhum alerta encontrado para ${year}.`}
        />
      ) : (
        <div className={jappayCardStack}>
          {filtered.map((a) => (
            <div key={a.id} className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 flex items-start gap-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-light/80">
                <AlertTriangle className="h-3.5 w-3.5 text-japhub-gray-medium" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-japhub-gray-dark">{TIPO_LABEL[a.tipo] ?? a.tipo}</p>
                {(a.itemNome || a.codigoCentroCusto) && (
                  <p className="mt-0.5 text-sm text-japhub-gray-medium">
                    {a.codigoCentroCusto && <span>CC: {a.codigoCentroCusto}</span>}
                    {a.itemNome && <span className="ml-2">Item: {a.itemNome}</span>}
                  </p>
                )}
                {(a.valorOrcado != null || a.valorRealizado != null) && (
                  <p className="mt-0.5 text-sm text-japhub-gray-medium">
                    Orçado: {formatCurrencyBRL(a.valorOrcado)} · Realizado: {formatCurrencyBRL(a.valorRealizado)}
                    {a.pct != null && ` · ${a.pct.toFixed(1)}%`}
                  </p>
                )}
                <p className="mt-1.5 text-sm text-japhub-gray-medium/70">{new Date(a.createdAt).toLocaleString('pt-BR')}</p>
              </div>
              {!a.resolvidoEm ? (
                <button
                  type="button"
                  onClick={() => handleResolve(a.id)}
                  className="rounded-lg border border-japhub-gray-medium/20 bg-white px-2.5 py-1.5 text-sm font-medium text-japhub-gray-dark hover:bg-japhub-gray-light/50 transition-colors"
                >
                  Resolver
                </button>
              ) : (
                <span className="flex items-center gap-1 text-sm text-japhub-gray-medium">
                  <CheckCircle className="h-3.5 w-3.5" /> Resolvido
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </JappayPageScaffold>
  );
};
