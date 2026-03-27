import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  Calendar, 
  User, 
  Building2,
  ArrowUpDown, 
  X, 
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Save,
  Download
} from 'lucide-react';

interface FilterState {
  search: string;
  status: 'all' | 'published' | 'draft';
  dateRange: {
    start: string;
    end: string;
  };
  creator: string;
  sector: string;
  sortBy: 'title' | 'createdAt' | 'updatedAt' | 'submissions';
  sortOrder: 'asc' | 'desc';
}

interface EnhancedFiltersProps {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  onReset: () => void;
  onSaveFilter?: () => void;
  onLoadFilter?: () => void;
  creators: string[];
  sectors: Array<{ id: string; name: string; color: string; icon?: string }>;
  hasActiveFilters: boolean;
  filterStats: {
    total: number;
    filtered: number;
  };
}

export const EnhancedFilters: React.FC<EnhancedFiltersProps> = ({
  filters,
  onFiltersChange,
  onReset,
  onSaveFilter,
  onLoadFilter,
  creators,
  sectors,
  hasActiveFilters,
  filterStats
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleFilterChange = (key: keyof FilterState, value: any) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const handleDateRangeChange = (key: 'start' | 'end', value: string) => {
    onFiltersChange({
      ...filters,
      dateRange: { ...filters.dateRange, [key]: value }
    });
  };

  const toggleSortOrder = () => {
    onFiltersChange({
      ...filters,
      sortOrder: filters.sortOrder === 'asc' ? 'desc' : 'asc'
    });
  };

  const getSortIcon = () => {
    if (filters.sortOrder === 'asc') {
      return <ArrowUpDown className="h-4 w-4 rotate-180" />;
    }
    return <ArrowUpDown className="h-4 w-4" />;
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (filters.search) count++;
    if (filters.status !== 'all') count++;
    if (filters.dateRange.start || filters.dateRange.end) count++;
    if (filters.creator) count++;
    if (filters.sortBy !== 'title') count++;
    return count;
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Header com animação suave */}
      <div 
        className="bg-japhub-gray-light px-6 py-4 border-b border-gray-200 cursor-pointer transition-all duration-200 hover:bg-gray-200/80"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Filter className="h-5 w-5 text-japhub-text" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-japhub-text">Filtros Inteligentes</h3>
              <p className="text-sm text-japhub-gray-medium">
                {hasActiveFilters 
                  ? `${filterStats.filtered} de ${filterStats.total} formulários encontrados`
                  : `${filterStats.total} formulários disponíveis`
                }
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {hasActiveFilters && (
              <div className="flex items-center space-x-2">
                <span className="px-2 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                  {getActiveFilterCount()} ativo{getActiveFilterCount() !== 1 ? 's' : ''}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onReset();
                  }}
                  className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  title="Limpar todos os filtros"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <div className="p-1 bg-white rounded-lg shadow-sm">
              {isExpanded ? (
                <ChevronUp className="h-4 w-4 text-japhub-gray-medium" />
              ) : (
                <ChevronDown className="h-4 w-4 text-japhub-gray-medium" />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Conteúdo dos filtros com animação */}
      <div className={`transition-all duration-300 ease-in-out ${
        isExpanded ? 'max-h-screen opacity-100' : 'max-h-0 opacity-0'
      } overflow-hidden`}>
        <div className="p-6 space-y-6">
          {/* Busca Global - Destaque especial */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-japhub-text flex items-center space-x-2">
              <Search className="h-4 w-4" />
              <span>Busca Inteligente</span>
            </label>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 text-japhub-text pointer-events-none" aria-hidden />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder="Digite título, descrição ou campos do formulário..."
                className="input-with-icon-left w-full pr-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 transition-all duration-200 text-sm bg-white text-japhub-text placeholder:text-japhub-gray-medium"
              />
              {filters.search && (
                <button
                  onClick={() => handleFilterChange('search', '')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-japhub-gray-medium"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Filtros Básicos em Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Status */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-japhub-text flex items-center space-x-2">
                <div className="w-2 h-2 bg-japhub-gray-dark rounded-full"></div>
                <span>Status</span>
              </label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 transition-all duration-200 text-sm"
              >
                <option value="all">Todos os status</option>
                <option value="published">Publicados</option>
                <option value="draft">Rascunhos</option>
              </select>
            </div>

            {/* Criador */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-japhub-text flex items-center space-x-2">
                <User className="h-4 w-4" />
                <span>Criado por</span>
              </label>
              <select
                value={filters.creator}
                onChange={(e) => handleFilterChange('creator', e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 transition-all duration-200 text-sm"
              >
                <option value="">Todos os criadores</option>
                {creators.map((creator) => (
                  <option key={creator} value={creator}>
                    {creator}
                  </option>
                ))}
              </select>
            </div>

            {/* Setor */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-japhub-text flex items-center space-x-2">
                <Building2 className="h-4 w-4" />
                <span>Setor</span>
              </label>
              <select
                value={filters.sector}
                onChange={(e) => handleFilterChange('sector', e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 transition-all duration-200 text-sm"
              >
                <option value="">Todos os setores</option>
                {sectors.map((sector) => (
                  <option key={sector.id} value={sector.id}>
                    {sector.icon || '🏢'} {sector.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Ordenação */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-japhub-text flex items-center space-x-2">
                <ArrowUpDown className="h-4 w-4" />
                <span>Ordenar por</span>
              </label>
              <div className="flex space-x-2">
                <select
                  value={filters.sortBy}
                  onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                  className="flex-1 px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 transition-all duration-200 text-sm"
                >
                  <option value="title">Título</option>
                  <option value="createdAt">Data de criação</option>
                  <option value="updatedAt">Última atualização</option>
                  <option value="submissions">Número de submissões</option>
                </select>
                <button
                  onClick={toggleSortOrder}
                  className="px-3 py-2.5 border border-gray-200 rounded-lg hover:bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 transition-all duration-200"
                  title={`Ordenar ${filters.sortOrder === 'asc' ? 'decrescente' : 'crescente'}`}
                >
                  {getSortIcon()}
                </button>
              </div>
            </div>
          </div>

          {/* Filtros Avançados - Colapsável */}
          <div className="border-t border-gray-200 pt-4">
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center space-x-2 text-sm font-medium text-japhub-text hover:text-japhub-text transition-colors"
            >
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
              <span>Filtros Avançados</span>
              <span className="px-2 py-0.5 bg-japhub-gray-light text-japhub-gray-medium text-sm rounded-full">
                Opcional
              </span>
            </button>

            {showAdvanced && (
              <div className="mt-4 space-y-4 animate-fadeIn">
                {/* Filtro por Data */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-japhub-text flex items-center space-x-2">
                    <Calendar className="h-4 w-4" />
                    <span>Período de criação</span>
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm text-japhub-gray-medium mb-1">Data inicial</label>
                      <input
                        type="date"
                        value={filters.dateRange.start}
                        onChange={(e) => handleDateRangeChange('start', e.target.value)}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 transition-all duration-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-japhub-gray-medium mb-1">Data final</label>
                      <input
                        type="date"
                        value={filters.dateRange.end}
                        onChange={(e) => handleDateRangeChange('end', e.target.value)}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 transition-all duration-200 text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Ações dos Filtros */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-200">
            <div className="flex items-center space-x-2">
              <button
                onClick={onReset}
                className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-japhub-gray-medium bg-japhub-gray-light hover:bg-gray-200 rounded-lg transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Limpar Filtros</span>
              </button>
              
              {onSaveFilter && (
                <button
                  onClick={onSaveFilter}
                  className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-japhub-text bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                >
                  <Save className="h-4 w-4" />
                  <span>Salvar Filtros</span>
                </button>
              )}
            </div>

            <div className="flex items-center space-x-2 text-sm text-japhub-gray-medium">
              <span>Mostrando {filterStats.filtered} de {filterStats.total} formulários</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
