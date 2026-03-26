import { useState, useEffect } from 'react';
import { Filter, X, Calendar, DollarSign, Building2, User, CreditCard, FileText, ChevronDown } from 'lucide-react';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';
import { CurrencyInput } from '../ui/CurrencyInput';
import { SearchBar } from '../ui/SearchBar';
import { UnifiedFilters as UnifiedFiltersType, useUnifiedFilters } from '../../hooks/useUnifiedFilters';
import { PaymentRequestType, PaymentMethod } from '../../services/types';

interface UnifiedFiltersProps {
  filters: UnifiedFiltersType;
  onFiltersChange: (filters: UnifiedFiltersType) => void;
  onClear?: () => void;
  moduleKey?: string;
  showQuickFilters?: boolean;
  showSearch?: boolean;
  showAdvanced?: boolean;
  contextualFilters?: {
    label: string;
    key: string;
    options: { value: string; label: string }[];
  }[];
  className?: string;
}

const REQUEST_TYPE_LABELS: Record<PaymentRequestType, string> = {
  INTERNAL: 'Interno',
  SUPPLIER: 'Fornecedor',
  BILLS: 'Contas',
};

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  PIX: 'PIX',
  BOLETO: 'BOLETO',
  CARD: 'CARTÃO',
  TED: 'TED',
  TRANSFER: 'TRANSFERÊNCIA',
  TEF: 'TEF',
  ENCONTRO_DE_CONTAS: 'ENCONTRO DE CONTAS',
  ARQUIVO_BANCARIO: 'ARQUIVO BANCÁRIO',
  DINHEIRO: 'DINHEIRO',
  DINHEIRO_LOGISTICA: 'DINHEIRO LOGÍSTICA',
  DEBITO_AUTOMATICO: 'DÉBITO AUTOMÁTICO',
};

export const UnifiedFilters = ({
  filters,
  onFiltersChange,
  onClear,
  moduleKey = 'default',
  showQuickFilters = true,
  showSearch = true,
  showAdvanced = true,
  contextualFilters = [],
  className = '',
}: UnifiedFiltersProps) => {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [localFilters, setLocalFilters] = useState<UnifiedFiltersType>(filters);

  // Sincronizar filtros locais quando props mudarem
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const updateFilter = (key: keyof UnifiedFiltersType, value: any) => {
    const updated = { ...localFilters, [key]: value };
    setLocalFilters(updated);
    onFiltersChange(updated);
  };

  const clearFilter = (key: keyof UnifiedFiltersType) => {
    const updated = { ...localFilters };
    delete updated[key];
    setLocalFilters(updated);
    onFiltersChange(updated);
  };

  const hasActiveFilters = 
    localFilters.statusFilter && localFilters.statusFilter !== 'all' ||
    localFilters.requestTypeFilter && localFilters.requestTypeFilter !== 'all' ||
    localFilters.paymentMethodFilter && localFilters.paymentMethodFilter !== 'all' ||
    localFilters.search ||
    localFilters.costCenter ||
    localFilters.supplierName ||
    localFilters.dueStart ||
    localFilters.dueEnd ||
    localFilters.createdStart ||
    localFilters.createdEnd ||
    localFilters.amountMin !== undefined ||
    localFilters.amountMax !== undefined ||
    contextualFilters.some(cf => localFilters[cf.key as keyof UnifiedFiltersType]);

  const handleClearAll = () => {
    const cleared: UnifiedFiltersType = {
      statusFilter: 'all',
      requestTypeFilter: 'all',
      paymentMethodFilter: 'all',
    };
    setLocalFilters(cleared);
    onFiltersChange(cleared);
    onClear?.();
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Barra de Busca */}
      {showSearch && (
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <SearchBar
              value={localFilters.search || ''}
              onChange={(value) => updateFilter('search', value || undefined)}
              placeholder="Buscar por fornecedor, CNPJ, descrição, centro de custo..."
              onClear={() => clearFilter('search')}
            />
          </div>
        </div>
      )}

      {/* Filtros Rápidos */}
      {showQuickFilters && (
        <div className="flex flex-wrap items-center gap-2">
          {/* Status */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-japhub-gray-medium">Status:</span>
            <div className="flex gap-1">
              {(['all', 'pending', 'completed', 'rejected'] as const).map((status) => {
                const isActive = localFilters.statusFilter === status;
                const labels = {
                  all: 'Todas',
                  pending: 'Pendentes',
                  completed: 'Concluídas',
                  rejected: 'Reprovadas',
                };
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => updateFilter('statusFilter', status)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
                      isActive
                        ? 'bg-japhub-gray-dark text-white'
                        : 'bg-white border border-neutral-200 text-japhub-text hover:bg-japhub-gray-light'
                    }`}
                  >
                    {labels[status]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tipo de Solicitação */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-japhub-gray-medium">Tipo:</span>
            <div className="flex gap-1">
              {(['all', 'INTERNAL', 'SUPPLIER', 'BILLS'] as const).map((type) => {
                const isActive = localFilters.requestTypeFilter === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => updateFilter('requestTypeFilter', type)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
                      isActive
                        ? 'bg-japhub-gray-dark text-white'
                        : 'bg-white border border-neutral-200 text-japhub-text hover:bg-japhub-gray-light'
                    }`}
                  >
                    {type === 'all' ? 'Todos' : REQUEST_TYPE_LABELS[type]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Método de Pagamento */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-japhub-gray-medium">Método:</span>
            <div className="flex gap-1">
              {(['all', 'PIX', 'BOLETO', 'TRANSFER'] as const).map((method) => {
                const isActive = localFilters.paymentMethodFilter === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => updateFilter('paymentMethodFilter', method)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
                      isActive
                        ? 'bg-japhub-gray-dark text-white'
                        : 'bg-white border border-neutral-200 text-japhub-text hover:bg-japhub-gray-light'
                    }`}
                  >
                    {method === 'all' ? 'Todos' : PAYMENT_METHOD_LABELS[method as PaymentMethod]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filtros Contextuais */}
          {contextualFilters.map((cf) => {
            const value = localFilters[cf.key as keyof UnifiedFiltersType] as string | undefined;
            return (
              <div key={cf.key} className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-japhub-gray-medium">{cf.label}:</span>
                <select
                  value={value || 'all'}
                  onChange={(e) => updateFilter(cf.key as keyof UnifiedFiltersType, e.target.value === 'all' ? undefined : e.target.value)}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg border border-neutral-200 bg-white text-japhub-text hover:bg-japhub-gray-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                >
                  <option value="all">Todos</option>
                  {cf.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}

          {/* Botão Filtros Avançados */}
          {showAdvanced && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAdvancedOpen(true)}
              className="ml-auto"
            >
              <Filter className="h-3.5 w-3.5" />
              Filtros Avançados
              {hasActiveFilters && (
                <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold bg-info-500 text-white rounded-full">
                  !
                </span>
              )}
            </Button>
          )}

          {/* Botão Limpar */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
            >
              <X className="h-3.5 w-3.5" />
              Limpar
            </Button>
          )}
        </div>
      )}

      {/* Chips de Filtros Ativos */}
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-2">
          {localFilters.statusFilter && localFilters.statusFilter !== 'all' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-info-100 px-2 py-1 text-xs text-info-700">
              Status: {localFilters.statusFilter === 'pending' ? 'Pendentes' : localFilters.statusFilter === 'completed' ? 'Concluídas' : 'Reprovadas'}
              <button
                type="button"
                onClick={() => clearFilter('statusFilter')}
                className="hover:text-info-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {localFilters.requestTypeFilter && localFilters.requestTypeFilter !== 'all' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-info-100 px-2 py-1 text-xs text-info-700">
              Tipo: {REQUEST_TYPE_LABELS[localFilters.requestTypeFilter]}
              <button
                type="button"
                onClick={() => clearFilter('requestTypeFilter')}
                className="hover:text-info-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {localFilters.paymentMethodFilter && localFilters.paymentMethodFilter !== 'all' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-info-100 px-2 py-1 text-xs text-info-700">
              Método: {PAYMENT_METHOD_LABELS[localFilters.paymentMethodFilter]}
              <button
                type="button"
                onClick={() => clearFilter('paymentMethodFilter')}
                className="hover:text-info-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {localFilters.supplierName && (
            <span className="inline-flex items-center gap-1 rounded-full bg-info-100 px-2 py-1 text-xs text-info-700">
              Fornecedor: {localFilters.supplierName}
              <button
                type="button"
                onClick={() => clearFilter('supplierName')}
                className="hover:text-info-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {localFilters.costCenter && (
            <span className="inline-flex items-center gap-1 rounded-full bg-info-100 px-2 py-1 text-xs text-info-700">
              Centro: {localFilters.costCenter}
              <button
                type="button"
                onClick={() => clearFilter('costCenter')}
                className="hover:text-info-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {(localFilters.amountMin !== undefined || localFilters.amountMax !== undefined) && (
            <span className="inline-flex items-center gap-1 rounded-full bg-info-100 px-2 py-1 text-xs text-info-700">
              Valor: R$ {localFilters.amountMin?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}
              {' - '}
              R$ {localFilters.amountMax?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '∞'}
              <button
                type="button"
                onClick={() => {
                  clearFilter('amountMin');
                  clearFilter('amountMax');
                }}
                className="hover:text-info-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>
      )}

      {/* Drawer de Filtros Avançados */}
      {showAdvanced && (
        <Drawer
          isOpen={isAdvancedOpen}
          onClose={() => setIsAdvancedOpen(false)}
          title="Filtros Avançados"
          size="md"
          side="right"
          footer={
            <div className="flex items-center justify-between gap-2">
              <Button variant="ghost" onClick={handleClearAll} disabled={!hasActiveFilters} size="sm">
                Limpar todos
              </Button>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setIsAdvancedOpen(false)} size="sm">
                  Fechar
                </Button>
              </div>
            </div>
          }
        >
          <div className="space-y-6">
            {/* Período de Vencimento */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-japhub-text">
                <Calendar className="h-4 w-4" />
                Período de Vencimento
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm">
                  Data inicial
                  <input
                    type="date"
                    value={localFilters.dueStart || ''}
                    onChange={(e) => updateFilter('dueStart', e.target.value || undefined)}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Data final
                  <input
                    type="date"
                    value={localFilters.dueEnd || ''}
                    onChange={(e) => updateFilter('dueEnd', e.target.value || undefined)}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                </label>
              </div>
            </div>

            {/* Período de Criação */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-japhub-text">
                <Calendar className="h-4 w-4" />
                Período de Criação
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm">
                  Data inicial
                  <input
                    type="date"
                    value={localFilters.createdStart || ''}
                    onChange={(e) => updateFilter('createdStart', e.target.value || undefined)}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Data final
                  <input
                    type="date"
                    value={localFilters.createdEnd || ''}
                    onChange={(e) => updateFilter('createdEnd', e.target.value || undefined)}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                </label>
              </div>
            </div>

            {/* Período de Pagamento */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-japhub-text">
                <Calendar className="h-4 w-4" />
                Período de Pagamento
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm">
                  Data inicial
                  <input
                    type="date"
                    value={localFilters.paidStart || ''}
                    onChange={(e) => updateFilter('paidStart', e.target.value || undefined)}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Data final
                  <input
                    type="date"
                    value={localFilters.paidEnd || ''}
                    onChange={(e) => updateFilter('paidEnd', e.target.value || undefined)}
                    min={localFilters.paidStart || undefined}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                </label>
              </div>
            </div>

            {/* Faixa de Valor */}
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
                    onChange={(value) => updateFilter('amountMin', value)}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                    placeholder="0,00"
                    min={0}
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Valor máximo (R$)
                  <CurrencyInput
                    value={localFilters.amountMax}
                    onChange={(value) => updateFilter('amountMax', value)}
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                    placeholder="0,00"
                    min={0}
                  />
                </label>
              </div>
            </div>

            {/* Centro de Custo */}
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
                  onChange={(e) => updateFilter('costCenter', e.target.value || undefined)}
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  placeholder="Ex: TI-INFRA, MKT-CAMPANHAS"
                />
              </label>
            </div>

            {/* Fornecedor */}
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
                  onChange={(e) => updateFilter('supplierName', e.target.value || undefined)}
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  placeholder="Razão social"
                />
              </label>
            </div>
          </div>
        </Drawer>
      )}
    </div>
  );
};
