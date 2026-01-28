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
import { costCentersApi } from '../../../services/japFinanceApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import { MetricCard } from '../../../components/ui/MetricCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import toast from 'react-hot-toast';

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
  }, [costCenterId, year, itemId, category, supplierName, dueStart, dueEnd, page]);

  const clearFilters = () => {
    setItemId('');
    setCategory('');
    setSupplierName('');
    setDueStart('');
    setDueEnd('');
    setPage(1);
  };

  const hasActiveFilters = itemId || category || supplierName || dueStart || dueEnd;

  // Calcular totais do resumo
  const totalRequests = data?.summaryByStatus?.reduce((sum: number, s: any) => sum + s.count, 0) || 0;
  const totalAmount = data?.summaryByStatus?.reduce((sum: number, s: any) => sum + s.totalAmount, 0) || 0;

  // Obter categorias únicas para o dropdown
  const uniqueCategories = data?.topCategories?.map((c: any) => c.category) || [];

  if (isLoading && !data) {
    return (
      <div className="glass-card p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-neutral-200 rounded w-1/4"></div>
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-neutral-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-sans text-xl font-semibold text-japhub-black">Gastos (Pipeline)</h3>
          <p className="mt-1 text-sm text-japhub-gray-medium">
            Análise detalhada de solicitações de pagamento do centro de custo
          </p>
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-japhub-black transition-colors hover:bg-japhub-gray-light"
        >
          <Filter className="h-4 w-4" />
          Filtros
          {hasActiveFilters && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-info-500 text-xs font-semibold text-white">
              {[itemId, category, supplierName, dueStart].filter(Boolean).length}
            </span>
          )}
        </button>
      </div>

      {/* Filtros */}
      {showFilters && (
        <div className="glass-card p-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Item */}
            <div>
              <label className="mb-2 block text-sm font-medium text-japhub-gray-medium">Item</label>
              <select
                value={itemId}
                onChange={(e) => {
                  setItemId(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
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
              <label className="mb-2 block text-sm font-medium text-japhub-gray-medium">Categoria</label>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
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
              <label className="mb-2 block text-sm font-medium text-japhub-gray-medium">Fornecedor</label>
              <input
                type="text"
                value={supplierName}
                onChange={(e) => {
                  setSupplierName(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar fornecedor..."
                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
              />
            </div>

            {/* Período */}
            <div>
              <label className="mb-2 block text-sm font-medium text-japhub-gray-medium">Período (Vencimento)</label>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={dueStart}
                  onChange={(e) => {
                    setDueStart(e.target.value);
                    setPage(1);
                  }}
                  className="flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                />
                <input
                  type="date"
                  value={dueEnd}
                  onChange={(e) => {
                    setDueEnd(e.target.value);
                    setPage(1);
                  }}
                  className="flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                />
              </div>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="mt-4 flex justify-end">
              <button
                onClick={clearFilters}
                className="flex items-center gap-2 text-sm font-medium text-japhub-gray-medium transition-colors hover:text-japhub-black"
              >
                <X className="h-4 w-4" />
                Limpar filtros
              </button>
            </div>
          )}
        </div>
      )}

      {/* Cards de resumo */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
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

      {/* Tabela de solicitações */}
      <div className="glass-card overflow-hidden">
        <div className="p-6">
          <h4 className="font-semibold text-japhub-black">Solicitações</h4>
        </div>

        {!data?.data || data.data.length === 0 ? (
          <div className="p-6">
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
                <thead className="border-y border-neutral-200 bg-japhub-gray-light/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                      Fornecedor/Item
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                      Categoria
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                      Valor
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                      Vencimento
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                      Criado em
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 bg-white">
                  {data.data.map((request: any) => (
                    <tr key={request.id} className="transition-colors hover:bg-japhub-gray-light/30">
                      <td className="whitespace-nowrap px-6 py-4 text-sm">
                        <span className="inline-flex rounded-full px-2 py-1 text-xs font-semibold bg-info-100 text-info-700">
                          {statusLabels[request.status] || request.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div className="font-medium text-japhub-black">
                          {request.supplierName || 'Sem fornecedor'}
                        </div>
                        {request.item && (
                          <div className="text-xs text-japhub-gray-medium">{request.item}</div>
                        )}
                        {request.isBatchRequest && (
                          <div className="mt-1 inline-flex items-center gap-1 rounded bg-warning-100 px-2 py-0.5 text-xs font-medium text-warning-700">
                            Em lote ({request.items?.length || 0} itens)
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-japhub-gray-medium">
                        {request.expenseItem?.category || request.itemCategory || 'Sem categoria'}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-semibold text-japhub-black">
                        {formatCurrencyBRL(request.grossAmount)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-japhub-gray-medium">
                        {new Date(request.dueDate).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-japhub-gray-medium">
                        {new Date(request.createdAt).toLocaleDateString('pt-BR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginação */}
            {data.pagination && data.pagination.pages > 1 && (
              <div className="flex items-center justify-between border-t border-neutral-200 bg-white px-6 py-4">
                <div className="text-sm text-japhub-gray-medium">
                  Página {data.pagination.page} de {data.pagination.pages} ({data.pagination.total} total)
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                    className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-japhub-black transition-colors hover:bg-japhub-gray-light disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Anterior
                  </button>
                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={page >= data.pagination.pages}
                    className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-japhub-black transition-colors hover:bg-japhub-gray-light disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Próxima
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Top 10 Itens, Categorias e Fornecedores */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Top Itens */}
        <div className="glass-card p-6">
          <h4 className="mb-4 flex items-center gap-2 font-semibold text-japhub-black">
            <Package className="h-5 w-5 text-success-600" />
            Top 10 Itens
          </h4>
          <div className="space-y-3">
            {data?.topItems?.slice(0, 10).map((item: any, index: number) => (
              <div key={index} className="flex items-center justify-between text-sm">
                <span className="flex-1 truncate text-japhub-gray-medium">{item.itemName}</span>
                <span className="ml-2 font-semibold text-japhub-black">{formatCurrencyBRL(item.totalAmount)}</span>
              </div>
            ))}
            {(!data?.topItems || data.topItems.length === 0) && (
              <p className="text-sm text-japhub-gray-medium">Nenhum item encontrado</p>
            )}
          </div>
        </div>

        {/* Top Categorias */}
        <div className="glass-card p-6">
          <h4 className="mb-4 flex items-center gap-2 font-semibold text-japhub-black">
            <Tag className="h-5 w-5 text-warning-600" />
            Top 10 Categorias
          </h4>
          <div className="space-y-3">
            {data?.topCategories?.slice(0, 10).map((cat: any, index: number) => (
              <div key={index} className="flex items-center justify-between text-sm">
                <span className="flex-1 truncate text-japhub-gray-medium">{cat.category}</span>
                <span className="ml-2 font-semibold text-japhub-black">{formatCurrencyBRL(cat.totalAmount)}</span>
              </div>
            ))}
            {(!data?.topCategories || data.topCategories.length === 0) && (
              <p className="text-sm text-japhub-gray-medium">Nenhuma categoria encontrada</p>
            )}
          </div>
        </div>

        {/* Top Fornecedores */}
        <div className="glass-card p-6">
          <h4 className="mb-4 flex items-center gap-2 font-semibold text-japhub-black">
            <Building className="h-5 w-5 text-info-600" />
            Top 10 Fornecedores
          </h4>
          <div className="space-y-3">
            {data?.topSuppliers?.slice(0, 10).map((supplier: any, index: number) => (
              <div key={index} className="flex items-center justify-between text-sm">
                <span className="flex-1 truncate text-japhub-gray-medium">{supplier.supplierName}</span>
                <span className="ml-2 font-semibold text-japhub-black">{formatCurrencyBRL(supplier.totalAmount)}</span>
              </div>
            ))}
            {(!data?.topSuppliers || data.topSuppliers.length === 0) && (
              <p className="text-sm text-japhub-gray-medium">Nenhum fornecedor encontrado</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
