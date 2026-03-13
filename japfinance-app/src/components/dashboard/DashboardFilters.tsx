import { useState, useEffect, useCallback } from 'react';
import { Filter, X, ChevronDown } from 'lucide-react';
import { Button } from '../ui/Button';
import { DashboardFilters as DashboardFiltersType } from '../../services/types';
import { PaymentRequestType, PaymentRequestStatus } from '../../services/types';
import { costCentersApi } from '../../services/japFinanceApi';
import { getStatusStyle } from '../../utils/status';
import { DateRangeFilter, PeriodOption, DateRange, getPeriodDates } from '../filters/DateRangeFilter';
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

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-info-500 p-2 text-white">
            <Filter className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-lg text-japhub-black">Filtros</h3>
            <p className="text-sm text-japhub-gray-medium">Filtre as métricas por período e critérios específicos</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {hasAnyFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                handleClear();
                onPeriodChange('last30days');
                const defaultDates = getPeriodDates('last30days');
                onDateRangeChange(defaultDates);
              }}
              className="text-sm"
            >
              <X className="h-4 w-4 mr-1" />
              Limpar todos
            </Button>
          )}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 text-sm font-medium text-japhub-black hover:bg-neutral-50 transition-colors"
          >
            <span>{isExpanded ? 'Ocultar' : 'Mostrar'} filtros</span>
            <ChevronDown className={clsx('h-4 w-4 transition-transform', isExpanded && 'rotate-180')} />
          </button>
        </div>
      </div>

      {/* Filtro de Período - Sempre visível */}
      <div className="mb-4 pb-4 border-b border-gray-200">
        <DateRangeFilter
          selectedPeriod={selectedPeriod}
          dateRange={dateRange}
          onPeriodChange={onPeriodChange}
          onDateRangeChange={onDateRangeChange}
        />
      </div>

      {isExpanded && (
        <div className="space-y-6 pt-4">
          {/* Filtro por Tipo */}
          <div>
            <label className="block text-sm font-medium text-japhub-black mb-3">Tipo de Solicitação</label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(REQUEST_TYPE_LABELS) as PaymentRequestType[]).map((type) => (
                <button
                  key={type}
                  onClick={() => toggleType(type)}
                  className={clsx(
                    'px-4 py-2 rounded-lg border text-sm font-medium transition-colors',
                    selectedTypes.includes(type)
                      ? 'bg-info-500 text-white border-info-500'
                      : 'bg-white text-japhub-black border-gray-200 hover:border-info-300'
                  )}
                >
                  {REQUEST_TYPE_LABELS[type]}
                </button>
              ))}
            </div>
          </div>

          {/* Filtro por Status */}
          <div>
            <label className="block text-sm font-medium text-japhub-black mb-3">Status</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-48 overflow-y-auto">
              {allStatuses.map((status) => {
                const statusStyle = getStatusStyle(status);
                const isSelected = selectedStatuses.includes(status);
                return (
                  <button
                    key={status}
                    onClick={() => toggleStatus(status)}
                    className={clsx(
                      'px-3 py-2 rounded-lg border text-sm font-medium transition-colors text-left',
                      isSelected
                        ? 'border-info-500 bg-info-50 text-info-700'
                        : 'bg-white border-gray-200 hover:border-neutral-300'
                    )}
                  >
                    {statusStyle.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filtro por Departamento */}
          {canViewAllCostCenters && (
            <div>
              <label className="block text-sm font-medium text-japhub-black mb-2">Departamento</label>
              <select
                value={selectedDepartmentId}
                onChange={(e) => {
                  setSelectedDepartmentId(e.target.value);
                  setSelectedCostCenter(''); // Reset centro de custo quando departamento muda
                }}
                disabled={isLoadingDepartments}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-japhub-gray-dark focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20"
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

          {/* Filtro por Centro de Custo */}
          <div>
            <label className="block text-sm font-medium text-japhub-black mb-2">Centro de Custo</label>
            <select
              value={selectedCostCenter}
              onChange={(e) => setSelectedCostCenter(e.target.value)}
              disabled={isLoadingCostCenters || (!selectedDepartmentId && !canViewAllCostCenters)}
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-japhub-gray-dark focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 disabled:bg-neutral-50 disabled:cursor-not-allowed"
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

          {/* Filtro por Valor */}
          <div>
            <label className="block text-sm font-medium text-japhub-black mb-2">Valor (R$)</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-japhub-gray-medium mb-1">Valor mínimo</label>
                <input
                  type="number"
                  value={amountMin || ''}
                  onChange={(e) => setAmountMin(e.target.value ? parseFloat(e.target.value) : undefined)}
                  placeholder="0,00"
                  min="0"
                  step="0.01"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-japhub-gray-dark focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20"
                />
              </div>
              <div>
                <label className="block text-xs text-japhub-gray-medium mb-1">Valor máximo</label>
                <input
                  type="number"
                  value={amountMax || ''}
                  onChange={(e) => setAmountMax(e.target.value ? parseFloat(e.target.value) : undefined)}
                  placeholder="Sem limite"
                  min="0"
                  step="0.01"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-japhub-gray-dark focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20"
                />
              </div>
            </div>
          </div>

          {/* Botões de Ação */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <Button variant="outline" onClick={() => setIsExpanded(false)}>
              Cancelar
            </Button>
            <Button onClick={handleApply}>
              Aplicar Filtros
            </Button>
          </div>
        </div>
      )}

      {/* Chips de filtros ativos */}
      {hasAnyFilters && !isExpanded && (
        <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-gray-200">
          {hasDateFilters && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-info-100 text-info-700 text-xs font-medium">
              Período: {selectedPeriod === 'custom' && dateRange.startDate && dateRange.endDate
                ? `${new Date(dateRange.startDate).toLocaleDateString('pt-BR')} - ${new Date(dateRange.endDate).toLocaleDateString('pt-BR')}`
                : PERIOD_LABELS[selectedPeriod]}
              <button
                onClick={() => {
                  onPeriodChange('last30days');
                  const defaultDates = getPeriodDates('last30days');
                  onDateRangeChange(defaultDates);
                }}
                className="hover:text-info-900"
                aria-label="Remover filtro de período"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {selectedTypes.length > 0 && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-info-100 text-info-700 text-xs font-medium">
              Tipo: {selectedTypes.map(t => REQUEST_TYPE_LABELS[t]).join(', ')}
              <button
                onClick={() => {
                  setSelectedTypes([]);
                  handleApply();
                }}
                className="hover:text-info-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {selectedStatuses.length > 0 && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-info-100 text-info-700 text-xs font-medium">
              Status: {selectedStatuses.length} selecionado{selectedStatuses.length > 1 ? 's' : ''}
              <button
                onClick={() => {
                  setSelectedStatuses([]);
                  handleApply();
                }}
                className="hover:text-info-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {selectedCostCenter && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-info-100 text-info-700 text-xs font-medium">
              Centro: {selectedCostCenter}
              <button
                onClick={() => {
                  setSelectedCostCenter('');
                  handleApply();
                }}
                className="hover:text-info-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {(amountMin !== undefined || amountMax !== undefined) && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-info-100 text-info-700 text-xs font-medium">
              Valor: {amountMin !== undefined ? `R$ ${amountMin.toFixed(2)}` : '0'} - {amountMax !== undefined ? `R$ ${amountMax.toFixed(2)}` : '∞'}
              <button
                onClick={() => {
                  setAmountMin(undefined);
                  setAmountMax(undefined);
                  handleApply();
                }}
                className="hover:text-info-900"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  );
};

