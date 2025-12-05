import { useState, useEffect } from 'react';
import { X, Filter, Calendar, DollarSign, Building2, User } from 'lucide-react';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';
import { CurrencyInput } from '../ui/CurrencyInput';
import { ListPaymentRequestsQuery } from '../../services/types';

interface AdvancedFiltersProps {
  filters: Partial<ListPaymentRequestsQuery>;
  onApply: (filters: Partial<ListPaymentRequestsQuery>) => void;
  onClear: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export const AdvancedFilters = ({ filters, onApply, onClear, isOpen, onClose }: AdvancedFiltersProps) => {
  const [localFilters, setLocalFilters] = useState<Partial<ListPaymentRequestsQuery>>(filters);

  // Sincronizar filtros locais quando props mudarem
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const hasActiveFilters = 
    filters.dueStart || 
    filters.dueEnd || 
    filters.createdStart || 
    filters.createdEnd || 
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
            <div className="flex items-center gap-2 text-sm font-semibold text-japhub-black">
              <Calendar className="h-4 w-4" />
              Período de Vencimento
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                Data inicial
                <input
                  type="date"
                  value={localFilters.dueStart || ''}
                  onChange={(e) => setLocalFilters({ ...localFilters, dueStart: e.target.value || undefined })}
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Data final
                <input
                  type="date"
                  value={localFilters.dueEnd || ''}
                  onChange={(e) => setLocalFilters({ ...localFilters, dueEnd: e.target.value || undefined })}
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                />
              </label>
            </div>
          </div>

          {/* Filtro por Período de Criação */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-japhub-black">
              <Calendar className="h-4 w-4" />
              Período de Criação
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                Data inicial
                <input
                  type="date"
                  value={localFilters.createdStart || ''}
                  onChange={(e) => setLocalFilters({ ...localFilters, createdStart: e.target.value || undefined })}
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Data final
                <input
                  type="date"
                  value={localFilters.createdEnd || ''}
                  onChange={(e) => setLocalFilters({ ...localFilters, createdEnd: e.target.value || undefined })}
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                />
              </label>
            </div>
          </div>

          {/* Filtro por Valor */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-japhub-black">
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
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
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
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                  placeholder="0,00"
                  min={0}
                />
              </label>
            </div>
          </div>

          {/* Filtro por Centro de Custo */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-japhub-black">
              <Building2 className="h-4 w-4" />
              Centro de Custo
            </div>
            <label className="flex flex-col gap-1 text-sm">
              Código ou descrição
              <input
                type="text"
                value={localFilters.costCenter || ''}
                onChange={(e) => setLocalFilters({ ...localFilters, costCenter: e.target.value || undefined })}
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                placeholder="Ex: TI-INFRA, MKT-CAMPANHAS"
              />
            </label>
          </div>

          {/* Filtro por Fornecedor/Empresa */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-japhub-black">
              <User className="h-4 w-4" />
              Fornecedor/Empresa
            </div>
            <label className="flex flex-col gap-1 text-sm">
              Nome do fornecedor ou empresa
              <input
                type="text"
                value={localFilters.supplierName || ''}
                onChange={(e) => setLocalFilters({ ...localFilters, supplierName: e.target.value || undefined })}
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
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

