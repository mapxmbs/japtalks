import { useState, useEffect } from 'react';
import { Calendar, DollarSign, Building2, User } from 'lucide-react';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';
import { CurrencyInput } from '../ui/CurrencyInput';
import { ListPaymentRequestsQuery } from '../../services/types';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

type QuickPeriod = 'today' | 'last7days' | 'last30days' | 'thisMonth' | 'lastMonth' | 'none';

const QUICK_PERIODS: Array<{ id: QuickPeriod; label: string }> = [
  { id: 'today', label: 'Hoje' },
  { id: 'last7days', label: 'Últimos 7 dias' },
  { id: 'last30days', label: 'Últimos 30 dias' },
  { id: 'thisMonth', label: 'Este mês' },
  { id: 'lastMonth', label: 'Mês anterior' },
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

const inputClass =
  'w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1';

interface AdvancedFiltersProps {
  filters: Partial<ListPaymentRequestsQuery>;
  onApply: (filters: Partial<ListPaymentRequestsQuery>) => void;
  onClear: () => void;
  isOpen: boolean;
  onClose: () => void;
}

interface PeriodSectionProps {
  icon: React.ReactNode;
  label: string;
  selectedPeriod: QuickPeriod | null;
  startValue: string | undefined;
  endValue: string | undefined;
  onPeriodSelect: (period: QuickPeriod) => void;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
}

const PeriodSection = ({
  icon,
  label,
  selectedPeriod,
  startValue,
  endValue,
  onPeriodSelect,
  onStartChange,
  onEndChange,
}: PeriodSectionProps) => (
  <div className="space-y-3">
    <div className="flex items-center gap-2">
      {icon}
      <span className={clsx('text-sm font-semibold', DesignTokens.japhub.text.primary)}>{label}</span>
    </div>

    <div className="flex flex-wrap gap-1.5">
      {QUICK_PERIODS.map((period) => (
        <button
          key={period.id}
          type="button"
          onClick={() => onPeriodSelect(period.id)}
          className={clsx(
            'px-3 py-1.5 text-xs rounded-full border transition-all font-medium',
            selectedPeriod === period.id
              ? 'border-japhub-gray-dark bg-japhub-gray-dark text-white shadow-sm'
              : 'border-zinc-200 bg-white text-japhub-gray-medium hover:border-zinc-300 hover:bg-zinc-50',
          )}
        >
          {period.label}
        </button>
      ))}
    </div>

    <div className="grid gap-3 grid-cols-2">
      <label className="flex flex-col gap-1 text-xs font-medium text-japhub-gray-medium">
        Data inicial
        <input
          type="date"
          value={startValue || ''}
          onChange={(e) => onStartChange(e.target.value)}
          className={inputClass}
        />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-japhub-gray-medium">
        Data final
        <input
          type="date"
          value={endValue || ''}
          onChange={(e) => onEndChange(e.target.value)}
          min={startValue || undefined}
          className={inputClass}
        />
      </label>
    </div>
  </div>
);

export const AdvancedFilters = ({ filters, onApply, onClear, isOpen, onClose }: AdvancedFiltersProps) => {
  const [localFilters, setLocalFilters] = useState<Partial<ListPaymentRequestsQuery>>(filters);
  const [selectedDuePeriod, setSelectedDuePeriod] = useState<QuickPeriod | null>(null);
  const [selectedCreatedPeriod, setSelectedCreatedPeriod] = useState<QuickPeriod | null>(null);
  const [selectedPaidPeriod, setSelectedPaidPeriod] = useState<QuickPeriod | null>(null);

  useEffect(() => {
    setLocalFilters(filters);

    const detectPeriod = (start?: string, end?: string): QuickPeriod | null => {
      if (!start || !end) return null;
      for (const period of QUICK_PERIODS) {
        if (period.id === 'none') continue;
        const dates = getPeriodDates(period.id);
        if (dates && dates.start === start && dates.end === end) return period.id;
      }
      return null;
    };

    setSelectedDuePeriod(detectPeriod(filters.dueStart, filters.dueEnd));
    setSelectedCreatedPeriod(detectPeriod(filters.createdStart, filters.createdEnd));
    setSelectedPaidPeriod(detectPeriod(filters.paidStart, filters.paidEnd));
  }, [filters]);

  const hasActiveFilters =
    filters.dueStart ||
    filters.dueEnd ||
    filters.createdStart ||
    filters.createdEnd ||
    filters.paidStart ||
    filters.paidEnd ||
    filters.amountMin !== undefined ||
    filters.amountMax !== undefined ||
    filters.supplierName ||
    filters.costCenter;

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  const handleClear = () => {
    const cleared: Partial<ListPaymentRequestsQuery> = {
      ...localFilters,
      dueStart: undefined,
      dueEnd: undefined,
      createdStart: undefined,
      createdEnd: undefined,
      paidStart: undefined,
      paidEnd: undefined,
      amountMin: undefined,
      amountMax: undefined,
      supplierName: undefined,
      costCenter: undefined,
    };
    setLocalFilters(cleared);
    onClear();
  };

  const handlePeriod = (
    type: 'due' | 'created' | 'paid',
    periodId: QuickPeriod,
  ) => {
    const setterMap = {
      due: setSelectedDuePeriod,
      created: setSelectedCreatedPeriod,
      paid: setSelectedPaidPeriod,
    };
    const startKey = { due: 'dueStart', created: 'createdStart', paid: 'paidStart' } as const;
    const endKey = { due: 'dueEnd', created: 'createdEnd', paid: 'paidEnd' } as const;

    if (periodId === 'none') {
      setLocalFilters({ ...localFilters, [startKey[type]]: undefined, [endKey[type]]: undefined });
      setterMap[type](null);
    } else {
      const dates = getPeriodDates(periodId);
      if (dates) {
        setLocalFilters({ ...localFilters, [startKey[type]]: dates.start, [endKey[type]]: dates.end });
        setterMap[type](periodId);
      }
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Filtros Avançados"
      size="md"
      side="right"
      footer={
        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" onClick={handleClear} disabled={!hasActiveFilters} size="sm">
            Limpar filtros
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose} size="sm">
              Cancelar
            </Button>
            <Button onClick={handleApply} size="sm">
              Aplicar
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        <PeriodSection
          icon={<Calendar className="h-4 w-4 text-japhub-gray-medium" />}
          label="Período de Vencimento"
          selectedPeriod={selectedDuePeriod}
          startValue={localFilters.dueStart}
          endValue={localFilters.dueEnd}
          onPeriodSelect={(p) => handlePeriod('due', p)}
          onStartChange={(v) => {
            setLocalFilters({ ...localFilters, dueStart: v || undefined });
            setSelectedDuePeriod(null);
          }}
          onEndChange={(v) => {
            setLocalFilters({ ...localFilters, dueEnd: v || undefined });
            setSelectedDuePeriod(null);
          }}
        />

        <div className="border-t border-zinc-100" />

        <PeriodSection
          icon={<Calendar className="h-4 w-4 text-japhub-gray-medium" />}
          label="Período de Criação"
          selectedPeriod={selectedCreatedPeriod}
          startValue={localFilters.createdStart}
          endValue={localFilters.createdEnd}
          onPeriodSelect={(p) => handlePeriod('created', p)}
          onStartChange={(v) => {
            setLocalFilters({ ...localFilters, createdStart: v || undefined });
            setSelectedCreatedPeriod(null);
          }}
          onEndChange={(v) => {
            setLocalFilters({ ...localFilters, createdEnd: v || undefined });
            setSelectedCreatedPeriod(null);
          }}
        />

        <div className="border-t border-zinc-100" />

        <PeriodSection
          icon={<Calendar className="h-4 w-4 text-japhub-gray-medium" />}
          label="Período de Pagamento"
          selectedPeriod={selectedPaidPeriod}
          startValue={localFilters.paidStart}
          endValue={localFilters.paidEnd}
          onPeriodSelect={(p) => handlePeriod('paid', p)}
          onStartChange={(v) => {
            setLocalFilters({ ...localFilters, paidStart: v || undefined });
            setSelectedPaidPeriod(null);
          }}
          onEndChange={(v) => {
            setLocalFilters({ ...localFilters, paidEnd: v || undefined });
            setSelectedPaidPeriod(null);
          }}
        />

        <div className="border-t border-zinc-100" />

        {/* Faixa de Valor */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-japhub-gray-medium" />
            <span className={clsx('text-sm font-semibold', DesignTokens.japhub.text.primary)}>Faixa de Valor</span>
          </div>
          <div className="grid gap-3 grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-medium text-japhub-gray-medium">
              Valor mínimo (R$)
              <CurrencyInput
                value={localFilters.amountMin}
                onChange={(value) => setLocalFilters({ ...localFilters, amountMin: value })}
                className={inputClass}
                placeholder="0,00"
                min={0}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-japhub-gray-medium">
              Valor máximo (R$)
              <CurrencyInput
                value={localFilters.amountMax}
                onChange={(value) => setLocalFilters({ ...localFilters, amountMax: value })}
                className={inputClass}
                placeholder="0,00"
                min={0}
              />
            </label>
          </div>
        </div>

        <div className="border-t border-zinc-100" />

        {/* Centro de Custo */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-japhub-gray-medium" />
            <span className={clsx('text-sm font-semibold', DesignTokens.japhub.text.primary)}>Centro de Custo</span>
          </div>
          <input
            type="text"
            value={localFilters.costCenter || ''}
            onChange={(e) => setLocalFilters({ ...localFilters, costCenter: e.target.value || undefined })}
            className={inputClass}
            placeholder="Ex: TI-INFRA, MKT-CAMPANHAS"
          />
        </div>

        <div className="border-t border-zinc-100" />

        {/* Fornecedor */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-japhub-gray-medium" />
            <span className={clsx('text-sm font-semibold', DesignTokens.japhub.text.primary)}>Fornecedor / Empresa</span>
          </div>
          <input
            type="text"
            value={localFilters.supplierName || ''}
            onChange={(e) => setLocalFilters({ ...localFilters, supplierName: e.target.value || undefined })}
            className={inputClass}
            placeholder="Razão social"
          />
        </div>

        {/* Resumo de filtros ativos */}
        {hasActiveFilters && (
          <>
            <div className="border-t border-zinc-100" />
            <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3">
              <p className={clsx('text-xs font-semibold mb-2', DesignTokens.japhub.text.primary)}>Filtros ativos</p>
              <div className="flex flex-wrap gap-1.5">
                {localFilters.dueStart && (
                  <span className="inline-flex items-center rounded-full bg-japhub-gray-dark/10 px-2.5 py-1 text-[11px] font-medium text-japhub-gray-dark">
                    Vencimento: {new Date(localFilters.dueStart).toLocaleDateString('pt-BR')}
                    {localFilters.dueEnd && ` – ${new Date(localFilters.dueEnd).toLocaleDateString('pt-BR')}`}
                  </span>
                )}
                {localFilters.createdStart && (
                  <span className="inline-flex items-center rounded-full bg-japhub-gray-dark/10 px-2.5 py-1 text-[11px] font-medium text-japhub-gray-dark">
                    Criação: {new Date(localFilters.createdStart).toLocaleDateString('pt-BR')}
                    {localFilters.createdEnd && ` – ${new Date(localFilters.createdEnd).toLocaleDateString('pt-BR')}`}
                  </span>
                )}
                {localFilters.paidStart && (
                  <span className="inline-flex items-center rounded-full bg-japhub-gray-dark/10 px-2.5 py-1 text-[11px] font-medium text-japhub-gray-dark">
                    Pagamento: {new Date(localFilters.paidStart).toLocaleDateString('pt-BR')}
                    {localFilters.paidEnd && ` – ${new Date(localFilters.paidEnd).toLocaleDateString('pt-BR')}`}
                  </span>
                )}
                {(localFilters.amountMin !== undefined || localFilters.amountMax !== undefined) && (
                  <span className="inline-flex items-center rounded-full bg-japhub-gray-dark/10 px-2.5 py-1 text-[11px] font-medium text-japhub-gray-dark">
                    Valor: R$ {localFilters.amountMin?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}
                    {' – '}
                    R$ {localFilters.amountMax?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '∞'}
                  </span>
                )}
                {localFilters.costCenter && (
                  <span className="inline-flex items-center rounded-full bg-japhub-gray-dark/10 px-2.5 py-1 text-[11px] font-medium text-japhub-gray-dark">
                    Centro: {localFilters.costCenter}
                  </span>
                )}
                {localFilters.supplierName && (
                  <span className="inline-flex items-center rounded-full bg-japhub-gray-dark/10 px-2.5 py-1 text-[11px] font-medium text-japhub-gray-dark">
                    Fornecedor: {localFilters.supplierName}
                  </span>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </Drawer>
  );
};
