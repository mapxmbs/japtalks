import { useState } from 'react';
import clsx from 'clsx';
import {
  Filter,
  LayoutGrid,
  Download,
  PlusCircle,
  FileSpreadsheet,
  List,
} from 'lucide-react';
import { PageToolbar, DesignTokens } from '@japhub/shared';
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
  /** Navegação para a visão em cards (mesmo padrão da barra em Solicitações). */
  onNavigateToCards: () => void;
  /** Nova solicitação — ex.: navegar para `/jappay/requests` ou abrir modal. */
  onNewRequest: () => void;
  statusCounts?: Record<StatusFilterKey, number>;
  selectedCount?: number;
}

const STATUS_TABS: { id: StatusFilterKey; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'pending', label: 'Pendentes' },
  { id: 'completed', label: 'Concluídas' },
  { id: 'rejected', label: 'Reprovadas' },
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
  onNavigateToCards,
  onNewRequest,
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
      <PageToolbar
        filters={STATUS_TABS.map((t) => ({
          id: t.id,
          label:
            statusCounts !== undefined
              ? `${t.label} ${statusCounts[t.id] ?? 0}`
              : t.label,
        }))}
        activeFilter={statusFilter}
        onFilterChange={(id) => onStatusFilterChange(id as StatusFilterKey)}
        onSearchChange={onSearchChange}
        searchValue={searchTerm}
        searchPlaceholder="Buscar por ID, solicitante, fornecedor..."
        rightActions={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onNavigateToCards}
              className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
              title="Visão em cards"
              aria-label="Visão em cards"
            >
              <List className="w-4 h-4 flex-shrink-0 text-japhub-gray-medium" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => setShowAdvancedFilters(true)}
              className={clsx(
                DesignTokens.projectTab.pill,
                hasActiveFilters ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive
              )}
              title="Filtros avançados"
            >
              <Filter
                className={clsx(
                  'w-4 h-4 flex-shrink-0',
                  hasActiveFilters ? 'text-white' : 'text-japhub-gray-medium'
                )}
                strokeWidth={2}
              />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowExportMenu(!showExportMenu)}
                className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
                title="Exportar dados"
              >
                <Download className="w-4 h-4 flex-shrink-0 text-japhub-gray-medium" strokeWidth={2} />
              </button>

              {showExportMenu && (
                <>
                  <div
                    className="fixed inset-0 z-[115]"
                    onClick={() => setShowExportMenu(false)}
                  />
                  <div className="absolute right-0 top-full z-[120] mt-1 w-52 rounded-xl border border-japhub-gray-light bg-white py-1 shadow-card-hover">
                    <div className="border-b border-japhub-gray-light px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">
                      Exportar
                    </div>
                    {selectedCount > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onExport('excel', 'selected');
                            setShowExportMenu(false);
                          }}
                          className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs text-japhub-text hover:bg-japhub-gray-light"
                        >
                          <span>Excel (Selecionados)</span>
                          <span className="text-xs text-japhub-gray-medium">({selectedCount})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onExport('csv', 'selected');
                            setShowExportMenu(false);
                          }}
                          className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs text-japhub-text hover:bg-japhub-gray-light"
                        >
                          <span>CSV (Selecionados)</span>
                          <span className="text-xs text-japhub-gray-medium">({selectedCount})</span>
                        </button>
                        <div className="my-1 border-t border-japhub-gray-light" />
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onExport('excel', 'current');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-3 py-1.5 text-left text-xs text-japhub-text hover:bg-japhub-gray-light"
                    >
                      Excel (Página atual)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onExport('csv', 'current');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-3 py-1.5 text-left text-xs text-japhub-text hover:bg-japhub-gray-light"
                    >
                      CSV (Página atual)
                    </button>
                    <div className="my-1 border-t border-japhub-gray-light" />
                    <button
                      type="button"
                      onClick={() => {
                        onExport('excel', 'all');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-3 py-1.5 text-left text-xs font-medium text-japhub-text hover:bg-japhub-gray-light"
                    >
                      Excel (Todos os resultados)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onExport('csv', 'all');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-3 py-1.5 text-left text-xs font-medium text-japhub-text hover:bg-japhub-gray-light"
                    >
                      CSV (Todos os resultados)
                    </button>
                  </div>
                </>
              )}
            </div>
            {onGenerateReport && (
              <button
                type="button"
                onClick={onGenerateReport}
                className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
                title="Gerar relatório"
              >
                <FileSpreadsheet className="w-4 h-4 flex-shrink-0 text-japhub-gray-medium" strokeWidth={2} />
              </button>
            )}
            <button
              type="button"
              onClick={onColumnConfig}
              className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
              title="Colunas"
              aria-label="Configurar colunas"
            >
              <LayoutGrid className="w-4 h-4 flex-shrink-0 text-japhub-gray-medium" strokeWidth={2} />
            </button>
            {canCreate && (
              <button
                type="button"
                onClick={onNewRequest}
                className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
                title="Nova solicitação"
              >
                <PlusCircle className="w-4 h-4 flex-shrink-0 text-japhub-gray-medium" strokeWidth={2} />
                <span className="hidden sm:inline">Nova</span>
              </button>
            )}
          </div>
        }
      />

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
