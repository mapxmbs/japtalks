import { useState, useEffect } from 'react';
import { X, Filter, Calendar, DollarSign, Building2, User } from 'lucide-react';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';
import { CurrencyInput } from '../ui/CurrencyInput';
import { ListPaymentRequestsQuery } from '../../services/types';
import clsx from 'clsx';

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

interface AdvancedFiltersProps {
  filters: Partial<ListPaymentRequestsQuery>;
  onApply: (filters: Partial<ListPaymentRequestsQuery>) => void;
  onClear: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export const AdvancedFilters = ({ filters, onApply, onClear, isOpen, onClose }: AdvancedFiltersProps) => {
  const [localFilters, setLocalFilters] = useState<Partial<ListPaymentRequestsQuery>>(filters);
  const [selectedDuePeriod, setSelectedDuePeriod] = useState<QuickPeriod | null>(null);
  const [selectedCreatedPeriod, setSelectedCreatedPeriod] = useState<QuickPeriod | null>(null);
  const [selectedPaidPeriod, setSelectedPaidPeriod] = useState<QuickPeriod | null>(null);

  // Sincronizar filtros locais quando props mudarem
  useEffect(() => {
    setLocalFilters(filters);
    
    // Detectar período de vencimento atual
    let foundDuePeriod: QuickPeriod | null = null;
    if (filters.dueStart && filters.dueEnd) {
      for (const period of QUICK_PERIODS) {
        if (period.id === 'none') continue;
        const dates = getPeriodDates(period.id);
        if (dates && dates.start === filters.dueStart && dates.end === filters.dueEnd) {
          foundDuePeriod = period.id;
          break;
        }
      }
    }
    setSelectedDuePeriod(foundDuePeriod);
    
    // Detectar período de criação atual
    let foundCreatedPeriod: QuickPeriod | null = null;
    if (filters.createdStart && filters.createdEnd) {
      for (const period of QUICK_PERIODS) {
        if (period.id === 'none') continue;
        const dates = getPeriodDates(period.id);
        if (dates && dates.start === filters.createdStart && dates.end === filters.createdEnd) {
          foundCreatedPeriod = period.id;
          break;
        }
      }
    }
    setSelectedCreatedPeriod(foundCreatedPeriod);
    
    // Detectar período de pagamento atual
    let foundPaidPeriod: QuickPeriod | null = null;
    if (filters.paidStart && filters.paidEnd) {
      for (const period of QUICK_PERIODS) {
        if (period.id === 'none') continue;
        const dates = getPeriodDates(period.id);
        if (dates && dates.start === filters.paidStart && dates.end === filters.paidEnd) {
          foundPaidPeriod = period.id;
          break;
        }
      }
    }
    setSelectedPaidPeriod(foundPaidPeriod);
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
          {/* Filtro por Período de Vencimento */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-japhub-text">
              <Calendar className="h-4 w-4" />
              Período de Vencimento
            </div>
            
            {/* Períodos Rápidos */}
            <div>
              <div className="text-xs font-medium text-japhub-gray-medium mb-2">Períodos Rápidos</div>
              <div className="grid grid-cols-3 gap-2">
                {QUICK_PERIODS.map((period) => (
                  <button
                    key={period.id}
                    type="button"
                    onClick={() => {
                      if (period.id === 'none') {
                        setLocalFilters({ ...localFilters, dueStart: undefined, dueEnd: undefined });
                        setSelectedDuePeriod(null);
                      } else {
                        const dates = getPeriodDates(period.id);
                        if (dates) {
                          setLocalFilters({ ...localFilters, dueStart: dates.start, dueEnd: dates.end });
                          setSelectedDuePeriod(period.id);
                        }
                      }
                    }}
                    className={clsx(
                      'px-2.5 py-1.5 text-xs rounded-lg border transition-all text-center',
                      selectedDuePeriod === period.id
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
              <div className="text-xs font-medium text-japhub-gray-medium mb-2">Período Personalizado</div>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm">
                  Data inicial
                  <input
                    type="date"
                    value={localFilters.dueStart || ''}
                    onChange={(e) => {
                      setLocalFilters({ ...localFilters, dueStart: e.target.value || undefined });
                      setSelectedDuePeriod(null);
                    }}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Data final
                  <input
                    type="date"
                    value={localFilters.dueEnd || ''}
                    onChange={(e) => {
                      setLocalFilters({ ...localFilters, dueEnd: e.target.value || undefined });
                      setSelectedDuePeriod(null);
                    }}
                    min={localFilters.dueStart || undefined}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Filtro por Período de Criação */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-japhub-text">
              <Calendar className="h-4 w-4" />
              Período de Criação
            </div>
            
            {/* Períodos Rápidos */}
            <div>
              <div className="text-xs font-medium text-japhub-gray-medium mb-2">Períodos Rápidos</div>
              <div className="grid grid-cols-3 gap-2">
                {QUICK_PERIODS.map((period) => (
                  <button
                    key={period.id}
                    type="button"
                    onClick={() => {
                      if (period.id === 'none') {
                        setLocalFilters({ ...localFilters, createdStart: undefined, createdEnd: undefined });
                        setSelectedCreatedPeriod(null);
                      } else {
                        const dates = getPeriodDates(period.id);
                        if (dates) {
                          setLocalFilters({ ...localFilters, createdStart: dates.start, createdEnd: dates.end });
                          setSelectedCreatedPeriod(period.id);
                        }
                      }
                    }}
                    className={clsx(
                      'px-2.5 py-1.5 text-xs rounded-lg border transition-all text-center',
                      selectedCreatedPeriod === period.id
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
              <div className="text-xs font-medium text-japhub-gray-medium mb-2">Período Personalizado</div>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm">
                  Data inicial
                  <input
                    type="date"
                    value={localFilters.createdStart || ''}
                    onChange={(e) => {
                      setLocalFilters({ ...localFilters, createdStart: e.target.value || undefined });
                      setSelectedCreatedPeriod(null);
                    }}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Data final
                  <input
                    type="date"
                    value={localFilters.createdEnd || ''}
                    onChange={(e) => {
                      setLocalFilters({ ...localFilters, createdEnd: e.target.value || undefined });
                      setSelectedCreatedPeriod(null);
                    }}
                    min={localFilters.createdStart || undefined}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Filtro por Período de Pagamento */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-japhub-text">
              <Calendar className="h-4 w-4" />
              Período de Pagamento
            </div>
            
            {/* Períodos Rápidos */}
            <div>
              <div className="text-xs font-medium text-japhub-gray-medium mb-2">Períodos Rápidos</div>
              <div className="grid grid-cols-3 gap-2">
                {QUICK_PERIODS.map((period) => (
                  <button
                    key={period.id}
                    type="button"
                    onClick={() => {
                      if (period.id === 'none') {
                        setLocalFilters({ ...localFilters, paidStart: undefined, paidEnd: undefined });
                        setSelectedPaidPeriod(null);
                      } else {
                        const dates = getPeriodDates(period.id);
                        if (dates) {
                          setLocalFilters({ ...localFilters, paidStart: dates.start, paidEnd: dates.end });
                          setSelectedPaidPeriod(period.id);
                        }
                      }
                    }}
                    className={clsx(
                      'px-2.5 py-1.5 text-xs rounded-lg border transition-all text-center',
                      selectedPaidPeriod === period.id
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
              <div className="text-xs font-medium text-japhub-gray-medium mb-2">Período Personalizado</div>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm">
                  Data inicial
                  <input
                    type="date"
                    value={localFilters.paidStart || ''}
                    onChange={(e) => {
                      setLocalFilters({ ...localFilters, paidStart: e.target.value || undefined });
                      setSelectedPaidPeriod(null);
                    }}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Data final
                  <input
                    type="date"
                    value={localFilters.paidEnd || ''}
                    onChange={(e) => {
                      setLocalFilters({ ...localFilters, paidEnd: e.target.value || undefined });
                      setSelectedPaidPeriod(null);
                    }}
                    min={localFilters.paidStart || undefined}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Filtro por Valor */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-japhub-text">
              <DollarSign className="h-4 w-4" />
              Faixa de Valor
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                Valor mínimo (R$)
                <CurrencyInput
                  value={localFilters.amountMin}
                  onChange={(value) => setLocalFilters({ 
                    ...localFilters, 
                    amountMin: value 
                  })}
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  placeholder="0,00"
                  min={0}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Valor máximo (R$)
                <CurrencyInput
                  value={localFilters.amountMax}
                  onChange={(value) => setLocalFilters({ 
                    ...localFilters, 
                    amountMax: value 
                  })}
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  placeholder="0,00"
                  min={0}
                />
              </label>
            </div>
          </div>

          {/* Filtro por Centro de Custo */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-japhub-text">
              <Building2 className="h-4 w-4" />
              Centro de Custo
            </div>
            <label className="flex flex-col gap-1 text-sm">
              Código ou descrição
              <input
                type="text"
                value={localFilters.costCenter || ''}
                onChange={(e) => setLocalFilters({ ...localFilters, costCenter: e.target.value || undefined })}
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                placeholder="Ex: TI-INFRA, MKT-CAMPANHAS"
              />
            </label>
          </div>

          {/* Filtro por Fornecedor/Empresa */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-japhub-text">
              <User className="h-4 w-4" />
              Fornecedor/Empresa
            </div>
            <label className="flex flex-col gap-1 text-sm">
              Nome do fornecedor ou empresa
              <input
                type="text"
                value={localFilters.supplierName || ''}
                onChange={(e) => setLocalFilters({ ...localFilters, supplierName: e.target.value || undefined })}
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                placeholder="Razão social"
              />
            </label>
          </div>

          {/* Resumo de Filtros Ativos */}
          {hasActiveFilters && (
            <div className="rounded-xl border border-info-200 bg-info-50 p-4">
              <p className="text-sm font-medium text-info-900 mb-2">Filtros ativos:</p>
              <div className="flex flex-wrap gap-2">
                {localFilters.dueStart && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-info-100 px-2 py-1 text-xs text-info-700">
                    Vencimento: {new Date(localFilters.dueStart).toLocaleDateString('pt-BR')}
                    {localFilters.dueEnd && ` - ${new Date(localFilters.dueEnd).toLocaleDateString('pt-BR')}`}
                  </span>
                )}
                {localFilters.createdStart && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-info-100 px-2 py-1 text-xs text-info-700">
                    Criação: {new Date(localFilters.createdStart).toLocaleDateString('pt-BR')}
                    {localFilters.createdEnd && ` - ${new Date(localFilters.createdEnd).toLocaleDateString('pt-BR')}`}
                  </span>
                )}
                {localFilters.paidStart && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-info-100 px-2 py-1 text-xs text-info-700">
                    Pagamento: {new Date(localFilters.paidStart).toLocaleDateString('pt-BR')}
                    {localFilters.paidEnd && ` - ${new Date(localFilters.paidEnd).toLocaleDateString('pt-BR')}`}
                  </span>
                )}
                {(localFilters.amountMin !== undefined || localFilters.amountMax !== undefined) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-info-100 px-2 py-1 text-xs text-info-700">
                    Valor: R$ {localFilters.amountMin?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}
                    {' - '}
                    R$ {localFilters.amountMax?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '∞'}
                  </span>
                )}
                {localFilters.costCenter && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-info-100 px-2 py-1 text-xs text-info-700">
                    Centro: {localFilters.costCenter}
                  </span>
                )}
                {localFilters.supplierName && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-info-100 px-2 py-1 text-xs text-info-700">
                    Fornecedor: {localFilters.supplierName}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
    </Drawer>
  );
};

