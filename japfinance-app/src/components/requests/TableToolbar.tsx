import { useState } from 'react';
import { Search, Filter, LayoutGrid, Download, Plus, MoreVertical } from 'lucide-react';
import { Button } from '../ui/Button';
import { SearchBar } from '../ui/SearchBar';
import { FilterTabs, FilterTab } from '../ui/FilterTabs';
import { AdvancedFilters } from '../filters/AdvancedFilters';
import { ListPaymentRequestsQuery, PaymentRequestType } from '../../services/types';

type StatusFilterKey = 'all' | 'pending' | 'scheduled' | 'paid' | 'rejected';
type TypeFilterKey = 'all' | PaymentRequestType;

interface TableToolbarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilterKey;
  onStatusFilterChange: (filter: StatusFilterKey) => void;
  typeFilter: TypeFilterKey;
  onTypeFilterChange: (filter: TypeFilterKey) => void;
  advancedFilters: Partial<ListPaymentRequestsQuery>;
  onAdvancedFiltersChange: (filters: Partial<ListPaymentRequestsQuery>) => void;
  onExport: (format: 'excel' | 'csv') => void;
  onColumnConfig: () => void;
  canCreate: boolean;
}

const STATUS_TABS: FilterTab[] = [
  { id: 'all', label: 'Todas' },
  { id: 'pending', label: 'Pendentes', variant: 'info' },
  { id: 'scheduled', label: 'Programadas', variant: 'warning' },
  { id: 'paid', label: 'Pagas', variant: 'success' },
  { id: 'rejected', label: 'Reprovadas', variant: 'danger' },
];

const TYPE_TABS: FilterTab[] = [
  { id: 'all', label: 'Todos' },
  { id: 'INTERNAL', label: 'Internos' },
  { id: 'SUPPLIER', label: 'Fornecedores' },
  { id: 'BILLS', label: 'Contas' },
];

export const TableToolbar = ({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  typeFilter,
  onTypeFilterChange,
  advancedFilters,
  onAdvancedFiltersChange,
  onExport,
  onColumnConfig,
  canCreate,
}: TableToolbarProps) => {
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const hasActiveFilters = 
    advancedFilters.dueStart || 
    advancedFilters.dueEnd || 
    advancedFilters.createdStart || 
    advancedFilters.createdEnd || 
    advancedFilters.amountMin !== undefined || 
    advancedFilters.amountMax !== undefined ||
    advancedFilters.supplierName ||
    advancedFilters.costCenter;

  return (
    <>
      <div className="mb-4 space-y-4">
        {/* Busca e ações principais */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex-1">
            <SearchBar
              value={searchTerm}
              onChange={onSearchChange}
              placeholder="Buscar por ID, solicitante, fornecedor, descrição..."
            />
          </div>

          <div className="flex items-center gap-2">
            {canCreate && (
              <Button variant="primary" size="md">
                <Plus className="mr-2 h-4 w-4" />
                Nova Solicitação
              </Button>
            )}

            <Button
              variant={hasActiveFilters ? 'primary' : 'secondary'}
              size="md"
              onClick={() => setShowAdvancedFilters(true)}
            >
              <Filter className="mr-2 h-4 w-4" />
              Filtros Avançados
              {hasActiveFilters && (
                <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-japhub-gray-dark">
                  Ativo
                </span>
              )}
            </Button>

            <div className="relative">
              <Button
                variant="secondary"
                size="md"
                onClick={() => setShowExportMenu(!showExportMenu)}
              >
                <Download className="mr-2 h-4 w-4" />
                Exportar
              </Button>

              {showExportMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowExportMenu(false)}
                  />
                  <div className="absolute right-0 top-full z-20 mt-2 w-48 rounded-lg border border-neutral-200 bg-white shadow-lg">
                    <button
                      onClick={() => {
                        onExport('excel');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-japhub-gray-dark hover:bg-japhub-gray-light"
                    >
                      Exportar para Excel
                    </button>
                    <button
                      onClick={() => {
                        onExport('csv');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-japhub-gray-dark hover:bg-japhub-gray-light"
                    >
                      Exportar para CSV
                    </button>
                  </div>
                </>
              )}
            </div>

            <Button
              variant="secondary"
              size="md"
              onClick={onColumnConfig}
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Filtros rápidos */}
        <div className="flex flex-col gap-4 md:flex-row">
          <div className="flex-1">
            <FilterTabs
              tabs={STATUS_TABS}
              activeTab={statusFilter}
              onChange={(id) => onStatusFilterChange(id as StatusFilterKey)}
            />
          </div>
          <div className="flex-1">
            <FilterTabs
              tabs={TYPE_TABS}
              activeTab={typeFilter}
              onChange={(id) => onTypeFilterChange(id as TypeFilterKey)}
            />
          </div>
        </div>
      </div>

      {showAdvancedFilters && (
        <AdvancedFilters
          filters={advancedFilters}
          onApply={(filters) => {
            onAdvancedFiltersChange(filters);
            setShowAdvancedFilters(false);
          }}
          onClear={() => {
            onAdvancedFiltersChange({});
            setShowAdvancedFilters(false);
          }}
        />
      )}
    </>
  );
};





