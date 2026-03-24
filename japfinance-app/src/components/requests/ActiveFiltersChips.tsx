import { X } from 'lucide-react';
import { ListPaymentRequestsQuery } from '../../services/types';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ActiveFiltersChipsProps {
  filters: Partial<ListPaymentRequestsQuery>;
  onRemoveFilter: (key: keyof ListPaymentRequestsQuery) => void;
  onClearAll: () => void;
}

export const ActiveFiltersChips = ({ filters, onRemoveFilter, onClearAll }: ActiveFiltersChipsProps) => {
  const activeFilters: Array<{ key: keyof ListPaymentRequestsQuery; label: string }> = [];

  if (filters.dueStart && filters.dueEnd) {
    activeFilters.push({
      key: 'dueStart',
      label: `Vencimento: ${format(new Date(filters.dueStart), 'dd/MM/yyyy', { locale: ptBR })} - ${format(new Date(filters.dueEnd), 'dd/MM/yyyy', { locale: ptBR })}`,
    });
  } else if (filters.dueStart) {
    activeFilters.push({
      key: 'dueStart',
      label: `Vencimento a partir de: ${format(new Date(filters.dueStart), 'dd/MM/yyyy', { locale: ptBR })}`,
    });
  } else if (filters.dueEnd) {
    activeFilters.push({
      key: 'dueEnd',
      label: `Vencimento até: ${format(new Date(filters.dueEnd), 'dd/MM/yyyy', { locale: ptBR })}`,
    });
  }

  if (filters.createdStart && filters.createdEnd) {
    activeFilters.push({
      key: 'createdStart',
      label: `Criação: ${format(new Date(filters.createdStart), 'dd/MM/yyyy', { locale: ptBR })} - ${format(new Date(filters.createdEnd), 'dd/MM/yyyy', { locale: ptBR })}`,
    });
  } else if (filters.createdStart) {
    activeFilters.push({
      key: 'createdStart',
      label: `Criado a partir de: ${format(new Date(filters.createdStart), 'dd/MM/yyyy', { locale: ptBR })}`,
    });
  } else if (filters.createdEnd) {
    activeFilters.push({
      key: 'createdEnd',
      label: `Criado até: ${format(new Date(filters.createdEnd), 'dd/MM/yyyy', { locale: ptBR })}`,
    });
  }

  if (filters.paidStart && filters.paidEnd) {
    activeFilters.push({
      key: 'paidStart',
      label: `Pagamento: ${format(new Date(filters.paidStart), 'dd/MM/yyyy', { locale: ptBR })} - ${format(new Date(filters.paidEnd), 'dd/MM/yyyy', { locale: ptBR })}`,
    });
  } else if (filters.paidStart) {
    activeFilters.push({
      key: 'paidStart',
      label: `Pago a partir de: ${format(new Date(filters.paidStart), 'dd/MM/yyyy', { locale: ptBR })}`,
    });
  } else if (filters.paidEnd) {
    activeFilters.push({
      key: 'paidEnd',
      label: `Pago até: ${format(new Date(filters.paidEnd), 'dd/MM/yyyy', { locale: ptBR })}`,
    });
  }

  if (filters.amountMin !== undefined) {
    activeFilters.push({
      key: 'amountMin',
      label: `Valor mínimo: R$ ${filters.amountMin.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
    });
  }

  if (filters.amountMax !== undefined) {
    activeFilters.push({
      key: 'amountMax',
      label: `Valor máximo: R$ ${filters.amountMax.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
    });
  }

  if (filters.supplierName) {
    activeFilters.push({
      key: 'supplierName',
      label: `Fornecedor: ${filters.supplierName}`,
    });
  }

  if (filters.costCenter) {
    activeFilters.push({
      key: 'costCenter',
      label: `Centro de custo: ${filters.costCenter}`,
    });
  }

  if (activeFilters.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {activeFilters.map((filter) => (
        <span
          key={filter.key}
          className="inline-flex items-center gap-1 rounded-full border border-info-200 bg-info-50 px-2 py-0.5 text-xs text-info-900"
        >
          <span className="truncate max-w-[200px]">{filter.label}</span>
          <button
            onClick={() => onRemoveFilter(filter.key)}
            className="text-info-700 hover:text-info-900 shrink-0"
            aria-label="Remover filtro"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      {activeFilters.length > 1 && (
        <button
          onClick={onClearAll}
          className="text-xs font-semibold text-info-700 hover:text-info-900"
        >
          Limpar todos
        </button>
      )}
    </div>
  );
};







