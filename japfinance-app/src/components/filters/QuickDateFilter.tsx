import { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronDown, X } from 'lucide-react';
import { Button } from '../ui/Button';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface QuickDateFilterProps {
  onDateRangeChange: (start: string | undefined, end: string | undefined) => void;
  startDate?: string;
  endDate?: string;
  label?: string;
  className?: string;
}

type QuickPeriod = 'today' | 'last7days' | 'last30days' | 'thisMonth' | 'lastMonth' | 'custom' | 'none';

const QUICK_PERIODS: Array<{ id: QuickPeriod; label: string }> = [
  { id: 'today', label: 'Hoje' },
  { id: 'last7days', label: 'Últimos 7 dias' },
  { id: 'last30days', label: 'Últimos 30 dias' },
  { id: 'thisMonth', label: 'Este mês' },
  { id: 'lastMonth', label: 'Mês anterior' },
  { id: 'custom', label: 'Personalizado' },
  { id: 'none', label: 'Limpar' },
];

const getPeriodDates = (period: QuickPeriod): { start: string; end: string } | null => {
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  
  switch (period) {
    case 'today': {
      const start = new Date(today);
      start.setHours(0, 0, 0, 0);
      return {
        start: start.toISOString().split('T')[0],
        end: today.toISOString().split('T')[0],
      };
    }
    case 'last7days': {
      const start = new Date(today);
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      return {
        start: start.toISOString().split('T')[0],
        end: today.toISOString().split('T')[0],
      };
    }
    case 'last30days': {
      const start = new Date(today);
      start.setDate(start.getDate() - 29);
      start.setHours(0, 0, 0, 0);
      return {
        start: start.toISOString().split('T')[0],
        end: today.toISOString().split('T')[0],
      };
    }
    case 'thisMonth': {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      return {
        start: start.toISOString().split('T')[0],
        end: today.toISOString().split('T')[0],
      };
    }
    case 'lastMonth': {
      const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastDay = new Date(today.getFullYear(), today.getMonth(), 0);
      return {
        start: lastMonth.toISOString().split('T')[0],
        end: lastDay.toISOString().split('T')[0],
      };
    }
    case 'none':
      return null;
    default:
      return null;
  }
};

export const QuickDateFilter = ({
  onDateRangeChange,
  startDate,
  endDate,
  label = 'Período',
  className = '',
}: QuickDateFilterProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<QuickPeriod | null>(null);
  const [customStart, setCustomStart] = useState<string>(startDate || '');
  const [customEnd, setCustomEnd] = useState<string>(endDate || '');
  const containerRef = useRef<HTMLDivElement>(null);

  // Detectar período atual baseado nas datas
  useEffect(() => {
    if (!startDate && !endDate) {
      setSelectedPeriod(null);
      return;
    }

    // Verificar se corresponde a algum período rápido
    for (const period of QUICK_PERIODS) {
      if (period.id === 'custom' || period.id === 'none') continue;
      const dates = getPeriodDates(period.id);
      if (dates && dates.start === startDate && dates.end === endDate) {
        setSelectedPeriod(period.id);
        return;
      }
    }
    
    // Se não corresponde a nenhum período rápido, é customizado
    setSelectedPeriod('custom');
    setCustomStart(startDate || '');
    setCustomEnd(endDate || '');
  }, [startDate, endDate]);

  // Fechar ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handlePeriodSelect = (period: QuickPeriod) => {
    if (period === 'custom') {
      setSelectedPeriod('custom');
      setIsOpen(true);
      return;
    }

    if (period === 'none') {
      setSelectedPeriod(null);
      onDateRangeChange(undefined, undefined);
      setIsOpen(false);
      return;
    }

    const dates = getPeriodDates(period);
    if (dates) {
      setSelectedPeriod(period);
      onDateRangeChange(dates.start, dates.end);
      setIsOpen(false);
    }
  };

  const handleCustomDateApply = () => {
    onDateRangeChange(customStart || undefined, customEnd || undefined);
    setIsOpen(false);
  };

  const handleClear = () => {
    setSelectedPeriod(null);
    setCustomStart('');
    setCustomEnd('');
    onDateRangeChange(undefined, undefined);
    setIsOpen(false);
  };

  const hasActiveFilter = startDate || endDate;
  const displayText = hasActiveFilter
    ? startDate && endDate
      ? `${format(new Date(startDate), 'dd/MM', { locale: ptBR })} - ${format(new Date(endDate), 'dd/MM', { locale: ptBR })}`
      : startDate
      ? `A partir de ${format(new Date(startDate), 'dd/MM', { locale: ptBR })}`
      : endDate
      ? `Até ${format(new Date(endDate), 'dd/MM', { locale: ptBR })}`
      : label
    : label;

  return (
    <div ref={containerRef} className={clsx('relative', className)}>
      <Button
        variant={hasActiveFilter ? 'primary' : 'secondary'}
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="h-8"
      >
        <Calendar className="h-3.5 w-3.5" />
        <span className="ml-1.5 hidden sm:inline">{displayText}</span>
        {hasActiveFilter && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleClear();
            }}
            className="ml-1.5 hover:bg-white/20 rounded p-0.5"
            aria-label="Limpar filtro de data"
          >
            <X className="h-3 w-3" />
          </button>
        )}
        <ChevronDown className={clsx('h-3.5 w-3.5 ml-1 transition-transform', isOpen && 'rotate-180')} />
      </Button>

      {isOpen && (
        <div
          className={clsx(
            'absolute top-full right-0 mt-1 w-72 rounded-lg border border-neutral-200 bg-white shadow-lg p-3',
            DesignTokens.layer.dropdown,
          )}
        >
          <div className="space-y-3">
            {/* Períodos Rápidos */}
            <div>
              <div className="text-sm font-semibold text-japhub-gray-medium uppercase mb-2">
                Períodos Rápidos
              </div>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_PERIODS.filter(p => p.id !== 'custom').map((period) => (
                  <button
                    key={period.id}
                    onClick={() => handlePeriodSelect(period.id)}
                    className={clsx(
                      'px-2.5 py-1.5 text-sm rounded-lg border transition-all text-left',
                      selectedPeriod === period.id
                        ? 'border-info-500 bg-info-50 text-info-700 font-medium'
                        : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 text-japhub-text'
                    )}
                  >
                    {period.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Período Personalizado */}
            <div className="border-t border-neutral-200 pt-3">
              <div className="text-sm font-semibold text-japhub-gray-medium uppercase mb-2">
                Período Personalizado
              </div>
              <div className="space-y-2">
                <div>
                  <label className="block text-sm text-japhub-gray-medium mb-1">Data inicial</label>
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => {
                      setCustomStart(e.target.value);
                      setSelectedPeriod('custom');
                    }}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-sm text-japhub-text focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                </div>
                <div>
                  <label className="block text-sm text-japhub-gray-medium mb-1">Data final</label>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => {
                      setCustomEnd(e.target.value);
                      setSelectedPeriod('custom');
                    }}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-sm text-japhub-text focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleCustomDateApply}
                    className="flex-1 text-sm h-7"
                    disabled={!customStart && !customEnd}
                  >
                    Aplicar
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClear}
                    className="text-sm h-7"
                  >
                    Limpar
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
