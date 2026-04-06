import { useState, useMemo, useEffect } from 'react';
import clsx from 'clsx';
import { DesignTokens, PageToolbar } from '@japhub/shared';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BarChart3,
  ChevronLeft,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayMetricCardClass, jappayToolbarIconClass } from '../../jappay/jappayUi';
import { MetricCard } from '../../../components/ui/MetricCard';
import { getScoreClassification } from '../constants';

export interface SectorMetric {
  key: string;
  label: string;
  color: string;
  bg: string;
  barColor: string;
}

export interface SectorRow {
  id: string;
  label: string;
  metrics: Record<string, number>;
  score?: number;
  trend?: number;
}

export interface SectorSummaryCard {
  icon: LucideIcon;
  title: string;
  value: string;
  variant: 'info' | 'success' | 'warning' | 'danger';
  caption: string;
}

interface SectorOverviewProps {
  title: string;
  sectors: SectorRow[];
  columns: SectorMetric[];
  summaryCards: SectorSummaryCard[];
  chartMetric: string;
  chartLabel: string;
  onSelectSector: (id: string) => void;
  toolbarRightActions?: React.ReactNode;
  showScore?: boolean;
}

function HorizontalBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="w-full h-3 bg-neutral-100 rounded-full overflow-hidden">
      <div className={clsx('h-full rounded-full transition-all duration-700', color)} style={{ width: `${Math.max(pct, 2)}%` }} />
    </div>
  );
}

export function SectorOverview({
  title,
  sectors,
  columns,
  summaryCards,
  chartMetric,
  chartLabel,
  onSelectSector,
  toolbarRightActions,
  showScore = false,
}: SectorOverviewProps) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<string>(chartMetric);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    setSortBy(chartMetric);
    setSortDirection('desc');
  }, [chartMetric]);

  const sortOptions = useMemo(
    () => [{ key: chartMetric, label: chartLabel }, ...columns.filter(c => c.key !== chartMetric).map(c => ({ key: c.key, label: c.label }))],
    [chartMetric, chartLabel, columns],
  );

  const sortLabel = useMemo(() => sortOptions.find(o => o.key === sortBy)?.label ?? chartLabel, [sortOptions, sortBy, chartLabel]);

  const filtered = useMemo(() => {
    let arr = [...sectors];
    if (search) {
      const q = search.toLowerCase();
      arr = arr.filter(s => s.label.toLowerCase().includes(q));
    }
    arr.sort((a, b) => {
      const va = a.metrics[sortBy] ?? 0;
      const vb = b.metrics[sortBy] ?? 0;
      const cmp = vb - va;
      if (cmp !== 0) return sortDirection === 'desc' ? cmp : -cmp;
      return a.label.localeCompare(b.label, 'pt');
    });
    return arr;
  }, [sectors, search, sortBy, sortDirection]);

  const maxChartValue = useMemo(() => {
    const vals = filtered.map(s => s.metrics[sortBy] ?? 0);
    const m = vals.length ? Math.max(...vals) : 0;
    return Math.max(m, 1);
  }, [filtered, sortBy]);

  const barColorClass = columns.find(c => c.key === sortBy)?.barColor ?? columns[0]?.barColor ?? 'bg-info-500';

  function handleSortPillClick(key: string) {
    if (key === sortBy) setSortDirection(d => (d === 'desc' ? 'asc' : 'desc'));
    else {
      setSortBy(key);
      setSortDirection('desc');
    }
  }

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          onSearchChange={setSearch}
          searchValue={search}
          searchPlaceholder={`Buscar setor...`}
          rightActions={toolbarRightActions}
        />
      }
      metrics={
        <section className="grid items-stretch gap-3 grid-cols-2 lg:grid-cols-5">
          {summaryCards.map(card => (
            <MetricCard key={card.title} icon={card.icon} title={card.title} value={card.value} variant={card.variant} caption={card.caption} layout="compact" className={jappayMetricCardClass} />
          ))}
        </section>
      }
      secondaryBar={
        <div className="flex items-center gap-2 flex-wrap">
          <BarChart3 className="h-3.5 w-3.5 text-zinc-400" />
          <span className="text-xs text-zinc-500 font-medium">Ordenar por:</span>
          {sortOptions.map(opt => (
            <button
              key={opt.key}
              type="button"
              title={sortBy === opt.key ? (sortDirection === 'desc' ? 'Ordem decrescente — clique para crescente' : 'Ordem crescente — clique para decrescente') : `Ordenar por ${opt.label}`}
              onClick={() => handleSortPillClick(opt.key)}
              className={clsx(DesignTokens.projectTab.pill, 'inline-flex items-center gap-0.5', '!h-8 !text-xs !px-3', sortBy === opt.key ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive)}
            >
              {opt.label}
              {sortBy === opt.key && (sortDirection === 'desc' ? <ArrowDown className="h-3 w-3 shrink-0 opacity-90" aria-hidden /> : <ArrowUp className="h-3 w-3 shrink-0 opacity-90" aria-hidden />)}
            </button>
          ))}
        </div>
      }
    >
      {/* Chart + Table */}
      <div className="grid gap-4 lg:grid-cols-5">
        {/* Bar chart */}
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 lg:col-span-2')}>
          <h3 className={clsx(DesignTokens.typography.sectionSubtitle, '!text-japhub-gray-medium mb-3')}>{sortLabel} por setor</h3>
          <div className="space-y-2.5">
            {filtered.map(sector => (
              <button key={sector.id} onClick={() => onSelectSector(sector.id)} className="w-full text-left group hover:bg-japhub-gray-light/30 rounded-lg px-2 py-1.5 -mx-2 transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-japhub-gray-dark truncate group-hover:text-info-700 transition-colors">{sector.label}</span>
                  <span className="text-xs font-bold text-japhub-gray-dark tabular-nums ml-2">{sector.metrics[sortBy] ?? 0}</span>
                </div>
                <HorizontalBar value={sector.metrics[sortBy] ?? 0} max={maxChartValue} color={barColorClass} />
              </button>
            ))}
          </div>
        </section>

        {/* Table */}
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden lg:col-span-3')}>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-japhub-gray-medium/15 bg-japhub-gray-light/40">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">Setor</th>
                  {showScore && <th className="px-3 py-3 text-center text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium w-20">Score</th>}
                  {columns.map(col => (
                    <th key={col.key} className="px-3 py-3 text-center text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">{col.label}</th>
                  ))}
                  <th className="px-3 py-3 w-8" />
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={columns.length + (showScore ? 3 : 2)} className="py-10 text-center text-sm text-japhub-gray-medium">Nenhum setor encontrado.</td></tr>
                ) : filtered.map(sector => {
                  const cls = showScore && sector.score != null ? getScoreClassification(sector.score) : null;
                  return (
                    <tr key={sector.id} onClick={() => onSelectSector(sector.id)} className="border-b border-japhub-gray-medium/8 hover:bg-japhub-gray-light/30 transition-colors cursor-pointer group">
                      <td className="px-4 py-3">
                        <span className={clsx(DesignTokens.typography.label, '!text-japhub-black whitespace-nowrap group-hover:text-info-700 transition-colors')}>{sector.label}</span>
                        {sector.trend != null && sector.trend !== 0 && (
                          <span className={clsx('ml-2 inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-medium tabular-nums', sector.trend > 0 ? 'text-success-700 bg-success-50' : 'text-error-700 bg-error-50')}>
                            {sector.trend > 0 ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
                            {sector.trend > 0 ? '+' : ''}{sector.trend}
                          </span>
                        )}
                      </td>
                      {showScore && cls && (
                        <td className="px-3 py-3 text-center">
                          <span className={clsx('text-sm font-bold tabular-nums', cls.tone)}>{sector.score}</span>
                        </td>
                      )}
                      {columns.map(col => {
                        const val = sector.metrics[col.key] ?? 0;
                        return (
                          <td key={col.key} className="px-3 py-3 text-center">
                            {val > 0
                              ? <span className={clsx('inline-flex items-center justify-center h-6 min-w-6 rounded-md px-1.5 text-xs font-bold tabular-nums', col.bg, col.color)}>{val}</span>
                              : <span className="text-sm text-japhub-gray-medium">—</span>
                            }
                          </td>
                        );
                      })}
                      <td className="px-3 py-3">
                        <ArrowRight className="h-3.5 w-3.5 text-japhub-gray-medium/30 group-hover:text-info-600 transition-colors" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </JappayPageScaffold>
  );
}

export function SectorBackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1.5 mb-3 rounded-lg px-3 py-1.5 text-sm font-medium text-japhub-gray-medium hover:text-japhub-gray-dark hover:bg-japhub-gray-light transition-colors -ml-1">
      <ChevronLeft className="h-4 w-4" />
      Voltar para {label}
    </button>
  );
}
