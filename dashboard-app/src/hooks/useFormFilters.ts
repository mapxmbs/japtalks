import { useState, useEffect, useMemo } from 'react';
import { Form, FilterOptions } from '../types/form';

interface UseFormFiltersProps {
  forms: Form[];
  initialFilters?: Partial<FilterOptions>;
}

interface UseFormFiltersReturn {
  filteredForms: Form[];
  filters: FilterOptions;
  setFilters: (filters: FilterOptions) => void;
  updateFilter: (key: keyof FilterOptions, value: any) => void;
  resetFilters: () => void;
  hasActiveFilters: boolean;
  filterStats: {
    total: number;
    filtered: number;
    published: number;
    drafts: number;
  };
  savedFilters: Array<{ name: string; filters: FilterOptions }>;
  saveFilter: (name: string, filters: FilterOptions) => void;
  loadFilter: (filters: FilterOptions) => void;
  deleteFilter: (name: string) => void;
}

const defaultFilters: FilterOptions = {
  search: '',
  status: 'all',
  dateRange: { start: '', end: '' },
  creator: '',
  sector: '',
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

export const useFormFilters = ({ 
  forms, 
  initialFilters = {} 
}: UseFormFiltersProps): UseFormFiltersReturn => {
  const [filters, setFilters] = useState<FilterOptions>({
    ...defaultFilters,
    ...initialFilters,
  });

  // Filtros salvos no localStorage
  const [savedFilters, setSavedFilters] = useState<Array<{ name: string; filters: FilterOptions }>>(() => {
    try {
      const saved = localStorage.getItem('japhub-form-filters');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Salvar filtros no localStorage
  useEffect(() => {
    try {
      localStorage.setItem('japhub-form-filters', JSON.stringify(savedFilters));
    } catch (error) {
      console.warn('Erro ao salvar filtros no localStorage:', error);
    }
  }, [savedFilters]);

  // Função para buscar texto em formulários
  const searchInForm = (form: Form, searchTerm: string): boolean => {
    if (!searchTerm.trim()) return true;
    
    const term = searchTerm.toLowerCase();
    const searchableText = [
      form.title,
      form.description || '',
      ...(form.formSchema?.fields?.map(field => field.label || field.id || '') || []),
    ].join(' ').toLowerCase();
    
    return searchableText.includes(term);
  };

  // Função para filtrar por data
  const filterByDateRange = (form: Form, startDate: string, endDate: string): boolean => {
    if (!startDate && !endDate) return true;
    
    const formDate = new Date(form.createdAt);
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;
    
    if (start && formDate < start) return false;
    if (end && formDate > end) return false;
    
    return true;
  };

  // Função para filtrar por criador
  const filterByCreator = (form: Form, creator: string): boolean => {
    if (!creator) return true;
    return form.createdBy === creator;
  };

  // Função para filtrar por setor
  const filterBySector = (form: Form, sector: string): boolean => {
    if (!sector) return true;
    return form.sectorId === sector;
  };

  // Função para ordenar formulários
  const sortForms = (forms: Form[], sortBy: string, sortOrder: 'asc' | 'desc'): Form[] => {
    return [...forms].sort((a, b) => {
      let aValue: any;
      let bValue: any;
      
      switch (sortBy) {
        case 'title':
          aValue = a.title.toLowerCase();
          bValue = b.title.toLowerCase();
          break;
        case 'createdAt':
          aValue = new Date(a.createdAt).getTime();
          bValue = new Date(b.createdAt).getTime();
          break;
        case 'updatedAt':
          aValue = new Date(a.updatedAt || a.createdAt).getTime();
          bValue = new Date(b.updatedAt || b.createdAt).getTime();
          break;
        case 'submissions':
          // Por enquanto, usar data de criação como fallback
          // TODO: Implementar contagem de submissões quando disponível
          aValue = new Date(a.createdAt).getTime();
          bValue = new Date(b.createdAt).getTime();
          break;
        default:
          return 0;
      }
      
      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  };

  // Aplicar todos os filtros
  const filteredForms = useMemo(() => {
    let result = forms;

    // Filtro por status
    if (filters.status !== 'all') {
      result = result.filter(form => 
        filters.status === 'published' ? form.isPublished : !form.isPublished
      );
    }

    // Filtro por busca
    if (filters.search) {
      result = result.filter(form => searchInForm(form, filters.search));
    }

    // Filtro por data
    if (filters.dateRange.start || filters.dateRange.end) {
      result = result.filter(form => 
        filterByDateRange(form, filters.dateRange.start, filters.dateRange.end)
      );
    }

    // Filtro por criador
    if (filters.creator) {
      result = result.filter(form => filterByCreator(form, filters.creator));
    }

    // Filtro por setor
    if (filters.sector) {
      result = result.filter(form => filterBySector(form, filters.sector));
    }

    // Ordenação
    result = sortForms(result, filters.sortBy, filters.sortOrder);

    return result;
  }, [forms, filters]);

  // Estatísticas dos filtros
  const filterStats = useMemo(() => {
    const published = forms.filter(form => form.isPublished).length;
    const drafts = forms.filter(form => !form.isPublished).length;
    
    return {
      total: forms.length,
      filtered: filteredForms.length,
      published,
      drafts,
    };
  }, [forms, filteredForms]);

  // Verificar se há filtros ativos
  const hasActiveFilters = useMemo(() => {
    return (
      filters.search !== '' ||
      filters.status !== 'all' ||
      filters.dateRange.start !== '' ||
      filters.dateRange.end !== '' ||
      filters.creator !== '' ||
      filters.sortBy !== 'createdAt' ||
      filters.sortOrder !== 'desc'
    );
  }, [filters]);

  // Funções de controle
  const updateFilter = (key: keyof FilterOptions, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setFilters(defaultFilters);
  };

  const saveFilter = (name: string, filterToSave: FilterOptions) => {
    const newSavedFilter = { name, filters: filterToSave };
    setSavedFilters(prev => {
      // Remover filtro existente com mesmo nome
      const filtered = prev.filter(saved => saved.name !== name);
      return [...filtered, newSavedFilter];
    });
  };

  const loadFilter = (filterToLoad: FilterOptions) => {
    setFilters(filterToLoad);
  };

  const deleteFilter = (name: string) => {
    setSavedFilters(prev => prev.filter(saved => saved.name !== name));
  };

  return {
    filteredForms,
    filters,
    setFilters,
    updateFilter,
    resetFilters,
    hasActiveFilters,
    filterStats,
    savedFilters,
    saveFilter,
    loadFilter,
    deleteFilter,
  };
};
