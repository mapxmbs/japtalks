import { useState, useEffect, useCallback } from 'react';
import { X, ChevronDown } from 'lucide-react';
import { DashboardFilters as DashboardFiltersType } from '../../services/types';
import { PaymentRequestType, PaymentRequestStatus } from '../../services/types';
import { costCentersApi } from '../../services/japFinanceApi';
import { getStatusStyle } from '../../utils/status';
import { DateRangeFilter, PeriodOption, DateRange, getPeriodDates } from '../filters/DateRangeFilter';
import { DesignTokens } from '@japhub/shared';
import clsx from 'clsx';

interface DashboardFiltersProps {
  filters: DashboardFiltersType;
  onFiltersChange: (filters: DashboardFiltersType) => void;
  onClear: () => void;
  canViewAllCostCenters?: boolean;
  departmentIds?: string[];
  // Props para filtro de período
  selectedPeriod: PeriodOption;
  dateRange: DateRange;
  onPeriodChange: (period: PeriodOption) => void;
  onDateRangeChange: (range: DateRange) => void;
}

const REQUEST_TYPE_LABELS: Record<PaymentRequestType, string> = {
  INTERNAL: 'Interno',
  SUPPLIER: 'Fornecedor',
  BILLS: 'Contas',
};

const PERIOD_LABELS: Record<PeriodOption, string> = {
  today: 'Hoje',
  last7days: 'Últimos 7 dias',
  last30days: 'Últimos 30 dias',
  thisMonth: 'Mês atual',
  lastMonth: 'Mês anterior',
  thisQuarter: 'Trimestre atual',
  thisYear: 'Ano atual',
  custom: 'Personalizado',
};

export const DashboardFilters: React.FC<DashboardFiltersProps> = ({
  filters,
  onFiltersChange,
  onClear,
  canViewAllCostCenters = false,
  departmentIds = [],
  selectedPeriod,
  dateRange,
  onPeriodChange,
  onDateRangeChange,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [localFilters, setLocalFilters] = useState<DashboardFiltersType>(filters);

  // Estados para filtros
  const [selectedTypes, setSelectedTypes] = useState<PaymentRequestType[]>(() => {
    if (!filters.requestType) return [];
    return Array.isArray(filters.requestType) ? filters.requestType : [filters.requestType];
  });

  const [selectedStatuses, setSelectedStatuses] = useState<PaymentRequestStatus[]>(() => {
    if (!filters.status) return [];
    return Array.isArray(filters.status) ? filters.status : [filters.status];
  });

  const [selectedCostCenter, setSelectedCostCenter] = useState<string>(filters.costCenter || '');
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>(filters.departmentId || '');
  const [amountMin, setAmountMin] = useState<number | undefined>(filters.amountMin);
  const [amountMax, setAmountMax] = useState<number | undefined>(filters.amountMax);

  // Estados para dados
  const [departments, setDepartments] = useState<Array<{ id: string; name: string }>>([]);
  const [costCenters, setCostCenters] = useState<Array<{ id: string; code: string; description: string }>>([]);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);
  const [isLoadingCostCenters, setIsLoadingCostCenters] = useState(false);

  // Carregar departamentos
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        setIsLoadingDepartments(true);
        const data = await costCentersApi.listDepartments();
        if (Array.isArray(data)) {
          let filtered = data.filter((d: any) => d && d.isActive !== false && d.id && d.name);
          
          // Filtrar por departmentIds se o usuário não pode ver todos
          if (!canViewAllCostCenters && departmentIds.length > 0) {
            filtered = filtered.filter((d: any) => departmentIds.includes(d.id));
          }
          
          setDepartments(filtered.map((d: any) => ({ id: d.id, name: d.name })));
        }
      } catch (error) {
        console.error('Erro ao carregar departamentos:', error);
      } finally {
        setIsLoadingDepartments(false);
      }
    };

    fetchDepartments();
  }, [canViewAllCostCenters, departmentIds]);

  // Carregar centros de custo quando departamento mudar
  useEffect(() => {
    const fetchCostCenters = async () => {
      if (!selectedDepartmentId) {
        setCostCenters([]);
        return;
      }

      try {
        setIsLoadingCostCenters(true);
        const data = await costCentersApi.listCostCenters(selectedDepartmentId);
        if (Array.isArray(data)) {
          setCostCenters(data.map((cc: any) => ({
            id: cc.id,
            code: cc.code,
            description: cc.description || '',
          })));
        }
      } catch (error) {
        console.error('Erro ao carregar centros de custo:', error);
      } finally {
        setIsLoadingCostCenters(false);
      }
    };

    fetchCostCenters();
  }, [selectedDepartmentId]);

  // Sincronizar filtros locais com props
  useEffect(() => {
    setLocalFilters(filters);
    setSelectedTypes(filters.requestType ? (Array.isArray(filters.requestType) ? filters.requestType : [filters.requestType]) : []);
    setSelectedStatuses(filters.status ? (Array.isArray(filters.status) ? filters.status : [filters.status]) : []);
    setSelectedCostCenter(filters.costCenter || '');
    setSelectedDepartmentId(filters.departmentId || '');
    setAmountMin(filters.amountMin);
    setAmountMax(filters.amountMax);
  }, [filters]);

  const hasActiveFilters = 
    selectedTypes.length > 0 ||
    selectedStatuses.length > 0 ||
    selectedCostCenter ||
    selectedDepartmentId ||
    amountMin !== undefined ||
    amountMax !== undefined;

  const handleApply = useCallback(() => {
    const newFilters: DashboardFiltersType = {
      ...localFilters,
      requestType: selectedTypes.length > 0 ? (selectedTypes.length === 1 ? selectedTypes[0] : selectedTypes) : undefined,
      status: selectedStatuses.length > 0 ? (selectedStatuses.length === 1 ? selectedStatuses[0] : selectedStatuses) : undefined,
      costCenter: selectedCostCenter || undefined,
      departmentId: selectedDepartmentId || undefined,
      amountMin,
      amountMax,
    };

    onFiltersChange(newFilters);
    setIsExpanded(false);
  }, [selectedTypes, selectedStatuses, selectedCostCenter, selectedDepartmentId, amountMin, amountMax, localFilters, onFiltersChange]);

  const handleClear = useCallback(() => {
    setSelectedTypes([]);
    setSelectedStatuses([]);
    setSelectedCostCenter('');
    setSelectedDepartmentId('');
    setAmountMin(undefined);
    setAmountMax(undefined);
    onClear();
    setIsExpanded(false);
  }, [onClear]);

  const toggleType = (type: PaymentRequestType) => {
    setSelectedTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  const toggleStatus = (status: PaymentRequestStatus) => {
    setSelectedStatuses(prev =>
      prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]
    );
  };

  const allStatuses: PaymentRequestStatus[] = [
    'SUBMITTED',
    'BUDGET_APPROVED',
    'BUDGET_WARNING',
    'BUDGET_REJECTED',
    'COMPLIANCE_PENDING',
    'COMPLIANCE_APPROVED',
    'COMPLIANCE_REJECTED',
    'AWAITING_SCHEDULING',
    'SCHEDULED',
    'PAID',
    'CLOSED',
    'CANCELED',
  ];

  const hasDateFilters = selectedPeriod !== 'last30days' || dateRange.startDate || dateRange.endDate;
  const hasAnyFilters = hasActiveFilters || hasDateFilters;

  const inputClass = 'w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 disabled:bg-zinc-50 disabled:cursor-not-allowed';

  const chipClass = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-700 text-sm font-medium';

  return (
    <div className="rounded-3xl bg-white shadow-dashboard-container p-5 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <p className={clsx(DesignTokens.typography.sectionSubtitle)}>Filtros</p>
        <div className="flex items-center gap-2">
          {hasAnyFilters && (
            <button
              type="button"
              onClick={() => {
                handleClear();
                onPeriodChange('last30days');
                onDateRangeChange(getPeriodDates('last30days'));
              }}
              className={clsx(DesignTokens.button.ghost, '!text-sm !px-2.5 !py-1.5')}
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} />
              Limpar
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
          >
            <span className="hidden sm:inline">{isExpanded ? 'Ocultar' : 'Mostrar'} filtros</span>
            <ChevronDown className={clsx('h-4 w-4 transition-transform', isExpanded && 'rotate-180')} strokeWidth={2} />
          </button>
        </div>
      </div>

      <DateRangeFilter
        selectedPeriod={selectedPeriod}
        dateRange={dateRange}
        onPeriodChange={onPeriodChange}
        onDateRangeChange={onDateRangeChange}
      />

      {isExpanded && (
        <div className="space-y-4 pt-4 mt-4 border-t border-zinc-100">
          <div>
            <label className={clsx(DesignTokens.typography.label, 'block mb-2')}>Tipo de Solicitação</label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(REQUEST_TYPE_LABELS) as PaymentRequestType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => toggleType(type)}
                  className={clsx(
                    DesignTokens.projectTab.pill,
                    selectedTypes.includes(type) ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive,
                  )}
                >
                  {REQUEST_TYPE_LABELS[type]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={clsx(DesignTokens.typography.label, 'block mb-2')}>Status</label>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {allStatuses.map((status) => {
                const statusStyle = getStatusStyle(status);
                const isSelected = selectedStatuses.includes(status);
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => toggleStatus(status)}
                    className={clsx(
                      DesignTokens.projectTab.pill,
                      isSelected ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive,
                    )}
                  >
                    {statusStyle.label}
                  </button>
                );
              })}
            </div>
          </div>

          {canViewAllCostCenters && (
            <div>
              <label className={clsx(DesignTokens.typography.label, 'block mb-1.5')}>Departamento</label>
              <select
                value={selectedDepartmentId}
                onChange={(e) => {
                  setSelectedDepartmentId(e.target.value);
                  setSelectedCostCenter('');
                }}
                disabled={isLoadingDepartments}
                className={inputClass}
              >
                <option value="">Todos os departamentos</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className={clsx(DesignTokens.typography.label, 'block mb-1.5')}>Centro de Custo</label>
            <select
              value={selectedCostCenter}
              onChange={(e) => setSelectedCostCenter(e.target.value)}
              disabled={isLoadingCostCenters || (!selectedDepartmentId && !canViewAllCostCenters)}
              className={inputClass}
            >
              <option value="">
                {!selectedDepartmentId && !canViewAllCostCenters
                  ? 'Selecione um departamento primeiro'
                  : 'Todos os centros de custo'}
              </option>
              {costCenters.map((cc) => (
                <option key={cc.id} value={cc.code}>
                  {cc.code} - {cc.description}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={clsx(DesignTokens.typography.label, 'block mb-1.5')}>Valor (R$)</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className={clsx(DesignTokens.typography.bodySmall, 'block mb-1')}>Valor mínimo</label>
                <input
                  type="number"
                  value={amountMin || ''}
                  onChange={(e) => setAmountMin(e.target.value ? parseFloat(e.target.value) : undefined)}
                  placeholder="0,00"
                  min="0"
                  step="0.01"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={clsx(DesignTokens.typography.bodySmall, 'block mb-1')}>Valor máximo</label>
                <input
                  type="number"
                  value={amountMax || ''}
                  onChange={(e) => setAmountMax(e.target.value ? parseFloat(e.target.value) : undefined)}
                  placeholder="Sem limite"
                  min="0"
                  step="0.01"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100">
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className={clsx(DesignTokens.button.secondary, '!text-sm')}
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleApply}
              className={clsx(DesignTokens.button.primary, '!text-sm')}
            >
              Aplicar Filtros
            </button>
          </div>
        </div>
      )}

      {hasAnyFilters && !isExpanded && (
        <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-zinc-100">
          {hasDateFilters && (
            <span className={chipClass}>
              Período: {selectedPeriod === 'custom' && dateRange.startDate && dateRange.endDate
                ? `${new Date(dateRange.startDate).toLocaleDateString('pt-BR')} - ${new Date(dateRange.endDate).toLocaleDateString('pt-BR')}`
                : PERIOD_LABELS[selectedPeriod]}
              <button
                type="button"
                onClick={() => {
                  onPeriodChange('last30days');
                  onDateRangeChange(getPeriodDates('last30days'));
                }}
                className="hover:text-zinc-900 focus:outline-none rounded p-0.5"
                aria-label="Remover filtro de período"
              >
                <X className="h-3 w-3" strokeWidth={2} />
              </button>
            </span>
          )}
          {selectedTypes.length > 0 && (
            <span className={chipClass}>
              Tipo: {selectedTypes.map(t => REQUEST_TYPE_LABELS[t]).join(', ')}
              <button type="button" onClick={() => { setSelectedTypes([]); handleApply(); }} className="hover:text-zinc-900 focus:outline-none rounded p-0.5">
                <X className="h-3 w-3" strokeWidth={2} />
              </button>
            </span>
          )}
          {selectedStatuses.length > 0 && (
            <span className={chipClass}>
              Status: {selectedStatuses.length} selecionado{selectedStatuses.length > 1 ? 's' : ''}
              <button type="button" onClick={() => { setSelectedStatuses([]); handleApply(); }} className="hover:text-zinc-900 focus:outline-none rounded p-0.5">
                <X className="h-3 w-3" strokeWidth={2} />
              </button>
            </span>
          )}
          {selectedCostCenter && (
            <span className={chipClass}>
              Centro: {selectedCostCenter}
              <button type="button" onClick={() => { setSelectedCostCenter(''); handleApply(); }} className="hover:text-zinc-900 focus:outline-none rounded p-0.5">
                <X className="h-3 w-3" strokeWidth={2} />
              </button>
            </span>
          )}
          {(amountMin !== undefined || amountMax !== undefined) && (
            <span className={chipClass}>
              Valor: {amountMin !== undefined ? `R$ ${amountMin.toFixed(2)}` : '0'} - {amountMax !== undefined ? `R$ ${amountMax.toFixed(2)}` : '∞'}
              <button type="button" onClick={() => { setAmountMin(undefined); setAmountMax(undefined); handleApply(); }} className="hover:text-zinc-900 focus:outline-none rounded p-0.5">
                <X className="h-3 w-3" strokeWidth={2} />
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  );
};

