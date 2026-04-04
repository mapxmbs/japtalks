import { Calendar, X } from 'lucide-react';
import { Button } from '../ui/Button';
import clsx from 'clsx';

export type PeriodOption = 
  | 'today' 
  | 'last7days' 
  | 'last30days' 
  | 'thisMonth' 
  | 'lastMonth' 
  | 'thisQuarter' 
  | 'thisYear'
  | 'custom';

export interface DateRange {
  startDate: string | null;
  endDate: string | null;
}

interface DateRangeFilterProps {
  selectedPeriod: PeriodOption;
  dateRange: DateRange;
  onPeriodChange: (period: PeriodOption) => void;
  onDateRangeChange: (range: DateRange) => void;
  className?: string;
}

const PERIOD_OPTIONS: Array<{ value: PeriodOption; label: string }> = [
  { value: 'today', label: 'Hoje' },
  { value: 'last7days', label: 'Últimos 7 dias' },
  { value: 'last30days', label: 'Últimos 30 dias' },
  { value: 'thisMonth', label: 'Mês atual' },
  { value: 'lastMonth', label: 'Mês anterior' },
  { value: 'thisQuarter', label: 'Trimestre atual' },
  { value: 'thisYear', label: 'Ano atual' },
  { value: 'custom', label: 'Personalizado' },
];

export const getPeriodDates = (period: PeriodOption): DateRange => {
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  switch (period) {
    case 'today':
      return {
        startDate: formatDate(start),
        endDate: formatDate(today),
      };
    
    case 'last7days':
      start.setDate(today.getDate() - 6);
      return {
        startDate: formatDate(start),
        endDate: formatDate(today),
      };
    
    case 'last30days':
      start.setDate(today.getDate() - 29);
      return {
        startDate: formatDate(start),
        endDate: formatDate(today),
      };
    
    case 'thisMonth':
      start.setDate(1);
      return {
        startDate: formatDate(start),
        endDate: formatDate(today),
      };
    
    case 'lastMonth':
      const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0, 23, 59, 59, 999);
      return {
        startDate: formatDate(lastMonthStart),
        endDate: formatDate(lastMonthEnd),
      };
    
    case 'thisQuarter':
      const currentQuarter = Math.floor(today.getMonth() / 3);
      const quarterStart = new Date(today.getFullYear(), currentQuarter * 3, 1);
      return {
        startDate: formatDate(quarterStart),
        endDate: formatDate(today),
      };
    
    case 'thisYear':
      const yearStart = new Date(today.getFullYear(), 0, 1);
      return {
        startDate: formatDate(yearStart),
        endDate: formatDate(today),
      };
    
    case 'custom':
    default:
      return {
        startDate: null,
        endDate: null,
      };
  }
};

const formatDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const DateRangeFilter = ({
  selectedPeriod,
  dateRange,
  onPeriodChange,
  onDateRangeChange,
  className,
}: DateRangeFilterProps) => {
  const handlePeriodClick = (period: PeriodOption) => {
    if (period === 'custom') {
      onPeriodChange('custom');
      return;
    }
    
    const dates = getPeriodDates(period);
    onPeriodChange(period);
    onDateRangeChange(dates);
  };

  const handleDateChange = (field: 'startDate' | 'endDate', value: string) => {
    onDateRangeChange({
      ...dateRange,
      [field]: value || null,
    });
    if (selectedPeriod !== 'custom') {
      onPeriodChange('custom');
    }
  };

  const clearDates = () => {
    onDateRangeChange({ startDate: null, endDate: null });
    onPeriodChange('last30days');
    const dates = getPeriodDates('last30days');
    onDateRangeChange(dates);
  };

  const hasCustomDates = dateRange.startDate || dateRange.endDate;

  return (
    <div className={clsx('space-y-4', className)}>
      {/* Períodos Rápidos — padrão Japurá */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-japhub-gray-medium">Período:</span>
        {PERIOD_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => handlePeriodClick(option.value)}
            className={clsx(
              'px-3 py-2 rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1',
              selectedPeriod === option.value
                ? 'bg-japhub-gray-dark text-white'
                : 'bg-zinc-100 text-japhub-gray-medium hover:bg-zinc-200 hover:text-japhub-text border border-transparent'
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {/* Seletor de Datas Customizadas */}
      {(selectedPeriod === 'custom' || hasCustomDates) && (
        <div className="rounded-xl border border-zinc-200 bg-white shadow-sm p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-japhub-gray-medium" />
              <span className="text-sm font-semibold text-japhub-text">Período Personalizado</span>
            </div>
            {hasCustomDates && (
              <button
                type="button"
                onClick={clearDates}
                className="text-sm font-medium text-japhub-gray-medium hover:text-japhub-text transition-colors flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 rounded-lg px-2 py-1"
              >
                <X className="h-3 w-3" />
                Limpar
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-japhub-gray-medium">Data inicial</span>
              <input
                type="date"
                value={dateRange.startDate || ''}
                onChange={(e) => handleDateChange('startDate', e.target.value)}
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-japhub-gray-medium">Data final</span>
              <input
                type="date"
                value={dateRange.endDate || ''}
                onChange={(e) => handleDateChange('endDate', e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
              />
            </label>
          </div>
        </div>
      )}

      {/* Indicador do Período Ativo */}
      {selectedPeriod !== 'custom' && !hasCustomDates && (
        <div className="flex items-center gap-2 text-sm text-japhub-gray-medium">
          <Calendar className="h-3 w-3" />
          <span>
            Mostrando: {PERIOD_OPTIONS.find(opt => opt.value === selectedPeriod)?.label}
            {dateRange.startDate && dateRange.endDate && (
              <span className="ml-1">
                ({new Date(dateRange.startDate).toLocaleDateString('pt-BR')} até{' '}
                {new Date(dateRange.endDate).toLocaleDateString('pt-BR')})
              </span>
            )}
          </span>
        </div>
      )}
    </div>
  );
};

