import { useEffect, useState, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  BarChart3,
  Search,
  ChevronDown,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Minus,
  X,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { costCentersApi } from '../../../services/japFinanceApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { DesignTokens } from '@japhub/shared';
import clsx from 'clsx';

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

interface DrillDownSelection {
  month: number;
  itemName?: string;
}

const MONTH_LABELS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MONTH_FULL = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const STATUS_LABELS: Record<string, string> = {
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
  if (budgeted <= 0) return actual > 0 ? 'bg-danger-500' : 'bg-zinc-300';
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
  const [drillDown, setDrillDown] = useState<DrillDownSelection | null>(null);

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

  const openDrillDown = useCallback((month: number, itemName?: string) => {
    setDrillDown({ month, itemName });
  }, []);

  if (isLoading) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-white shadow-sm p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-zinc-200 rounded w-1/3"></div>
          <div className="h-6 bg-zinc-200 rounded w-1/4"></div>
          <div className="grid gap-3 grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-zinc-200 rounded"></div>
            ))}
          </div>
          <div className="h-64 bg-zinc-200 rounded"></div>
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
          <h3 className={clsx(DesignTokens.typography.sectionTitle, '!text-japhub-text', 'font-sans flex items-center gap-2')}>
            <BarChart3 className="h-5 w-5 text-japhub-text" />
            Orçado x Realizado
          </h3>
          <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium', 'mt-1')}>
            Acompanhe o orçamento mensal versus os gastos reais
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white shadow-sm p-4">
          <p className={clsx(DesignTokens.typography.label, '!text-xs !text-japhub-gray-medium uppercase tracking-wide')}>
            Orçado
          </p>
          <p className={clsx(DesignTokens.typography.valueSmall, '!font-bold !text-japhub-text', 'mt-1')}>
            {formatCurrencyBRL(grandTotal.budgeted)}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white shadow-sm p-4">
          <p className={clsx(DesignTokens.typography.label, '!text-xs !text-japhub-gray-medium uppercase tracking-wide')}>
            Realizado
          </p>
          <p className={clsx(DesignTokens.typography.valueSmall, '!font-bold !text-japhub-text', 'mt-1')}>
            {formatCurrencyBRL(grandTotal.actual)}
          </p>
          {grandTotal.budgeted > 0 && (
            <p className={clsx(DesignTokens.typography.bodySmall, '!text-xs !text-japhub-gray-medium', 'mt-0.5')}>
              {((grandTotal.actual / grandTotal.budgeted) * 100).toFixed(1)}% do orçamento
            </p>
          )}
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white shadow-sm p-4">
          <p className={clsx(DesignTokens.typography.label, '!text-xs !text-japhub-gray-medium uppercase tracking-wide')}>
            Disponível
          </p>
          <p
            className={clsx(
              DesignTokens.typography.valueSmall,
              '!font-bold mt-1',
              grandTotal.available >= 0 ? '!text-success-600' : '!text-danger-600',
            )}
          >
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
      <div className="rounded-xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
        <div className="flex border-b border-zinc-200">
          <button
            onClick={() => setActiveTab('costCenter')}
            className={clsx(
              DesignTokens.typography.label,
              'flex-1 px-4 py-3 transition-colors',
              activeTab === 'costCenter'
                ? '!text-info-600 border-b-2 border-info-500 bg-info-50/50'
                : '!text-japhub-gray-medium hover:!text-japhub-text hover:bg-japhub-gray-light/50',
            )}
          >
            Por Centro de Custo
          </button>
          <button
            onClick={() => setActiveTab('item')}
            className={clsx(
              DesignTokens.typography.label,
              'flex-1 px-4 py-3 transition-colors',
              activeTab === 'item'
                ? '!text-info-600 border-b-2 border-info-500 bg-info-50/50'
                : '!text-japhub-gray-medium hover:!text-japhub-text hover:bg-japhub-gray-light/50',
            )}
          >
            Por Item
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-4 sm:p-6">
          {activeTab === 'costCenter' ? (
            <CostCenterView monthlyTotals={monthlyTotals} grandTotal={grandTotal} onClickMonth={openDrillDown} />
          ) : (
            <ItemView
              items={filteredItems}
              monthlyTotals={monthlyTotals}
              grandTotal={grandTotal}
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              expandedItems={expandedItems}
              onToggleExpand={toggleExpand}
              onClickMonth={openDrillDown}
            />
          )}
        </div>
      </div>

      {/* Drill-down Modal */}
      {drillDown && (
        <DrillDownModal
          costCenterId={costCenterId}
          year={year}
          month={drillDown.month}
          itemName={drillDown.itemName}
          onClose={() => setDrillDown(null)}
        />
      )}
    </section>
  );
};

function CostCenterView({
  monthlyTotals,
  grandTotal,
  onClickMonth,
}: {
  monthlyTotals: MonthData[];
  grandTotal: { budgeted: number; actual: number; available: number };
  onClickMonth: (month: number, itemName?: string) => void;
}) {
  return (
    <div className="overflow-x-auto -mx-4 sm:-mx-6">
      <table className="w-full min-w-[600px] text-sm">
        <thead>
          <tr className="border-b border-zinc-200">
            <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-gray-medium', 'px-4 py-3 text-left')}>
              Mês
            </th>
            <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-gray-medium', 'px-4 py-3 text-right')}>
              Orçado
            </th>
            <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-gray-medium', 'px-4 py-3 text-right')}>
              Realizado
            </th>
            <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-gray-medium', 'px-4 py-3 text-right')}>
              Disponível
            </th>
            <th
              className={clsx(
                DesignTokens.typography.label,
                '!font-semibold !text-japhub-gray-medium',
                'px-4 py-3 text-right w-32',
              )}
            >
              % Utilizado
            </th>
          </tr>
        </thead>
        <tbody>
          {monthlyTotals.map((mt) => {
            const pct = mt.budgeted > 0 ? (mt.actual / mt.budgeted) * 100 : mt.actual > 0 ? 999 : 0;
            const barWidth = Math.min(pct, 100);
            return (
              <tr key={mt.month} className="border-b border-neutral-100 hover:bg-japhub-gray-light/30 transition-colors">
                <td className={clsx(DesignTokens.typography.label, '!text-japhub-text', 'px-4 py-3')}>
                  {MONTH_LABELS[mt.month]}
                </td>
                <td className="px-4 py-3 text-right text-japhub-text tabular-nums">{formatCurrencyBRL(mt.budgeted)}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {mt.actual > 0 ? (
                    <button
                      onClick={() => onClickMonth(mt.month)}
                      className="text-info-600 hover:text-info-800 underline decoration-dotted underline-offset-2 font-medium transition-colors"
                      title="Clique para ver as solicitações"
                    >
                      {formatCurrencyBRL(mt.actual)}
                    </button>
                  ) : (
                    <span className="text-japhub-text">{formatCurrencyBRL(mt.actual)}</span>
                  )}
                </td>
                <td className={`px-4 py-3 text-right font-medium tabular-nums ${getAvailabilityColor(mt.budgeted, mt.available)}`}>
                  {formatCurrencyBRL(mt.available)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 justify-end">
                    <div className="w-20 h-2 rounded-full bg-zinc-200 overflow-hidden">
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
            <td className={clsx(DesignTokens.typography.sectionTitle, '!font-bold !text-japhub-text', 'px-4 py-3')}>
              Total
            </td>
            <td className="px-4 py-3 text-right font-bold text-japhub-text tabular-nums">
              {formatCurrencyBRL(grandTotal.budgeted)}
            </td>
            <td className="px-4 py-3 text-right font-bold text-japhub-text tabular-nums">
              {formatCurrencyBRL(grandTotal.actual)}
            </td>
            <td className={`px-4 py-3 text-right font-bold tabular-nums ${getAvailabilityColor(grandTotal.budgeted, grandTotal.available)}`}>
              {formatCurrencyBRL(grandTotal.available)}
            </td>
            <td className="px-4 py-3">
              <div className="flex items-center gap-2 justify-end">
                <div className="w-20 h-2 rounded-full bg-zinc-200 overflow-hidden">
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
  onClickMonth,
}: {
  items: BudgetItem[];
  monthlyTotals: MonthData[];
  grandTotal: { budgeted: number; actual: number; available: number };
  searchTerm: string;
  onSearchChange: (v: string) => void;
  expandedItems: Set<string>;
  onToggleExpand: (name: string) => void;
  onClickMonth: (month: number, itemName?: string) => void;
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
          className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm text-japhub-text placeholder:text-neutral-400 focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
        />
      </div>

      {items.length === 0 ? (
        <div className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium', 'py-12 text-center')}>
          {searchTerm ? 'Nenhum item encontrado com esse filtro.' : 'Nenhum item orçado para este período.'}
        </div>
      ) : (
        <div className="overflow-x-auto -mx-4 sm:-mx-6">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-zinc-200">
                <th
                  className={clsx(
                    DesignTokens.typography.label,
                    '!font-semibold !text-japhub-gray-medium',
                    'px-3 py-3 text-left sticky left-0 bg-white z-10 min-w-[200px]',
                  )}
                >
                  Item
                </th>
                {MONTH_LABELS.map((label, i) => (
                  <th
                    key={i}
                    className={clsx(
                      DesignTokens.typography.label,
                      '!font-semibold !text-japhub-gray-medium',
                      'px-2 py-3 text-center min-w-[80px]',
                    )}
                  >
                    {label}
                  </th>
                ))}
                <th
                  className={clsx(
                    DesignTokens.typography.label,
                    '!font-semibold !text-japhub-gray-medium',
                    'px-3 py-3 text-center min-w-[100px] bg-japhub-gray-light/40',
                  )}
                >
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
                    onClickMonth={onClickMonth}
                  />
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-neutral-300 bg-japhub-gray-light/40">
                <td
                  className={clsx(
                    DesignTokens.typography.sectionTitle,
                    '!font-bold !text-japhub-text',
                    'px-3 py-3 sticky left-0 bg-japhub-gray-light/40 z-10',
                  )}
                >
                  Total
                </td>
                {monthlyTotals.map((mt) => (
                  <td key={mt.month} className="px-2 py-2 text-center">
                    <div className="space-y-0.5">
                      <div className="text-xs text-japhub-gray-medium">{formatCompact(mt.budgeted)}</div>
                      <div className="text-xs font-semibold text-japhub-text">{formatCompact(mt.actual)}</div>
                      <div className={`text-xs font-semibold ${getAvailabilityColor(mt.budgeted, mt.available)}`}>
                        {formatCompact(mt.available)}
                      </div>
                    </div>
                  </td>
                ))}
                <td className="px-3 py-2 text-center bg-japhub-gray-light/60">
                  <div className="space-y-0.5">
                    <div className="text-xs text-japhub-gray-medium">{formatCurrencyBRL(grandTotal.budgeted)}</div>
                    <div className="text-xs font-bold text-japhub-text">{formatCurrencyBRL(grandTotal.actual)}</div>
                    <div className={`text-xs font-bold ${getAvailabilityColor(grandTotal.budgeted, grandTotal.available)}`}>
                      {formatCurrencyBRL(grandTotal.available)}
                    </div>
                  </div>
                </td>
              </tr>
            </tfoot>
          </table>

          {/* Legend */}
          <div className={clsx(DesignTokens.typography.bodySmall, '!text-xs !text-japhub-gray-medium', 'flex flex-wrap items-center gap-4 px-4 pt-4')}>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-zinc-300"></span>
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
  onClickMonth,
}: {
  item: BudgetItem;
  isExpanded: boolean;
  onToggle: () => void;
  onClickMonth: (month: number, itemName?: string) => void;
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
              <div className={clsx(DesignTokens.typography.label, '!text-japhub-text truncate')} title={item.itemName}>
                {item.itemName}
              </div>
              {item.itemCode && (
                <div className={clsx(DesignTokens.typography.bodySmall, '!text-xs !text-japhub-gray-medium')}>
                  {item.itemCode}
                </div>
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
                {m.actual > 0 ? (
                  <button
                    onClick={(e) => { e.stopPropagation(); onClickMonth(m.month, item.itemName); }}
                    className="text-xs font-semibold text-info-600 hover:text-info-800 underline decoration-dotted underline-offset-2 transition-colors"
                    title="Ver solicitações"
                  >
                    {formatCompact(m.actual)}
                  </button>
                ) : (
                  <div className="text-xs font-semibold text-japhub-text">{formatCompact(m.actual)}</div>
                )}
              </div>
            )}
          </td>
        ))}
        <td className="px-3 py-2 text-center bg-japhub-gray-light/40">
          <div className="space-y-0.5">
            <div className="text-xs text-japhub-gray-medium">{formatCompact(item.totalBudgeted)}</div>
            <div className="text-xs font-bold text-japhub-text">{formatCompact(item.totalActual)}</div>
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
                <span className={clsx(DesignTokens.typography.bodySmall, '!text-xs !text-japhub-gray-medium')}>
                  Utilização
                </span>
                <span className={clsx(DesignTokens.typography.label, '!text-xs !font-semibold !text-japhub-text')}>
                  {item.totalBudgeted > 0 ? `${pct.toFixed(1)}%` : '—'}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-zinc-200 overflow-hidden">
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
                  <div className="text-[10px] font-semibold text-japhub-text">R: {formatCompact(m.actual)}</div>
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
              <div className="text-[10px] font-bold text-japhub-text">R: {formatCurrencyBRL(item.totalActual)}</div>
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

function DrillDownModal({
  costCenterId,
  year,
  month,
  itemName,
  onClose,
}: {
  costCenterId: string;
  year: number;
  month: number;
  itemName?: string;
  onClose: () => void;
}) {
  const [requests, setRequests] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        setIsLoading(true);
        const monthNum = month + 1;
        const dueStart = `${year}-${String(monthNum).padStart(2, '0')}-01`;
        const lastDay = new Date(year, monthNum, 0).getDate();
        const dueEnd = `${year}-${String(monthNum).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

        const result = await costCentersApi.listCostCenterRequests({
          costCenterId,
          dueStart,
          dueEnd,
          limit: 100,
        });
        const allRequests: any[] = result?.data || [];

        let filtered = allRequests;
        if (itemName) {
          const term = itemName.toLowerCase().trim();
          filtered = allRequests.filter((r: any) => {
            const rItem = (r.expenseItem?.item || r.item || '').toLowerCase().trim();
            if (rItem === term) return true;
            if (r.isBatchRequest && r.items?.length) {
              return r.items.some((bi: any) => {
                const biItem = (bi.expenseItem?.item || bi.item || '').toLowerCase().trim();
                return biItem === term;
              });
            }
            return false;
          });
        }

        filtered = filtered.filter((r: any) => r.status !== 'DRAFT' && r.status !== 'CANCELED');

        setRequests(filtered);
        setTotal(filtered.reduce((sum: number, r: any) => sum + (Number(r.grossAmount) || 0), 0));
      } catch (error: any) {
        console.error('Erro ao carregar solicitações:', error);
        toast.error('Erro ao carregar solicitações do mês');
      } finally {
        setIsLoading(false);
      }
    };
    fetchRequests();
  }, [costCenterId, year, month, itemName]);

  const title = itemName
    ? `${itemName} — ${MONTH_FULL[month]} ${year}`
    : `${MONTH_FULL[month]} ${year}`;

  return createPortal(
    <div className={DesignTokens.modal.overlay} onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="drilldown-modal-title">
      <div
        className={clsx(DesignTokens.modal.container, '!max-w-3xl !max-h-[80vh]')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={clsx(DesignTokens.modal.header, 'flex items-center justify-between')}>
          <div>
            <h3 id="drilldown-modal-title" className={clsx(DesignTokens.typography.modalTitle, '!text-japhub-text')}>
              Solicitações — realizado
            </h3>
            <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>{title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={DesignTokens.button.icon}
            aria-label="Fechar"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <div className={clsx(DesignTokens.modal.body, 'max-h-[min(70vh,520px)]')}>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 text-japhub-text animate-spin" />
              <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium', 'ml-2')}>
                Carregando...
              </span>
            </div>
          ) : requests.length === 0 ? (
            <div className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium', 'py-12 text-center')}>
              Nenhuma solicitação encontrada para este período.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>
                  {requests.length} solicitação{requests.length !== 1 ? 'ões' : ''}
                </span>
                <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-text')}>
                  Total: {formatCurrencyBRL(total)}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200">
                      <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-gray-medium', 'px-4 py-2.5 text-left')}>
                        Status
                      </th>
                      <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-gray-medium', 'px-4 py-2.5 text-left')}>
                        Fornecedor
                      </th>
                      <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-gray-medium', 'px-4 py-2.5 text-left')}>
                        Item
                      </th>
                      <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-gray-medium', 'px-4 py-2.5 text-left')}>
                        Vencimento
                      </th>
                      <th className={clsx(DesignTokens.typography.label, '!font-semibold !text-japhub-gray-medium', 'px-4 py-2.5 text-right')}>
                        Valor
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((r: any) => (
                      <tr key={r.id} className="border-b border-neutral-100 hover:bg-japhub-gray-light/30 transition-colors">
                        <td className="px-4 py-2.5">
                          <span className="inline-flex rounded-lg px-2 py-0.5 text-xs font-semibold bg-info-100 text-info-700">
                            {STATUS_LABELS[r.status] || r.status}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-japhub-text max-w-[200px]">
                          <div className="truncate" title={r.supplierName || 'Sem fornecedor'}>
                            {r.supplierName || 'Sem fornecedor'}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-japhub-text max-w-[200px]">
                          <div className="truncate" title={r.expenseItem?.item || r.item || '—'}>
                            {r.expenseItem?.item || r.item || '—'}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-japhub-gray-medium tabular-nums whitespace-nowrap">
                          {r.dueDate ? new Date(r.dueDate).toLocaleDateString('pt-BR') : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right font-medium text-japhub-text tabular-nums whitespace-nowrap">
                          {formatCurrencyBRL(Number(r.grossAmount))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
