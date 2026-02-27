import { useEffect, useState, useMemo } from 'react';
import {
  BarChart3,
  Search,
  ChevronDown,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';
import { costCentersApi } from '../../../services/japFinanceApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';

interface BudgetVsActualTableProps {
  costCenterId: string;
  year: number;
}

interface MonthData {
  month: number;
  budgeted: number;
  actual: number;
  available: number;
}

interface BudgetItem {
  itemId: string | null;
  itemName: string;
  itemCode: string;
  months: MonthData[];
  totalBudgeted: number;
  totalActual: number;
  totalAvailable: number;
}

interface BudgetVsActualData {
  items: BudgetItem[];
  monthlyTotals: MonthData[];
  grandTotal: { budgeted: number; actual: number; available: number };
}

const MONTH_LABELS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function getAvailabilityColor(budgeted: number, available: number): string {
  if (budgeted === 0 && available === 0) return 'text-japhub-gray-medium';
  if (available > 0) return 'text-success-600';
  if (budgeted === 0) return 'text-danger-600';
  const pct = (available / budgeted) * 100;
  if (pct >= -20) return 'text-warning-600';
  return 'text-danger-600';
}

function getAvailabilityBg(budgeted: number, available: number): string {
  if (budgeted === 0 && available === 0) return '';
  if (available > 0) return 'bg-success-50';
  if (budgeted === 0) return 'bg-danger-50';
  const pct = (available / budgeted) * 100;
  if (pct >= -20) return 'bg-warning-50';
  return 'bg-danger-50';
}

function getProgressColor(budgeted: number, actual: number): string {
  if (budgeted <= 0) return actual > 0 ? 'bg-danger-500' : 'bg-neutral-300';
  const pct = (actual / budgeted) * 100;
  if (pct <= 80) return 'bg-success-500';
  if (pct <= 100) return 'bg-warning-500';
  return 'bg-danger-500';
}

function formatCompact(value: number): string {
  if (value === 0) return '—';
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

export const BudgetVsActualTable = ({ costCenterId, year }: BudgetVsActualTableProps) => {
  const [data, setData] = useState<BudgetVsActualData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'costCenter' | 'item'>('costCenter');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const result = await costCentersApi.getBudgetVsActual(costCenterId, year);
        setData(result);
      } catch (error: any) {
        console.error('Erro ao carregar orçado x realizado:', error);
        const msg = error?.response?.data?.message || error?.message || 'Erro ao carregar dados';
        toast.error(msg);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [costCenterId, year]);

  const filteredItems = useMemo(() => {
    if (!data?.items) return [];
    if (!searchTerm.trim()) return data.items;
    const term = searchTerm.toLowerCase();
    return data.items.filter(
      (i) => i.itemName.toLowerCase().includes(term) || i.itemCode.toLowerCase().includes(term),
    );
  }, [data?.items, searchTerm]);

  const toggleExpand = (itemName: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(itemName)) next.delete(itemName);
      else next.add(itemName);
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="glass-card p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-neutral-200 rounded w-1/3"></div>
          <div className="h-6 bg-neutral-200 rounded w-1/4"></div>
          <div className="grid gap-3 grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-neutral-200 rounded"></div>
            ))}
          </div>
          <div className="h-64 bg-neutral-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { grandTotal, monthlyTotals } = data;

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h3 className="font-sans text-xl font-semibold text-japhub-black flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-info-500" />
            Orçado x Realizado
          </h3>
          <p className="mt-1 text-sm text-japhub-gray-medium">
            Acompanhe o orçamento mensal versus os gastos reais
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <div className="glass-card p-4">
          <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide">Orçado</p>
          <p className="mt-1 text-xl font-bold text-japhub-black">{formatCurrencyBRL(grandTotal.budgeted)}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide">Realizado</p>
          <p className="mt-1 text-xl font-bold text-japhub-black">{formatCurrencyBRL(grandTotal.actual)}</p>
          {grandTotal.budgeted > 0 && (
            <p className="mt-0.5 text-xs text-japhub-gray-medium">
              {((grandTotal.actual / grandTotal.budgeted) * 100).toFixed(1)}% do orçamento
            </p>
          )}
        </div>
        <div className="glass-card p-4">
          <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide">Disponível</p>
          <p className={`mt-1 text-xl font-bold ${grandTotal.available >= 0 ? 'text-success-600' : 'text-danger-600'}`}>
            {formatCurrencyBRL(grandTotal.available)}
          </p>
          <div className="mt-1.5 flex items-center gap-1 text-xs">
            {grandTotal.available >= 0 ? (
              <TrendingUp className="h-3 w-3 text-success-500" />
            ) : (
              <TrendingDown className="h-3 w-3 text-danger-500" />
            )}
            <span className={grandTotal.available >= 0 ? 'text-success-600' : 'text-danger-600'}>
              {grandTotal.available >= 0 ? 'Dentro do orçamento' : 'Acima do orçamento'}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="glass-card overflow-hidden">
        <div className="flex border-b border-neutral-200">
          <button
            onClick={() => setActiveTab('costCenter')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'costCenter'
                ? 'text-info-600 border-b-2 border-info-500 bg-info-50/50'
                : 'text-japhub-gray-medium hover:text-japhub-black hover:bg-japhub-gray-light/50'
            }`}
          >
            Por Centro de Custo
          </button>
          <button
            onClick={() => setActiveTab('item')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'item'
                ? 'text-info-600 border-b-2 border-info-500 bg-info-50/50'
                : 'text-japhub-gray-medium hover:text-japhub-black hover:bg-japhub-gray-light/50'
            }`}
          >
            Por Item
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-4 sm:p-6">
          {activeTab === 'costCenter' ? (
            <CostCenterView monthlyTotals={monthlyTotals} grandTotal={grandTotal} />
          ) : (
            <ItemView
              items={filteredItems}
              monthlyTotals={monthlyTotals}
              grandTotal={grandTotal}
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              expandedItems={expandedItems}
              onToggleExpand={toggleExpand}
            />
          )}
        </div>
      </div>
    </section>
  );
};

function CostCenterView({
  monthlyTotals,
  grandTotal,
}: {
  monthlyTotals: MonthData[];
  grandTotal: { budgeted: number; actual: number; available: number };
}) {
  return (
    <div className="overflow-x-auto -mx-4 sm:-mx-6">
      <table className="w-full min-w-[600px] text-sm">
        <thead>
          <tr className="border-b border-neutral-200">
            <th className="px-4 py-3 text-left font-semibold text-japhub-gray-medium">Mês</th>
            <th className="px-4 py-3 text-right font-semibold text-japhub-gray-medium">Orçado</th>
            <th className="px-4 py-3 text-right font-semibold text-japhub-gray-medium">Realizado</th>
            <th className="px-4 py-3 text-right font-semibold text-japhub-gray-medium">Disponível</th>
            <th className="px-4 py-3 text-right font-semibold text-japhub-gray-medium w-32">% Utilizado</th>
          </tr>
        </thead>
        <tbody>
          {monthlyTotals.map((mt) => {
            const pct = mt.budgeted > 0 ? (mt.actual / mt.budgeted) * 100 : mt.actual > 0 ? 999 : 0;
            const barWidth = Math.min(pct, 100);
            return (
              <tr key={mt.month} className="border-b border-neutral-100 hover:bg-japhub-gray-light/30 transition-colors">
                <td className="px-4 py-3 font-medium text-japhub-black">{MONTH_LABELS[mt.month]}</td>
                <td className="px-4 py-3 text-right text-japhub-black tabular-nums">{formatCurrencyBRL(mt.budgeted)}</td>
                <td className="px-4 py-3 text-right text-japhub-black tabular-nums">{formatCurrencyBRL(mt.actual)}</td>
                <td className={`px-4 py-3 text-right font-medium tabular-nums ${getAvailabilityColor(mt.budgeted, mt.available)}`}>
                  {formatCurrencyBRL(mt.available)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 justify-end">
                    <div className="w-20 h-2 rounded-full bg-neutral-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${getProgressColor(mt.budgeted, mt.actual)}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <span className="text-xs tabular-nums text-japhub-gray-medium w-12 text-right">
                      {mt.budgeted > 0 ? `${pct.toFixed(0)}%` : '—'}
                    </span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-neutral-300 bg-japhub-gray-light/40">
            <td className="px-4 py-3 font-bold text-japhub-black">Total</td>
            <td className="px-4 py-3 text-right font-bold text-japhub-black tabular-nums">
              {formatCurrencyBRL(grandTotal.budgeted)}
            </td>
            <td className="px-4 py-3 text-right font-bold text-japhub-black tabular-nums">
              {formatCurrencyBRL(grandTotal.actual)}
            </td>
            <td className={`px-4 py-3 text-right font-bold tabular-nums ${getAvailabilityColor(grandTotal.budgeted, grandTotal.available)}`}>
              {formatCurrencyBRL(grandTotal.available)}
            </td>
            <td className="px-4 py-3">
              <div className="flex items-center gap-2 justify-end">
                <div className="w-20 h-2 rounded-full bg-neutral-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${getProgressColor(grandTotal.budgeted, grandTotal.actual)}`}
                    style={{
                      width: `${Math.min(grandTotal.budgeted > 0 ? (grandTotal.actual / grandTotal.budgeted) * 100 : 0, 100)}%`,
                    }}
                  />
                </div>
                <span className="text-xs tabular-nums text-japhub-gray-medium w-12 text-right">
                  {grandTotal.budgeted > 0
                    ? `${((grandTotal.actual / grandTotal.budgeted) * 100).toFixed(0)}%`
                    : '—'}
                </span>
              </div>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function ItemView({
  items,
  monthlyTotals,
  grandTotal,
  searchTerm,
  onSearchChange,
  expandedItems,
  onToggleExpand,
}: {
  items: BudgetItem[];
  monthlyTotals: MonthData[];
  grandTotal: { budgeted: number; actual: number; available: number };
  searchTerm: string;
  onSearchChange: (v: string) => void;
  expandedItems: Set<string>;
  onToggleExpand: (name: string) => void;
}) {
  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-japhub-gray-medium" />
        <input
          type="text"
          placeholder="Buscar item..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full rounded-lg border border-neutral-200 bg-white py-2 pl-9 pr-3 text-sm text-japhub-black placeholder:text-neutral-400 focus:border-info-400 focus:outline-none focus:ring-1 focus:ring-info-400"
        />
      </div>

      {items.length === 0 ? (
        <div className="py-12 text-center text-sm text-japhub-gray-medium">
          {searchTerm ? 'Nenhum item encontrado com esse filtro.' : 'Nenhum item orçado para este período.'}
        </div>
      ) : (
        <div className="overflow-x-auto -mx-4 sm:-mx-6">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-neutral-200">
                <th className="px-3 py-3 text-left font-semibold text-japhub-gray-medium sticky left-0 bg-white z-10 min-w-[200px]">
                  Item
                </th>
                {MONTH_LABELS.map((label, i) => (
                  <th key={i} className="px-2 py-3 text-center font-semibold text-japhub-gray-medium min-w-[80px]">
                    {label}
                  </th>
                ))}
                <th className="px-3 py-3 text-center font-semibold text-japhub-gray-medium min-w-[100px] bg-japhub-gray-light/40">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const isExpanded = expandedItems.has(item.itemName);
                return (
                  <ItemRow
                    key={item.itemName}
                    item={item}
                    isExpanded={isExpanded}
                    onToggle={() => onToggleExpand(item.itemName)}
                  />
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-neutral-300 bg-japhub-gray-light/40">
                <td className="px-3 py-3 font-bold text-japhub-black sticky left-0 bg-japhub-gray-light/40 z-10">
                  Total
                </td>
                {monthlyTotals.map((mt) => (
                  <td key={mt.month} className="px-2 py-2 text-center">
                    <div className="space-y-0.5">
                      <div className="text-xs text-japhub-gray-medium">{formatCompact(mt.budgeted)}</div>
                      <div className="text-xs font-semibold text-japhub-black">{formatCompact(mt.actual)}</div>
                      <div className={`text-xs font-semibold ${getAvailabilityColor(mt.budgeted, mt.available)}`}>
                        {formatCompact(mt.available)}
                      </div>
                    </div>
                  </td>
                ))}
                <td className="px-3 py-2 text-center bg-japhub-gray-light/60">
                  <div className="space-y-0.5">
                    <div className="text-xs text-japhub-gray-medium">{formatCurrencyBRL(grandTotal.budgeted)}</div>
                    <div className="text-xs font-bold text-japhub-black">{formatCurrencyBRL(grandTotal.actual)}</div>
                    <div className={`text-xs font-bold ${getAvailabilityColor(grandTotal.budgeted, grandTotal.available)}`}>
                      {formatCurrencyBRL(grandTotal.available)}
                    </div>
                  </div>
                </td>
              </tr>
            </tfoot>
          </table>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 px-4 pt-4 text-xs text-japhub-gray-medium">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-neutral-300"></span>
              Orçado
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-japhub-black"></span>
              Realizado
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-success-500"></span>
              Disponível (dentro)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-warning-500"></span>
              Alerta (até 20% acima)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-danger-500"></span>
              Estourado (&gt;20% acima)
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

function ItemRow({
  item,
  isExpanded,
  onToggle,
}: {
  item: BudgetItem;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const pct = item.totalBudgeted > 0 ? (item.totalActual / item.totalBudgeted) * 100 : 0;

  return (
    <>
      {/* Main row */}
      <tr
        className="border-b border-neutral-100 hover:bg-japhub-gray-light/30 transition-colors cursor-pointer"
        onClick={onToggle}
      >
        <td className="px-3 py-3 sticky left-0 bg-white z-10">
          <div className="flex items-center gap-2">
            {isExpanded ? (
              <ChevronDown className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" />
            ) : (
              <ChevronRight className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" />
            )}
            <div className="min-w-0">
              <div className="font-medium text-japhub-black truncate" title={item.itemName}>
                {item.itemName}
              </div>
              {item.itemCode && (
                <div className="text-xs text-japhub-gray-medium">{item.itemCode}</div>
              )}
            </div>
          </div>
        </td>
        {item.months.map((m) => (
          <td key={m.month} className={`px-2 py-2 text-center ${getAvailabilityBg(m.budgeted, m.available)}`}>
            {m.budgeted === 0 && m.actual === 0 ? (
              <Minus className="h-3 w-3 text-neutral-300 mx-auto" />
            ) : (
              <div className="space-y-0.5">
                <div className="text-xs text-japhub-gray-medium">{formatCompact(m.budgeted)}</div>
                <div className="text-xs font-semibold text-japhub-black">{formatCompact(m.actual)}</div>
              </div>
            )}
          </td>
        ))}
        <td className="px-3 py-2 text-center bg-japhub-gray-light/40">
          <div className="space-y-0.5">
            <div className="text-xs text-japhub-gray-medium">{formatCompact(item.totalBudgeted)}</div>
            <div className="text-xs font-bold text-japhub-black">{formatCompact(item.totalActual)}</div>
            <div className={`text-xs font-bold ${getAvailabilityColor(item.totalBudgeted, item.totalAvailable)}`}>
              {formatCompact(item.totalAvailable)}
            </div>
          </div>
        </td>
      </tr>

      {/* Expanded detail row */}
      {isExpanded && (
        <tr className="border-b border-neutral-100 bg-neutral-50/50">
          <td className="px-3 py-3 sticky left-0 bg-neutral-50/50 z-10">
            <div className="pl-6 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-japhub-gray-medium">Utilização</span>
                <span className="text-xs font-semibold text-japhub-black">
                  {item.totalBudgeted > 0 ? `${pct.toFixed(1)}%` : '—'}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-neutral-200 overflow-hidden">
                <div
                  className={`h-full rounded-full ${getProgressColor(item.totalBudgeted, item.totalActual)}`}
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-japhub-gray-medium">
                <span>Orçado: {formatCurrencyBRL(item.totalBudgeted)}</span>
              </div>
              <div className="flex justify-between text-[10px] text-japhub-gray-medium">
                <span>Real: {formatCurrencyBRL(item.totalActual)}</span>
              </div>
              <div className={`flex justify-between text-[10px] font-semibold ${getAvailabilityColor(item.totalBudgeted, item.totalAvailable)}`}>
                <span>Disp: {formatCurrencyBRL(item.totalAvailable)}</span>
              </div>
            </div>
          </td>
          {item.months.map((m) => (
            <td key={m.month} className={`px-2 py-2 text-center ${getAvailabilityBg(m.budgeted, m.available)}`}>
              {m.budgeted === 0 && m.actual === 0 ? (
                <span className="text-[10px] text-neutral-300">—</span>
              ) : (
                <div className="space-y-0.5">
                  <div className="text-[10px] text-japhub-gray-medium">O: {formatCompact(m.budgeted)}</div>
                  <div className="text-[10px] font-semibold text-japhub-black">R: {formatCompact(m.actual)}</div>
                  <div className={`text-[10px] font-semibold ${getAvailabilityColor(m.budgeted, m.available)}`}>
                    D: {formatCompact(m.available)}
                  </div>
                </div>
              )}
            </td>
          ))}
          <td className="px-3 py-2 text-center bg-japhub-gray-light/60">
            <div className="space-y-0.5">
              <div className="text-[10px] text-japhub-gray-medium">O: {formatCurrencyBRL(item.totalBudgeted)}</div>
              <div className="text-[10px] font-bold text-japhub-black">R: {formatCurrencyBRL(item.totalActual)}</div>
              <div className={`text-[10px] font-bold ${getAvailabilityColor(item.totalBudgeted, item.totalAvailable)}`}>
                D: {formatCurrencyBRL(item.totalAvailable)}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
