import { X } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { ListPaymentRequestsQuery } from '../../services/types';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ActiveFiltersChipsProps {
  filters: Partial<ListPaymentRequestsQuery>;
  onRemoveFilter: (key: keyof ListPaymentRequestsQuery) => void;
  onClearAll: () => void;
}

type ChipEntry = { key: keyof ListPaymentRequestsQuery; label: string };

/** Usado para decidir se a faixa de chips (card) deve ser renderizada. */
export function collectActivePaymentRequestFilterChips(
  filters: Partial<ListPaymentRequestsQuery>
): ChipEntry[] {
  const activeFilters: ChipEntry[] = [];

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

  return activeFilters;
}

export const ActiveFiltersChips = ({ filters, onRemoveFilter, onClearAll }: ActiveFiltersChipsProps) => {
  const activeFilters = collectActivePaymentRequestFilterChips(filters);

  if (activeFilters.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {activeFilters.map((filter) => (
        <span
          key={filter.key}
          className={clsx(
            'inline-flex items-center gap-1 rounded-lg border border-japhub-gray-light bg-japhub-gray-light px-2.5 py-1 text-xs',
            DesignTokens.japhub.text.primary,
          )}
        >
          <span className="truncate max-w-[220px]">{filter.label}</span>
          <button
            type="button"
            onClick={() => onRemoveFilter(filter.key)}
            className="shrink-0 rounded-lg p-0.5 text-japhub-gray-medium hover:bg-japhub-gray-medium/25/80 hover:text-japhub-text"
            aria-label="Remover filtro"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      {activeFilters.length > 1 && (
        <button
          type="button"
          onClick={onClearAll}
          className={clsx(DesignTokens.typography.bodySmall, 'font-semibold text-japhub-gray-dark hover:underline')}
        >
          Limpar todos
        </button>
      )}
    </div>
  );
};
