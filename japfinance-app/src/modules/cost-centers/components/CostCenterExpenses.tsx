import { useEffect, useState } from 'react';
import {
  Filter,
  X,
  Search,
  ChevronDown,
  Receipt,
  TrendingUp,
  Package,
  Tag,
  Building,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { DesignTokens } from '@japhub/shared';
import { costCentersApi } from '../../../services/japFinanceApi';
import { formatCurrencyBRL, formatCurrencyCompact } from '../../../utils/transformers';
import { MetricCard } from '../../../components/ui/MetricCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { LoadingView } from '../../../components/ui/LoadingView';
import toast from 'react-hot-toast';
import clsx from 'clsx';

interface CostCenterExpensesProps {
  costCenterId: string;
  year: number;
}

interface ExpenseItem {
  id: string;
  item: string;
  code: string;
  category: string;
}

const statusLabels: Record<string, string> = {
  SUBMITTED: 'Submetido',
  BUDGET_APPROVED: 'Orç. Aprovado',
  BUDGET_WARNING: 'Orç. Alerta',
  BUDGET_REJECTED: 'Orç. Rejeitado',
  COMPLIANCE_PENDING: 'Compliance Pend.',
  COMPLIANCE_APPROVED: 'Compliance Aprov.',
  COMPLIANCE_REJECTED: 'Compliance Rejeit.',
  AWAITING_SCHEDULING: 'Aguard. Prog.',
  SCHEDULED: 'Programado',
  PAID: 'Pago',
  CLOSED: 'Fechado',
  CANCELED: 'Cancelado',
};

export const CostCenterExpenses = ({ costCenterId, year }: CostCenterExpensesProps) => {
  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [expenseItems, setExpenseItems] = useState<ExpenseItem[]>([]);
  
  // Filtros
  const [itemId, setItemId] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [supplierName, setSupplierName] = useState<string>('');
  const [dueStart, setDueStart] = useState<string>('');
  const [dueEnd, setDueEnd] = useState<string>('');
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  // Buscar itens de despesa para o dropdown
  useEffect(() => {
    const fetchItems = async () => {
      try {
        const items = await costCentersApi.listExpenseItems({ costCenterId, limit: 1000 });
        setExpenseItems(items);
      } catch (error) {
        console.error('Erro ao carregar itens:', error);
      }
    };
    fetchItems();
  }, [costCenterId]);

  // Buscar dados de gastos
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const result = await costCentersApi.listCostCenterRequests({
          costCenterId,
          year,
          dueStart: dueStart || undefined,
          dueEnd: dueEnd || undefined,
          itemId: itemId || undefined,
          category: category || undefined,
          supplierName: supplierName || undefined,
          status: selectedStatuses.length > 0 ? selectedStatuses : undefined,
          page,
          limit: 20,
        });
        setData(result);
      } catch (error: any) {
        console.error('Erro ao carregar gastos:', error);
        const errorMessage = error?.response?.data?.message || error?.message || 'Erro ao carregar gastos';
        toast.error(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [costCenterId, year, itemId, category, supplierName, dueStart, dueEnd, selectedStatuses, page]);

  const clearFilters = () => {
    setItemId('');
    setCategory('');
    setSupplierName('');
    setDueStart('');
    setDueEnd('');
    setSelectedStatuses([]);
    setPage(1);
  };

  const hasActiveFilters = itemId || category || supplierName || dueStart || dueEnd || selectedStatuses.length > 0;

  // Função para alternar status no filtro
  const toggleStatusFilter = (status: string) => {
    setSelectedStatuses(prev => {
      if (prev.includes(status)) {
        return prev.filter(s => s !== status);
      } else {
        return [...prev, status];
      }
    });
    setPage(1);
  };

  // Calcular totais do resumo
  const totalRequests = data?.summaryByStatus?.reduce((sum: number, s: any) => sum + s.count, 0) || 0;
  const totalAmount = data?.summaryByStatus?.reduce((sum: number, s: any) => sum + s.totalAmount, 0) || 0;

  // Obter categorias únicas para o dropdown
  const uniqueCategories = data?.topCategories?.map((c: any) => c.category) || [];

  if (isLoading && !data) {
    return (
      <div className="rounded-xl border border-japhub-gray-medium/12 bg-white p-4">
        <LoadingView inline />
      </div>
    );
  }

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h3 className={DesignTokens.typography.sectionSubtitle}>
            Insights Operacionais
          </h3>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>
            Análise detalhada de solicitações de pagamento do centro de custo
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className={clsx(
            'flex items-center gap-2 rounded-lg border border-japhub-gray-medium/12 bg-white px-4 py-2 transition-colors hover:bg-japhub-gray-light flex-shrink-0',
            DesignTokens.typography.label,
          )}
        >
          <Filter className="h-4 w-4" />
          Filtros
          {hasActiveFilters && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-japhub-gray-dark text-sm font-semibold text-white">
              {[itemId, category, supplierName, dueStart, selectedStatuses.length > 0].filter(Boolean).length}
            </span>
          )}
        </button>
      </div>

      {/* Filtros */}
      {showFilters && (
        <div className="rounded-xl border border-japhub-gray-medium/12 bg-white p-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Item */}
            <div>
              <label className={clsx(DesignTokens.typography.label, 'mb-2 block')}>
                Item
              </label>
              <select
                value={itemId}
                onChange={(e) => {
                  setItemId(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-japhub-gray-medium/12 bg-white px-3 py-2 text-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
              >
                <option value="">Todos os itens</option>
                {expenseItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.item}
                  </option>
                ))}
              </select>
            </div>

            {/* Categoria */}
            <div>
              <label className={clsx(DesignTokens.typography.label, 'mb-2 block')}>
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-japhub-gray-medium/12 bg-white px-3 py-2 text-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
              >
                <option value="">Todas as categorias</option>
                {uniqueCategories.map((cat: string) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Fornecedor */}
            <div>
              <label className={clsx(DesignTokens.typography.label, 'mb-2 block')}>
                Fornecedor
              </label>
              <input
                type="text"
                value={supplierName}
                onChange={(e) => {
                  setSupplierName(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar fornecedor..."
                className="w-full rounded-lg border border-japhub-gray-medium/12 bg-white px-3 py-2 text-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
              />
            </div>

            {/* Período */}
            <div>
              <label className={clsx(DesignTokens.typography.label, 'mb-2 block')}>
                Período (Vencimento)
              </label>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={dueStart}
                  onChange={(e) => {
                    setDueStart(e.target.value);
                    setPage(1);
                  }}
                  className="flex-1 rounded-lg border border-japhub-gray-medium/12 bg-white px-3 py-2 text-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
                />
                <input
                  type="date"
                  value={dueEnd}
                  onChange={(e) => {
                    setDueEnd(e.target.value);
                    setPage(1);
                  }}
                  className="flex-1 rounded-lg border border-japhub-gray-medium/12 bg-white px-3 py-2 text-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
                />
              </div>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-medium text-japhub-gray-medium hover:text-japhub-gray-dark flex items-center gap-2 transition-colors"
              >
                <X className="h-4 w-4" />
                Limpar filtros
              </button>
            </div>
          )}
        </div>
      )}

      {/* Pipeline por Status - Visão Gerencial */}
      {data?.summaryByStatus && data.summaryByStatus.length > 0 && (
        <div className="rounded-xl border border-japhub-gray-medium/12 bg-white p-4">
          <h4 className={DesignTokens.typography.sectionSubtitle}>
            Pipeline por Status
          </h4>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-4">
            {data.summaryByStatus.map((statusItem: any) => {
              const isSelected = selectedStatuses.includes(statusItem.status);
              return (
                <button
                  key={statusItem.status}
                  type="button"
                  onClick={() => toggleStatusFilter(statusItem.status)}
                  className={clsx(
                    'text-left rounded-lg border p-3 transition-all',
                    isSelected
                      ? 'border-info-500 bg-info-50'
                      : 'border-japhub-gray-medium/12 bg-white hover:border-info-300',
                  )}
                  title={`Clique para ${isSelected ? 'remover' : 'adicionar'} filtro`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <span className={clsx(
                      'text-sm font-semibold uppercase tracking-wide truncate flex-1',
                      isSelected ? 'text-info-700' : 'text-japhub-gray-medium',
                    )}>
                      {statusLabels[statusItem.status] || statusItem.status}
                    </span>
                    {isSelected && (
                      <div className="flex-shrink-0 h-4 w-4 rounded-full bg-info-500 flex items-center justify-center">
                        <span className="text-white text-sm">✓</span>
                      </div>
                    )}
                  </div>
                  <div className={clsx(
                    'text-sm font-semibold tabular-nums mb-0.5',
                    isSelected ? 'text-info-700' : 'text-japhub-gray-dark',
                  )}>
                    {statusItem.count} solicitaç{statusItem.count === 1 ? 'ão' : 'ões'}
                  </div>
                  <div
                    className={clsx(
                      'text-sm font-semibold tabular-nums truncate',
                      isSelected ? 'text-info-600' : 'text-japhub-gray-medium',
                    )}
                    title={formatCurrencyBRL(statusItem.totalAmount)}
                  >
                    {formatCurrencyCompact(statusItem.totalAmount)}
                  </div>
                </button>
              );
            })}
          </div>
          {selectedStatuses.length > 0 && (
            <div className="mt-4 pt-4 border-t border-japhub-gray-medium/12 flex items-center justify-between">
              <span className="text-sm text-japhub-gray-medium">
                Filtrando por {selectedStatuses.length} status selecionado{selectedStatuses.length > 1 ? 's' : ''}
              </span>
              <button
                type="button"
                onClick={() => setSelectedStatuses([])}
                className="text-sm font-medium text-info-600 hover:text-info-700 transition-colors"
              >
                Limpar filtro de status
              </button>
            </div>
          )}
        </div>
      )}

      {/* Cards de resumo - KPIs Principais */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total de Solicitações"
          value={totalRequests.toString()}
          caption="Quantidade no período"
          icon={Receipt}
          variant="neutral"
        />
        <MetricCard
          title="Valor Total"
          value={formatCurrencyBRL(totalAmount)}
          caption="Soma de todos os valores"
          icon={TrendingUp}
          variant="info"
        />
        <MetricCard
          title="Top Item"
          value={data?.topItems?.[0]?.itemName || 'N/A'}
          caption={data?.topItems?.[0] ? formatCurrencyBRL(data.topItems[0].totalAmount) : '-'}
          icon={Package}
          variant="success"
        />
        <MetricCard
          title="Top Categoria"
          value={data?.topCategories?.[0]?.category || 'N/A'}
          caption={data?.topCategories?.[0] ? formatCurrencyBRL(data.topCategories[0].totalAmount) : '-'}
          icon={Tag}
          variant="warning"
        />
      </div>

      {/* Tabela detalhada de solicitações */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h4 className={DesignTokens.typography.sectionSubtitle}>
            Detalhamento de Solicitações
          </h4>
          {data?.pagination && (
            <span className="text-sm text-japhub-gray-medium">
              {data.pagination.total} solicitaç{data.pagination.total === 1 ? 'ão' : 'ões'} encontrada{data.pagination.total === 1 ? '' : 's'}
            </span>
          )}
        </div>
        
        <div className="rounded-xl border border-japhub-gray-medium/12 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-japhub-gray-medium/12">
            <h5 className="text-sm font-semibold text-japhub-gray-dark">
              Todas as Solicitações
            </h5>
          </div>

        {!data?.data || data.data.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={Receipt}
              title="Nenhuma solicitação encontrada"
              description="Não há solicitações para os filtros selecionados."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-y border-japhub-gray-medium/12 bg-japhub-gray-light/50">
                  <tr>
                    {['Status', 'Fornecedor/Item', 'Categoria', 'Valor', 'Vencimento', 'Criado em'].map((col, i) => (
                      <th
                        key={col}
                        className={clsx(
                          DesignTokens.typography.sectionSubtitle,
                          'px-4 py-3',
                          col === 'Valor' ? 'text-right' : 'text-left',
                        )}
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-japhub-gray-medium/12 bg-white">
                  {data.data.map((request: any) => (
                    <tr key={request.id} className="transition-colors hover:bg-japhub-gray-light/30">
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="inline-flex rounded-full px-2 py-0.5 text-sm font-semibold bg-info-100 text-info-700">
                          {statusLabels[request.status] || request.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <div className="text-sm font-medium text-japhub-gray-dark truncate" title={request.supplierName || 'Sem fornecedor'}>
                          {request.supplierName || 'Sem fornecedor'}
                        </div>
                        {request.item && (
                          <div className={clsx(DesignTokens.typography.bodySmall, 'truncate')} title={request.item}>
                            {request.item}
                          </div>
                        )}
                        {request.isBatchRequest && (
                          <div className="mt-1 inline-flex items-center gap-1 rounded bg-warning-100 px-2 py-0.5 text-sm font-medium text-warning-700">
                            Em lote ({request.items?.length || 0} itens)
                          </div>
                        )}
                      </td>
                      <td className={clsx('px-4 py-3 max-w-xs', DesignTokens.typography.bodySmall)}>
                        <span className="truncate block" title={request.expenseItem?.category || request.itemCategory || 'Sem categoria'}>
                          {request.expenseItem?.category || request.itemCategory || 'Sem categoria'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold tabular-nums text-japhub-gray-dark">
                        {formatCurrencyBRL(request.grossAmount)}
                      </td>
                      <td className={clsx('whitespace-nowrap px-4 py-3 tabular-nums', DesignTokens.typography.bodySmall)}>
                        {new Date(request.dueDate).toLocaleDateString('pt-BR')}
                      </td>
                      <td className={clsx('whitespace-nowrap px-4 py-3 tabular-nums', DesignTokens.typography.bodySmall)}>
                        {new Date(request.createdAt).toLocaleDateString('pt-BR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginação */}
            {data.pagination && data.pagination.pages > 1 && (
              <div className="flex items-center justify-between border-t border-japhub-gray-medium/12 bg-white px-4 py-3">
                <div className="text-sm text-japhub-gray-medium">
                  Página {data.pagination.page} de {data.pagination.pages} ({data.pagination.total} total)
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                    className="text-sm font-medium text-japhub-gray-dark rounded-lg border border-japhub-gray-medium/12 bg-white px-3 py-2 transition-colors hover:bg-japhub-gray-light disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage(page + 1)}
                    disabled={page >= data.pagination.pages}
                    className="text-sm font-medium text-japhub-gray-dark rounded-lg border border-japhub-gray-medium/12 bg-white px-3 py-2 transition-colors hover:bg-japhub-gray-light disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Próxima
                  </button>
                </div>
              </div>
            )}
          </>
        )}
        </div>
      </div>

      {/* Top 10 - Rankings */}
      <div>
        <h4 className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-4')}>
          Rankings de Gastos
        </h4>
        <div className="grid gap-3 md:grid-cols-3">
          {/* Top Itens */}
          <div className="rounded-xl border border-japhub-gray-medium/12 bg-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <Package className="h-4 w-4 text-success-600 flex-shrink-0" />
              <h5 className="text-sm font-semibold text-japhub-gray-dark">
                Top 10 Itens
              </h5>
            </div>
            <div className="space-y-2">
              {data?.topItems?.slice(0, 10).map((item: any, index: number) => (
                <div key={index} className="flex items-start gap-2 min-w-0">
                  <span className="flex-shrink-0 text-sm tabular-nums text-japhub-gray-medium w-5">
                    {index + 1}.
                  </span>
                  <span className={clsx(DesignTokens.typography.bodySmall, 'flex-1 min-w-0 truncate')} title={item.itemName}>
                    {item.itemName}
                  </span>
                  <span className="flex-shrink-0 text-sm font-semibold tabular-nums text-japhub-gray-dark whitespace-nowrap" title={formatCurrencyBRL(item.totalAmount)}>
                    {formatCurrencyCompact(item.totalAmount)}
                  </span>
                </div>
              ))}
              {(!data?.topItems || data.topItems.length === 0) && (
                <p className={clsx(DesignTokens.typography.bodySmall, 'italic')}>
                  Nenhum item encontrado
                </p>
              )}
            </div>
          </div>

          {/* Top Categorias */}
          <div className="rounded-xl border border-japhub-gray-medium/12 bg-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <Tag className="h-4 w-4 text-warning-600 flex-shrink-0" />
              <h5 className="text-sm font-semibold text-japhub-gray-dark">
                Top 10 Categorias
              </h5>
            </div>
            <div className="space-y-2">
              {data?.topCategories?.slice(0, 10).map((cat: any, index: number) => (
                <div key={index} className="flex items-start gap-2 min-w-0">
                  <span className="flex-shrink-0 text-sm tabular-nums text-japhub-gray-medium w-5">
                    {index + 1}.
                  </span>
                  <span className={clsx(DesignTokens.typography.bodySmall, 'flex-1 min-w-0 truncate')} title={cat.category}>
                    {cat.category}
                  </span>
                  <span className="flex-shrink-0 text-sm font-semibold tabular-nums text-japhub-gray-dark whitespace-nowrap" title={formatCurrencyBRL(cat.totalAmount)}>
                    {formatCurrencyCompact(cat.totalAmount)}
                  </span>
                </div>
              ))}
              {(!data?.topCategories || data.topCategories.length === 0) && (
                <p className={clsx(DesignTokens.typography.bodySmall, 'italic')}>
                  Nenhuma categoria encontrada
                </p>
              )}
            </div>
          </div>

          {/* Top Fornecedores */}
          <div className="rounded-xl border border-japhub-gray-medium/12 bg-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <Building className="h-4 w-4 text-info-600 flex-shrink-0" />
              <h5 className="text-sm font-semibold text-japhub-gray-dark">
                Top 10 Fornecedores
              </h5>
            </div>
            <div className="space-y-2">
              {data?.topSuppliers?.slice(0, 10).map((supplier: any, index: number) => (
                <div key={index} className="flex items-start gap-2 min-w-0">
                  <span className="flex-shrink-0 text-sm tabular-nums text-japhub-gray-medium w-5">
                    {index + 1}.
                  </span>
                  <span className={clsx(DesignTokens.typography.bodySmall, 'flex-1 min-w-0 truncate')} title={supplier.supplierName}>
                    {supplier.supplierName}
                  </span>
                  <span className="flex-shrink-0 text-sm font-semibold tabular-nums text-japhub-gray-dark whitespace-nowrap" title={formatCurrencyBRL(supplier.totalAmount)}>
                    {formatCurrencyCompact(supplier.totalAmount)}
                  </span>
                </div>
              ))}
              {(!data?.topSuppliers || data.topSuppliers.length === 0) && (
                <p className={clsx(DesignTokens.typography.bodySmall, 'italic')}>
                  Nenhum fornecedor encontrado
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
