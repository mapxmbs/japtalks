import { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronDown, X } from 'lucide-react';
import { Button } from './Button';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

export type DateRangePreset = 'today' | 'thisWeek' | 'thisMonth' | 'last30Days' | 'custom';

export interface DateRange {
  startDate: string;
  endDate: string;
}

interface DateRangePickerProps {
  dueDateRange?: DateRange;
  createdDateRange?: DateRange;
  onDueDateRangeChange?: (range: DateRange | null) => void;
  onCreatedDateRangeChange?: (range: DateRange | null) => void;
  className?: string;
}

const PRESETS: Array<{ id: DateRangePreset; label: string; getRange: () => DateRange }> = [
  {
    id: 'today',
    label: 'Hoje',
    getRange: () => {
      const today = new Date();
      const dateStr = today.toISOString().substring(0, 10);
      return { startDate: dateStr, endDate: dateStr };
    },
  },
  {
    id: 'thisWeek',
    label: 'Esta Semana',
    getRange: () => {
      const today = new Date();
      const dayOfWeek = today.getDay();
      const diff = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Segunda-feira
      const monday = new Date(today);
      monday.setDate(today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1));
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      return {
        startDate: monday.toISOString().substring(0, 10),
        endDate: sunday.toISOString().substring(0, 10),
      };
    },
  },
  {
    id: 'thisMonth',
    label: 'Este Mês',
    getRange: () => {
      const today = new Date();
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      return {
        startDate: firstDay.toISOString().substring(0, 10),
        endDate: lastDay.toISOString().substring(0, 10),
      };
    },
  },
  {
    id: 'last30Days',
    label: 'Últimos 30 Dias',
    getRange: () => {
      const today = new Date();
      const thirtyDaysAgo = new Date(today);
      thirtyDaysAgo.setDate(today.getDate() - 30);
      return {
        startDate: thirtyDaysAgo.toISOString().substring(0, 10),
        endDate: today.toISOString().substring(0, 10),
      };
    },
  },
];

export const DateRangePicker = ({
  dueDateRange,
  createdDateRange,
  onDueDateRangeChange,
  onCreatedDateRangeChange,
  className = '',
}: DateRangePickerProps) => {
  const [showDuePicker, setShowDuePicker] = useState(false);
  const [showCreatedPicker, setShowCreatedPicker] = useState(false);
  const [duePreset, setDuePreset] = useState<DateRangePreset | null>(null);
  const [createdPreset, setCreatedPreset] = useState<DateRangePreset | null>(null);
  const [customDueRange, setCustomDueRange] = useState<DateRange>({
    startDate: dueDateRange?.startDate || '',
    endDate: dueDateRange?.endDate || '',
  });
  const [customCreatedRange, setCustomCreatedRange] = useState<DateRange>({
    startDate: createdDateRange?.startDate || '',
    endDate: createdDateRange?.endDate || '',
  });

  const duePickerRef = useRef<HTMLDivElement>(null);
  const createdPickerRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Sincronizar estados quando props mudam
  useEffect(() => {
    if (dueDateRange) {
      setCustomDueRange(dueDateRange);
      // Verificar se corresponde a algum preset
      const matchingPreset = PRESETS.find(p => {
        const presetRange = p.getRange();
        return presetRange.startDate === dueDateRange.startDate && presetRange.endDate === dueDateRange.endDate;
      });
      setDuePreset(matchingPreset?.id || 'custom');
    } else {
      setCustomDueRange({ startDate: '', endDate: '' });
      setDuePreset(null);
    }
  }, [dueDateRange]);

  useEffect(() => {
    if (createdDateRange) {
      setCustomCreatedRange(createdDateRange);
      // Verificar se corresponde a algum preset
      const matchingPreset = PRESETS.find(p => {
        const presetRange = p.getRange();
        return presetRange.startDate === createdDateRange.startDate && presetRange.endDate === createdDateRange.endDate;
      });
      setCreatedPreset(matchingPreset?.id || 'custom');
    } else {
      setCustomCreatedRange({ startDate: '', endDate: '' });
      setCreatedPreset(null);
    }
  }, [createdDateRange]);

  // Detectar mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (duePickerRef.current && !duePickerRef.current.contains(event.target as Node)) {
        setShowDuePicker(false);
      }
      if (createdPickerRef.current && !createdPickerRef.current.contains(event.target as Node)) {
        setShowCreatedPicker(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const applyPreset = (preset: DateRangePreset, type: 'due' | 'created') => {
    const range = PRESETS.find(p => p.id === preset)?.getRange();
    if (!range) return;

    if (type === 'due') {
      setDuePreset(preset);
      setCustomDueRange(range);
      onDueDateRangeChange?.(range);
      setShowDuePicker(false);
    } else {
      setCreatedPreset(preset);
      setCustomCreatedRange(range);
      onCreatedDateRangeChange?.(range);
      setShowCreatedPicker(false);
    }
  };

  const applyCustomRange = (type: 'due' | 'created') => {
    if (type === 'due') {
      if (customDueRange.startDate && customDueRange.endDate) {
        setDuePreset('custom');
        onDueDateRangeChange?.(customDueRange);
        setShowDuePicker(false);
      }
    } else {
      if (customCreatedRange.startDate && customCreatedRange.endDate) {
        setCreatedPreset('custom');
        onCreatedDateRangeChange?.(customCreatedRange);
        setShowCreatedPicker(false);
      }
    }
  };

  const clearRange = (type: 'due' | 'created') => {
    if (type === 'due') {
      setDuePreset(null);
      setCustomDueRange({ startDate: '', endDate: '' });
      onDueDateRangeChange?.(null);
    } else {
      setCreatedPreset(null);
      setCustomCreatedRange({ startDate: '', endDate: '' });
      onCreatedDateRangeChange?.(null);
    }
  };

  const formatDateRange = (range: DateRange | undefined): string => {
    if (!range || (!range.startDate && !range.endDate)) return 'Selecionar período';
    if (range.startDate && range.endDate) {
      const start = new Date(range.startDate + 'T00:00:00');
      const end = new Date(range.endDate + 'T00:00:00');
      
      // Formatação mais inteligente
      const isSameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
      const isSameYear = start.getFullYear() === end.getFullYear();
      
      if (isSameMonth) {
        return `${start.getDate()} - ${end.getDate()}/${String(start.getMonth() + 1).padStart(2, '0')}/${start.getFullYear()}`;
      } else if (isSameYear) {
        return `${start.getDate()}/${String(start.getMonth() + 1).padStart(2, '0')} - ${end.getDate()}/${String(end.getMonth() + 1).padStart(2, '0')}/${start.getFullYear()}`;
      }
      
      const startStr = start.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      const endStr = end.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      return `${startStr} - ${endStr}`;
    }
    return 'Selecionar período';
  };

  const renderPicker = (type: 'due' | 'created', isOpen: boolean, onClose: () => void, ref: React.RefObject<HTMLDivElement>) => {
    const range = type === 'due' ? dueDateRange : createdDateRange;
    const preset = type === 'due' ? duePreset : createdPreset;
    const customRange = type === 'due' ? customDueRange : customCreatedRange;
    const setCustomRange = type === 'due' ? setCustomDueRange : setCustomCreatedRange;

    if (!isOpen) return null;

    return (
      <div
        ref={ref}
        className={clsx(
          'absolute top-full mt-2 w-80 rounded-xl border border-neutral-200 bg-white shadow-lg p-4',
          DesignTokens.layer.dropdown,
          'max-w-[calc(100vw-2rem)]',
          isMobile ? 'right-0 left-auto' : 'left-0',
        )}
      >
        <div className="space-y-4">
          {/* Presets */}
          <div>
            <div className="text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-2">
              Períodos Rápidos
            </div>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => applyPreset(p.id, type)}
                  className={clsx(
                    "px-3 py-2 text-sm rounded-lg border transition-all",
                    preset === p.id
                      ? 'border-blue-500 bg-blue-50 text-blue-700 font-medium shadow-sm ring-1 ring-blue-200'
                      : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 text-neutral-700'
                  )}
                  aria-pressed={preset === p.id}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Range */}
          <div className="border-t border-neutral-200 pt-4">
            <div className="text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-2">
              Período Personalizado
            </div>
            <div className="space-y-2">
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Data Inicial</label>
                <input
                  type="date"
                  value={customRange.startDate}
                  onChange={(e) => setCustomRange({ ...customRange, startDate: e.target.value })}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm focus:border-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Data Final</label>
                <input
                  type="date"
                  value={customRange.endDate}
                  onChange={(e) => setCustomRange({ ...customRange, endDate: e.target.value })}
                  min={customRange.startDate || undefined}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm focus:border-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  size="sm"
                  onClick={() => applyCustomRange(type)}
                  className="flex-1"
                  disabled={!customRange.startDate || !customRange.endDate}
                >
                  Aplicar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => clearRange(type)}
                  className="px-3"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      {/* Vencimento */}
      <div className="relative">
        <button
          onClick={() => {
            setShowDuePicker(!showDuePicker);
            setShowCreatedPicker(false);
          }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50 transition-colors text-sm"
          aria-label="Selecionar período de vencimento"
          aria-expanded={showDuePicker}
          aria-haspopup="true"
        >
          <Calendar className="h-4 w-4 text-neutral-500" aria-hidden="true" />
          <span className="text-neutral-700">
            Vencimento: <span className="font-medium">{formatDateRange(dueDateRange)}</span>
          </span>
          {dueDateRange && (dueDateRange.startDate || dueDateRange.endDate) && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                clearRange('due');
              }}
              className="ml-1 p-0.5 rounded hover:bg-neutral-200 transition-colors"
              aria-label="Limpar filtro de vencimento"
              title="Limpar filtro"
            >
              <X className="h-3 w-3 text-neutral-400" aria-hidden="true" />
            </button>
          )}
          <ChevronDown className={clsx("h-4 w-4 text-neutral-400 transition-transform", showDuePicker && "rotate-180")} aria-hidden="true" />
        </button>
        {renderPicker('due', showDuePicker, () => setShowDuePicker(false), duePickerRef)}
      </div>

      {/* Criação */}
      <div className="relative">
        <button
          onClick={() => {
            setShowCreatedPicker(!showCreatedPicker);
            setShowDuePicker(false);
          }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50 transition-colors text-sm"
          aria-label="Selecionar período de criação"
          aria-expanded={showCreatedPicker}
          aria-haspopup="true"
        >
          <Calendar className="h-4 w-4 text-neutral-500" aria-hidden="true" />
          <span className="text-neutral-700">
            Criação: <span className="font-medium">{formatDateRange(createdDateRange)}</span>
          </span>
          {createdDateRange && (createdDateRange.startDate || createdDateRange.endDate) && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                clearRange('created');
              }}
              className="ml-1 p-0.5 rounded hover:bg-neutral-200 transition-colors"
              aria-label="Limpar filtro de criação"
              title="Limpar filtro"
            >
              <X className="h-3 w-3 text-neutral-400" aria-hidden="true" />
            </button>
          )}
          <ChevronDown className={clsx("h-4 w-4 text-neutral-400 transition-transform", showCreatedPicker && "rotate-180")} aria-hidden="true" />
        </button>
        {renderPicker('created', showCreatedPicker, () => setShowCreatedPicker(false), createdPickerRef)}
      </div>
    </div>
  );
};

