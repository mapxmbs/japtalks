import { useState } from 'react';
import { Search, Filter, LayoutGrid, Download, Plus, MoreVertical, FileText } from 'lucide-react';
import { Button } from '../ui/Button';
import { SearchBar } from '../ui/SearchBar';
import { FilterTabs, FilterTab } from '../ui/FilterTabs';
import { AdvancedFilters } from '../filters/AdvancedFilters';
import { ListPaymentRequestsQuery } from '../../services/types';

type StatusFilterKey = 'all' | 'pending' | 'completed' | 'rejected';

interface TableToolbarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilterKey;
  onStatusFilterChange: (filter: StatusFilterKey) => void;
  advancedFilters: Partial<ListPaymentRequestsQuery>;
  onAdvancedFiltersChange: (filters: Partial<ListPaymentRequestsQuery>) => void;
  onExport: (format: 'excel' | 'csv', scope?: 'selected' | 'current' | 'all') => void;
  onGenerateReport?: () => void;
  onColumnConfig: () => void;
  canCreate: boolean;
  recentSearches?: string[];
  resultCount?: number;
  statusCounts?: Record<StatusFilterKey, number>;
  selectedCount?: number;
}

const STATUS_TABS: FilterTab[] = [
  { id: 'all', label: 'Todas' },
  { id: 'pending', label: 'Pendentes', variant: 'info' },
  { id: 'completed', label: 'Concluídas', variant: 'success' },
  { id: 'rejected', label: 'Reprovadas', variant: 'danger' },
];


export const TableToolbar = ({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  advancedFilters,
  onAdvancedFiltersChange,
  onExport,
  onGenerateReport,
  onColumnConfig,
  canCreate,
  recentSearches = [],
  resultCount,
  statusCounts,
  selectedCount = 0,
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
      <div className="space-y-2">
        {/* Busca e ações principais - compacto */}
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <SearchBar
              value={searchTerm}
              onChange={onSearchChange}
              placeholder="Buscar por ID, solicitante, fornecedor..."
              recentSearches={recentSearches}
              resultCount={resultCount}
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {canCreate && (
              <Button variant="primary" size="sm" className="h-8">
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Nova
              </Button>
            )}

            <Button
              variant={hasActiveFilters ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setShowAdvancedFilters(true)}
              className="h-8"
            >
              <Filter className="mr-1.5 h-3.5 w-3.5" />
              Filtros
              {hasActiveFilters && (
                <span className="ml-1.5 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold text-japhub-gray-dark">
                  Ativo
                </span>
              )}
            </Button>

            <div className="relative">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="h-8"
                title="Exportar dados"
              >
                <Download className="h-3.5 w-3.5" />
              </Button>

              {showExportMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowExportMenu(false)}
                  />
                  <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-lg border border-neutral-200 bg-white shadow-lg py-1">
                    <div className="px-3 py-1.5 text-[10px] font-semibold text-japhub-gray-medium uppercase border-b border-neutral-100">
                      Exportar
                    </div>
                    {selectedCount > 0 && (
                      <>
                        <button
                          onClick={() => {
                            onExport('excel', 'selected');
                            setShowExportMenu(false);
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs text-japhub-gray-dark hover:bg-japhub-gray-light flex items-center justify-between"
                        >
                          <span>Excel (Selecionados)</span>
                          <span className="text-[10px] text-japhub-gray-medium">({selectedCount})</span>
                        </button>
                        <button
                          onClick={() => {
                            onExport('csv', 'selected');
                            setShowExportMenu(false);
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs text-japhub-gray-dark hover:bg-japhub-gray-light flex items-center justify-between"
                        >
                          <span>CSV (Selecionados)</span>
                          <span className="text-[10px] text-japhub-gray-medium">({selectedCount})</span>
                        </button>
                        <div className="border-t border-neutral-100 my-1" />
                      </>
                    )}
                    <button
                      onClick={() => {
                        onExport('excel', 'current');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-3 py-1.5 text-left text-xs text-japhub-gray-dark hover:bg-japhub-gray-light"
                    >
                      Excel (Página atual)
                    </button>
                    <button
                      onClick={() => {
                        onExport('csv', 'current');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-3 py-1.5 text-left text-xs text-japhub-gray-dark hover:bg-japhub-gray-light"
                    >
                      CSV (Página atual)
                    </button>
                    <div className="border-t border-neutral-100 my-1" />
                    <button
                      onClick={() => {
                        onExport('excel', 'all');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-3 py-1.5 text-left text-xs text-japhub-gray-dark hover:bg-japhub-gray-light font-medium"
                    >
                      Excel (Todos os resultados)
                    </button>
                    <button
                      onClick={() => {
                        onExport('csv', 'all');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-3 py-1.5 text-left text-xs text-japhub-gray-dark hover:bg-japhub-gray-light font-medium"
                    >
                      CSV (Todos os resultados)
                    </button>
                    {onGenerateReport && (
                      <>
                        <div className="border-t border-neutral-100 my-1" />
                        <button
                          onClick={() => {
                            onGenerateReport();
                            setShowExportMenu(false);
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs text-japhub-gray-dark hover:bg-japhub-gray-light flex items-center gap-2 font-medium"
                        >
                          <FileText className="h-3.5 w-3.5 text-info-600" />
                          <span>Gerar Relatório</span>
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>

            {onGenerateReport && (
              <Button
                variant="info"
                size="sm"
                onClick={onGenerateReport}
                className="h-8"
                title="Gerar relatório"
              >
                <FileText className="mr-1.5 h-3.5 w-3.5" />
                Relatório
              </Button>
            )}

            <Button
              variant="secondary"
              size="sm"
              onClick={onColumnConfig}
              className="h-8 w-8 p-0"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Filtros rápidos - compacto */}
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <FilterTabs
              tabs={STATUS_TABS.map((tab) => ({
                ...tab,
                count: statusCounts?.[tab.id as StatusFilterKey],
              }))}
              activeTab={statusFilter}
              onChange={(id) => onStatusFilterChange(id as StatusFilterKey)}
            />
          </div>
        </div>
      </div>

      <AdvancedFilters
        filters={advancedFilters}
        isOpen={showAdvancedFilters}
        onClose={() => setShowAdvancedFilters(false)}
        onApply={(filters) => {
          onAdvancedFiltersChange(filters);
          setShowAdvancedFilters(false);
        }}
        onClear={() => {
          onAdvancedFiltersChange({});
        }}
      />
    </>
  );
};





