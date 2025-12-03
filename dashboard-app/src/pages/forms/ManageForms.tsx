import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, FileText, Edit, Trash2, Eye, MoreVertical, Send, RefreshCw, Filter, Search, Calendar, User, BarChart3, TrendingUp, Clock, CheckCircle, AlertCircle, Table, Inbox, Grid3X3, List, X, Activity } from 'lucide-react';
import { LoadingSpinner } from '@japhub/shared';
import { Loading } from '../../components/ui/Loading';
// import { EnhancedFilters } from '../../components/forms/EnhancedFilters';
import { Form } from '../../types/form';
import { formService } from '../../services/formService';
import { sectorService, Sector } from '../../services/sectorService';
import { formStatsService, FormStats } from '../../services/formStatsService';
import { Sidebar } from '../../components/dashboard/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { APP_CONFIG } from '@japhub/shared';
import toast from 'react-hot-toast';

export const ManageForms: React.FC = () => {
  console.log('🚀 Forms component iniciando...');
  
  const navigate = useNavigate();
  const { user } = useAuth();
  
  // Ref para prevenir múltiplos refetch simultâneos
  const isRefetchingRef = useRef(false);
  
  // Cache para stats para evitar requisições desnecessárias
  const statsCacheRef = useRef<{ data: Record<string, any>; timestamp: number } | null>(null);
  const STATS_CACHE_DURATION = 2 * 60 * 1000; // 2 minutos
  
  // Estados para dados
  const [formsData, setFormsData] = useState<Form[]>([]);
  const [sectorsData, setSectorsData] = useState<Sector[]>([]);
  const [formsStats, setFormsStats] = useState<Record<string, FormStats>>({});
  const [formsLoading, setFormsLoading] = useState({ isLoading: true });
  const [sectorsLoading, setSectorsLoading] = useState({ isLoading: true });
  const [statsLoading, setStatsLoading] = useState({ isLoading: true });
  const [formsError, setFormsError] = useState<{ error: Error | null, hasError: boolean, retryCount: number }>({ error: null, hasError: false, retryCount: 0 });
  const [sectorsError, setSectorsError] = useState<{ error: Error | null, hasError: boolean, retryCount: number }>({ error: null, hasError: false, retryCount: 0 });
  const [statsError, setStatsError] = useState<{ error: Error | null, hasError: boolean, retryCount: number }>({ error: null, hasError: false, retryCount: 0 });

  // Função para carregar estatísticas (com cache)
  const loadStats = useCallback(async (forms: Form[]) => {
    if (forms.length === 0) return;
    
    // Verificar cache primeiro
    const cached = statsCacheRef.current;
    const formIds = forms.map(form => form.id).sort();
    const cacheKey = `stats_${formIds.join(',')}`;
    
    if (cached && 
        cached.timestamp && 
        Date.now() - cached.timestamp < STATS_CACHE_DURATION &&
        cached.data[cacheKey]) {
      console.log('📊 Usando estatísticas do cache');
      setFormsStats(cached.data[cacheKey]);
      return;
    }
    
    try {
      setStatsLoading({ isLoading: true });
      
      console.log(`📊 Carregando estatísticas para ${formIds.length} formulários...`);
      
      const stats = await formStatsService.getMultipleFormStats(formIds);
      setFormsStats(stats);
      
      // Salvar no cache
      statsCacheRef.current = {
        data: { [cacheKey]: stats },
        timestamp: Date.now()
      };
      
      console.log(`✅ Estatísticas carregadas com sucesso`);
    } catch (error) {
      console.error('❌ Erro ao carregar estatísticas:', error);
      setStatsError({ error: error as Error, hasError: true, retryCount: 0 });
    } finally {
      setStatsLoading({ isLoading: false });
    }
  }, []); // Sem dependências - função estável

  // Carregar dados diretamente
  useEffect(() => {
    // Só executar se não estiver já executando
    if (isRefetchingRef.current) {
      console.log('⏸️ [ManageForms] Carregamento já em andamento, ignorando...');
      return;
    }
    
    isRefetchingRef.current = true;
    
    const loadData = async () => {
      try {
        setFormsLoading({ isLoading: true });
        const forms = await formService.getForms();
        setFormsData(forms);
      } catch (error) {
        console.error('Erro ao carregar formulários:', error);
        setFormsError({ error: error as Error, hasError: true, retryCount: 0 });
      } finally {
        setFormsLoading({ isLoading: false });
      }
    };

    const loadSectors = async () => {
      try {
        setSectorsLoading({ isLoading: true });
        const sectors = await sectorService.getSectors();
        setSectorsData(sectors);
      } catch (error) {
        console.error('Erro ao carregar setores:', error);
        setSectorsError({ error: error as Error, hasError: true, retryCount: 0 });
      } finally {
        setSectorsLoading({ isLoading: false });
      }
    };

    const loadAllData = async () => {
      await loadData();
      await loadSectors();
      isRefetchingRef.current = false;
      console.log('✅ [ManageForms] Carregamento inicial concluído');
    };

    loadAllData();
  }, []);

  // Carregar estatísticas quando os formulários forem carregados
  useEffect(() => {
    if (formsData.length > 0) {
      console.log('📊 useEffect detectou mudança em formsData, carregando stats...');
      loadStats(formsData);
    }
  }, [formsData]); // Removido loadStats das dependências para evitar loop

  const refetchForms = async () => {
    // Prevenir múltiplas chamadas simultâneas
    if (isRefetchingRef.current) {
      console.log('⏸️ Refetch já em andamento, ignorando...');
      return;
    }
    
    isRefetchingRef.current = true;
    
    try {
      console.log('🔄 Refazendo busca de formulários...');
      setFormsLoading({ isLoading: true });
      const forms = await formService.getForms();
      setFormsData(forms);
      console.log(`✅ ${forms.length} formulários recarregados`);
      // As estatísticas serão carregadas automaticamente pelo useEffect
    } catch (error) {
      console.error('❌ Erro ao recarregar formulários:', error);
    } finally {
      setFormsLoading({ isLoading: false });
      isRefetchingRef.current = false;
    }
  };

  // Estados locais
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({ status: 'all' });
  
  // Usar dados diretamente
  const forms = formsData || [];
  const sectors = sectorsData || [];
  
  // Filtro por busca e status
  const filteredForms = forms.filter(form => {
    // Filtro por busca
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = (
        form.title.toLowerCase().includes(searchLower) ||
        (form.description && form.description.toLowerCase().includes(searchLower)) ||
        (typeof form.createdBy === 'string' ? form.createdBy.toLowerCase().includes(searchLower) : false)
      );
      if (!matchesSearch) return false;
    }
    
    // Filtro por status
    if (filters.status === 'published') {
      return form.isPublished === true;
    } else if (filters.status === 'draft') {
      return form.isPublished === false;
    }
    
    return true; // 'all'
  });
  
  // Calcular se há filtros ativos
  const hasActiveFilters = searchTerm.length > 0 || filters.status !== 'all';
  
  // Estados para filtros (simplificados)
  const filterStats = {
    total: forms.length,
    filtered: filteredForms.length
  };
  const savedFilters: any[] = [];
  const saveFilter = (name: string, filterData: any) => {
    console.log('Salvar filtro:', name, filterData);
  };
  const loadFilter = (filterData: any) => {
    setFilters(filterData);
  };
  
  // Funções para filtros
  const handleSaveFilter = () => {
    const name = prompt('Nome do filtro:');
    if (name) {
      saveFilter(name, filters);
      toast.success(`Filtro "${name}" salvo com sucesso!`);
    }
  };

  const handleLoadFilter = () => {
    if (savedFilters.length > 0) {
      const filterNames = savedFilters.map(f => f.name);
      const selectedFilter = prompt(`Filtros disponíveis: ${filterNames.join(', ')}\nDigite o nome do filtro:`);
      if (selectedFilter) {
        const filter = savedFilters.find(f => f.name === selectedFilter);
        if (filter) {
          loadFilter(filter.filters);
          toast.success('Filtro carregado com sucesso!');
        } else {
          toast.error('Filtro não encontrado!');
        }
      }
    } else {
      toast.error('Nenhum filtro salvo!');
    }
  };
  
  const resetFilters = () => {
    setFilters({ status: 'all' });
    setSearchTerm('');
  };

  const handleRefresh = async () => {
    try {
      setIsRefreshing(true);
      await refetchForms();
      toast.success('Formulários atualizados!');
    } catch (error: any) {
      console.error('Erro ao atualizar formulários:', error);
      const errorMessage = error?.response?.data?.message || 'Erro ao atualizar formulários';
      toast.error(errorMessage);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Estados de loading combinados
  const isLoading = formsLoading.isLoading || sectorsLoading.isLoading || statsLoading.isLoading;
  const hasError = formsError.hasError || sectorsError.hasError || statsError.hasError;
  const error = formsError.error || sectorsError.error || statsError.error;

  // Obter lista de criadores únicos para o filtro
  const creators = Array.from(new Set(forms.map(form => {
    const creator = form.createdBy;
    return typeof creator === 'string' ? creator : (creator as any)?.name || (creator as any)?.email || 'Desconhecido';
  }).filter(Boolean)));

  // Handlers para filtros
  const handleFiltersChange = (newFilters: typeof filters) => {
    setFilters(newFilters);
  };


  const handleDeleteForm = async (formId: string, formTitle: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir o formulário "${formTitle}"?\n\nEsta ação não pode ser desfeita e todas as submissões relacionadas serão perdidas.`)) {
      return;
    }

    try {
      await formService.deleteForm(formId);
      
      // Atualização otimista - remove da lista sem refetch
      setFormsData(prev => prev.filter(form => form.id !== formId));
      
      console.log(`🗑️ Formulário ${formId} removido da lista`);
      toast.success('Formulário excluído com sucesso!');
    } catch (error: any) {
      console.error('❌ Erro ao excluir formulário:', error);
      const errorMessage = error?.response?.data?.message || 'Erro ao excluir formulário';
      toast.error(errorMessage);
      // Em caso de erro, recarregar para garantir consistência
      await refetchForms();
    }
  };

  const handlePublishForm = async (formId: string, formTitle: string) => {
    try {
      await formService.publishForm(formId);
      
      // Atualização otimista - atualiza apenas o item sem refetch
      setFormsData(prev => prev.map(form => 
        form.id === formId 
          ? { ...form, isPublished: true }
          : form
      ));
      
      console.log(`📢 Formulário ${formId} publicado`);
      toast.success(`Formulário "${formTitle}" publicado com sucesso!`);
    } catch (error: any) {
      console.error('❌ Erro ao publicar formulário:', error);
      const errorMessage = error?.response?.data?.message || 'Erro ao publicar formulário';
      toast.error(errorMessage);
      // Em caso de erro, recarregar para garantir consistência
      await refetchForms();
    }
  };

  const handleUnpublishForm = async (formId: string, formTitle: string) => {
    if (!window.confirm(`Tem certeza que deseja despublicar o formulário "${formTitle}"?`)) {
      return;
    }
    
    try {
      await formService.unpublishForm(formId);
      
      // Atualização otimista - atualiza apenas o item sem refetch
      setFormsData(prev => prev.map(form => 
        form.id === formId 
          ? { ...form, isPublished: false }
          : form
      ));
      
      console.log(`📦 Formulário ${formId} despublicado`);
      toast.success(`Formulário "${formTitle}" despublicado com sucesso!`);
    } catch (error: any) {
      console.error('❌ Erro ao despublicar formulário:', error);
      const errorMessage = error?.response?.data?.message || 'Erro ao despublicar formulário';
      toast.error(errorMessage);
      // Em caso de erro, recarregar para garantir consistência
      await refetchForms();
    }
  };

  const getStatusColor = (form: Form) => {
    if (form.isPublished) {
      return 'bg-green-100 text-green-800';
    } else {
      return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getStatusText = (form: Form) => {
    return form.isPublished ? 'Publicado' : 'Rascunho';
  };

  // Estatísticas dos formulários
  const getFormStats = () => {
    const total = forms.length;
    const published = forms.filter(f => f.isPublished).length;
    const drafts = total - published;
    const emptyForms = forms.filter(f => (f.formSchema?.fields?.length || 0) === 0).length;
    
    return { total, published, drafts, emptyForms };
  };

  const stats = getFormStats();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F0EFEE' }}>
      <div className="flex">
        <Sidebar user={user} />
        <div className="flex-1 flex flex-col">
          <main className="flex-1 p-4 md:p-8">
            <div className="max-w-7xl mx-auto">
              {/* Header */}
              <div className="mb-8">
                <div className="mb-6">
                  <h1 className="text-2xl font-bold mb-1" style={{ color: '#000000' }}>
                    Gerenciar Formulários
                  </h1>
                  <p className="text-sm" style={{ color: '#827F7F' }}>
                    Crie, edite e gerencie todos os seus formulários
                  </p>
                </div>
                {/* Estatísticas Rápidas - Usando StatsCard */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-white rounded-lg shadow-sm border p-6" style={{ borderColor: '#E5E7EB' }}>
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#3E3F40' }}>
                          <FileText className="w-6 h-6 text-white" />
                        </div>
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium" style={{ color: '#827F7F' }}>Total</p>
                        <p className="text-3xl font-bold" style={{ color: '#000000' }}>{stats.total}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white rounded-lg shadow-sm border p-6" style={{ borderColor: '#E5E7EB' }}>
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#059669' }}>
                          <CheckCircle className="w-6 h-6 text-white" />
                        </div>
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium" style={{ color: '#827F7F' }}>Publicados</p>
                        <p className="text-3xl font-bold" style={{ color: '#000000' }}>{stats.published}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white rounded-lg shadow-sm border p-6" style={{ borderColor: '#E5E7EB' }}>
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#3E3F40' }}>
                          <Clock className="w-6 h-6 text-white" />
                        </div>
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium" style={{ color: '#827F7F' }}>Rascunhos</p>
                        <p className="text-3xl font-bold" style={{ color: '#000000' }}>{stats.drafts}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white rounded-lg shadow-sm border p-6" style={{ borderColor: '#E5E7EB' }}>
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#DC2626' }}>
                          <AlertCircle className="w-6 h-6 text-white" />
                        </div>
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium" style={{ color: '#827F7F' }}>Vazios</p>
                        <p className="text-3xl font-bold" style={{ color: '#000000' }}>{stats.emptyForms}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Search Bar */}
              <div className="mb-6">
                <div className="relative max-w-2xl">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Search className="h-5 w-5" style={{ color: '#827F7F' }} />
                  </div>
                  <input
                    type="text"
                    placeholder="Buscar formulários por título ou descrição..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="block w-full pl-12 pr-4 py-3 border rounded-lg text-sm transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    style={{ 
                      backgroundColor: '#FFFFFF', 
                      borderColor: '#D1D5DB',
                      color: '#000000'
                    }}
                  />
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="mb-6">
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                  <div className="flex space-x-1 p-1 rounded-lg border" style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E7EB' }}>
                    <button
                      onClick={() => setFilters({ ...filters, status: 'all' })}
                      className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 ${
                        filters.status === 'all' ? 'shadow-sm' : 'hover:bg-gray-50'
                      }`}
                      style={{
                        backgroundColor: filters.status === 'all' ? '#3E3F40' : 'transparent',
                        color: filters.status === 'all' ? '#FFFFFF' : '#827F7F'
                      }}
                    >
                      Todos ({stats.total})
                    </button>
                    <button
                      onClick={() => setFilters({ ...filters, status: 'published' })}
                      className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 ${
                        filters.status === 'published' ? 'shadow-sm' : 'hover:bg-gray-50'
                      }`}
                      style={{
                        backgroundColor: filters.status === 'published' ? '#059669' : 'transparent',
                        color: filters.status === 'published' ? '#FFFFFF' : '#827F7F'
                      }}
                    >
                      Publicados ({stats.published})
                    </button>
                    <button
                      onClick={() => setFilters({ ...filters, status: 'draft' })}
                      className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 ${
                        filters.status === 'draft' ? 'shadow-sm' : 'hover:bg-gray-50'
                      }`}
                      style={{
                        backgroundColor: filters.status === 'draft' ? '#3E3F40' : 'transparent',
                        color: filters.status === 'draft' ? '#FFFFFF' : '#827F7F'
                      }}
                    >
                      Rascunhos ({stats.drafts})
                    </button>
                  </div>

                  {/* Contador */}
                  <div className="text-sm" style={{ color: '#827F7F' }}>
                    Exibindo <span className="font-semibold" style={{ color: '#000000' }}>{filteredForms.length}</span> de{' '}
                    <span className="font-semibold" style={{ color: '#000000' }}>{forms.length}</span> formulário(s)
                  </div>
                </div>
              </div>

            <div className="flex items-center space-x-3">
              {/* Controles de Visualização Melhorados */}
              <div className="flex items-center space-x-1 p-1 rounded-xl border" style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E7EB' }}>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2.5 rounded-lg transition-all duration-200 ${
                    viewMode === 'list' ? 'shadow-sm' : 'hover:bg-gray-50'
                  }`}
                  style={{
                    backgroundColor: viewMode === 'list' ? '#3E3F40' : 'transparent',
                    color: viewMode === 'list' ? '#FFFFFF' : '#827F7F'
                  }}
                  title="Visualização em lista"
                >
                  <List className="h-5 w-5" />
                </button>
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2.5 rounded-lg transition-all duration-200 ${
                    viewMode === 'grid' ? 'shadow-sm' : 'hover:bg-gray-50'
                  }`}
                  style={{
                    backgroundColor: viewMode === 'grid' ? '#3E3F40' : 'transparent',
                    color: viewMode === 'grid' ? '#FFFFFF' : '#827F7F'
                  }}
                  title="Visualização em grade"
                >
                  <Grid3X3 className="h-5 w-5" />
                </button>
              </div>

              {/* Botão Atualizar Melhorado */}
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
                className="flex items-center space-x-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 disabled:opacity-50 hover:bg-gray-50 border"
                style={{ color: '#827F7F', borderColor: '#E5E7EB' }}
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Atualizar</span>
            </button>
            </div>
          </div>

              {/* Lista de Formulários */}
              {forms.length === 0 ? (
                <div className="rounded-lg shadow-lg border overflow-hidden" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
                  <div className="px-8 py-16">
                    <div className="text-center">
                      <div className="relative mx-auto w-24 h-24 mb-6">
                        <div className="absolute inset-0 rounded-full" style={{ backgroundColor: '#F0EFEE' }}></div>
                        <div className="absolute inset-2 rounded-full" style={{ backgroundColor: '#827F7F' }}></div>
                        <div className="absolute inset-4 rounded-full flex items-center justify-center shadow-lg" style={{ backgroundColor: '#FFFFFF' }}>
                          <FileText className="h-8 w-8" style={{ color: '#3E3F40' }} />
                        </div>
                      </div>
                      <h3 className="text-2xl font-bold mb-3" style={{ color: '#000000' }}>
                        Nenhum formulário encontrado
                      </h3>
                      <p className="mb-8 max-w-md mx-auto" style={{ color: '#827F7F' }}>
                        Crie seu primeiro formulário para começar a coletar respostas e dados de forma organizada.
                      </p>
                      <Link
                        to="/forms/builder/new"
                        className="inline-flex items-center space-x-2 text-white px-8 py-4 rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                        style={{ backgroundColor: '#3E3F40' }}
                      >
                        <Plus className="h-5 w-5" />
                        <span>Criar Primeiro Formulário</span>
                      </Link>
                    </div>
                  </div>
                </div>
              ) : filteredForms.length === 0 ? (
                <div className="rounded-lg shadow-lg border overflow-hidden" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
                  <div className="px-8 py-16">
                    <div className="text-center">
                      <div className="relative mx-auto w-24 h-24 mb-6">
                        <div className="absolute inset-0 rounded-full" style={{ backgroundColor: '#F0EFEE' }}></div>
                        <div className="absolute inset-2 rounded-full" style={{ backgroundColor: '#827F7F' }}></div>
                        <div className="absolute inset-4 rounded-full flex items-center justify-center shadow-lg" style={{ backgroundColor: '#FFFFFF' }}>
                          <Search className="h-8 w-8" style={{ color: '#3E3F40' }} />
                        </div>
                      </div>
                      <h3 className="text-2xl font-bold mb-3" style={{ color: '#000000' }}>
                        Nenhum formulário encontrado
                      </h3>
                      <p className="mb-8 max-w-md mx-auto" style={{ color: '#827F7F' }}>
                        Tente ajustar os filtros para encontrar o que procura ou limpe todos os filtros.
                      </p>
                      <button
                        onClick={resetFilters}
                        className="inline-flex items-center space-x-2 px-8 py-4 rounded-xl font-semibold transition-all duration-200 hover:bg-gray-100"
                        style={{ backgroundColor: '#F0EFEE', color: '#3E3F40' }}
                      >
                        <Filter className="h-5 w-5" />
                        <span>Limpar Filtros</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* Lista de Formulários com Design da Página Antiga */
                viewMode === 'list' ? (
                  /* Visualização em Lista - Design Original */
                  <div className="space-y-3">
                    {filteredForms.map((form) => {
                      // Usar estatísticas reais do backend
                      const realStats = formsStats[form.id] || {
                        total: 0,
                        pending: 0,
                        approved: 0,
                        rejected: 0,
                        unread: 0,
                        todaySubmissions: 0,
                        requiresApproval: false
                      };

                      const hasActivity = realStats.todaySubmissions > 0;
                      const requiresApproval = realStats.requiresApproval;

                      return (
                        <div
                          key={form.id}
                          className="relative bg-white rounded-lg shadow-md hover:shadow-xl transition-all duration-200 border-2 cursor-pointer group"
                          style={{ borderColor: '#827F7F30' }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = '#2563EB'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = '#827F7F30'
                          }}
                        >
                          <div className="p-4">
                            {/* Layout em Lista Horizontal */}
                            <div className="flex items-center gap-4">
                              {/* Ícone */}
                              <div 
                                className="flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center shadow-md"
                                style={{ backgroundColor: requiresApproval ? '#059669' : '#3E3F40' }}
                              >
                                <FileText className="w-6 h-6 text-white" />
                              </div>

                              {/* Nome do Formulário */}
                              <div className="flex-1 min-w-0">
                                <h3 className="text-base font-semibold line-clamp-1 mb-1" style={{ color: '#000000' }}>
                                  {form.title}
                                </h3>
                                <div className="flex items-center gap-3">
                                  {form.isPublished && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                                      <CheckCircle className="w-3 h-3 mr-1" />
                                      Publicado
                                    </span>
                                  )}
                                  {!form.isPublished && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
                                      <Clock className="w-3 h-3 mr-1" />
                                      Rascunho
                                    </span>
                                  )}
                                  {requiresApproval && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                                      <CheckCircle className="w-3 h-3 mr-1" />
                                      Com Aprovação
                                    </span>
                                  )}
                                  {hasActivity && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-500 text-white">
                                      <Activity className="w-3 h-3 mr-1" />
                                      {realStats.todaySubmissions}
                                    </span>
                                  )}
                                  {(form.formSchema?.fields?.length || 0) === 0 && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                                      <AlertCircle className="w-3 h-3 mr-1" />
                                      Vazio
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Número de Envios */}
                              <div className="flex-shrink-0 text-center px-4">
                                <div className="text-2xl font-bold" style={{ color: '#000000' }}>{realStats.total}</div>
                                <div className="text-xs" style={{ color: '#827F7F' }}>envios</div>
                              </div>

                              {/* Data de Criação */}
                              <div className="flex-shrink-0 text-center px-4 border-l" style={{ borderColor: '#827F7F30' }}>
                                <div className="flex items-center gap-1.5 text-sm" style={{ color: '#827F7F' }}>
                                  <Calendar className="w-4 h-4" />
                                  <span>{new Date(form.createdAt).toLocaleDateString('pt-BR')}</span>
                                </div>
                              </div>

                              {/* Botões de Ação */}
                              <div className="flex-shrink-0 flex items-center gap-2 border-l pl-4" style={{ borderColor: '#827F7F30' }}>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    navigate(`/forms/${form.id}/inbox`)
                                  }}
                                  className="relative flex items-center justify-center gap-2 h-10 px-4 rounded-lg shadow-sm text-sm font-semibold transition-all duration-200 border-2 bg-white"
                                  style={{
                                    borderColor: realStats.unread > 0 ? '#2563EB50' : '#827F7F30',
                                    color: realStats.unread > 0 ? '#2563EB' : '#827F7F',
                                  }}
                                  onMouseEnter={(e) => {
                                    if (realStats.unread > 0) {
                                      e.currentTarget.style.backgroundColor = '#EFF6FF'
                                      e.currentTarget.style.borderColor = '#2563EB'
                                    } else {
                                      e.currentTarget.style.backgroundColor = '#F0EFEE'
                                      e.currentTarget.style.borderColor = '#827F7F'
                                    }
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = '#FFFFFF'
                                    e.currentTarget.style.borderColor = realStats.unread > 0 ? '#2563EB50' : '#827F7F30'
                                  }}
                                >
                                  <Inbox className="w-4 h-4" />
                                  <span>Inbox</span>
                                  {realStats.unread > 0 && (
                                    <span 
                                      className="absolute -top-1.5 -right-1.5 flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold text-white rounded-full shadow-md border-2"
                                      style={{ 
                                        backgroundColor: '#2563EB',
                                        borderColor: '#FFFFFF'
                                      }}
                                    >
                                      {realStats.unread}
                                    </span>
                                  )}
                                </button>

                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    navigate(`/forms/${form.id}/table`)
                                  }}
                                  className="flex items-center justify-center gap-2 h-10 px-4 border-2 rounded-lg shadow-sm text-sm font-semibold bg-white transition-all duration-200"
                                  style={{
                                    borderColor: '#827F7F30',
                                    color: '#827F7F',
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = '#F0EFEE'
                                    e.currentTarget.style.borderColor = '#3E3F40'
                                    e.currentTarget.style.color = '#000000'
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = '#FFFFFF'
                                    e.currentTarget.style.borderColor = '#827F7F30'
                                    e.currentTarget.style.color = '#827F7F'
                                  }}
                                >
                                  <Table className="w-4 h-4" />
                                  <span>Tabela</span>
                                </button>

                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    navigate(`/forms/builder/${form.id}`)
                                  }}
                                  className="flex items-center justify-center gap-2 h-10 px-4 border-2 rounded-lg shadow-sm text-sm font-semibold bg-white transition-all duration-200"
                                  style={{
                                    borderColor: '#827F7F30',
                                    color: '#827F7F',
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = '#F0EFEE'
                                    e.currentTarget.style.borderColor = '#3E3F40'
                                    e.currentTarget.style.color = '#000000'
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = '#FFFFFF'
                                    e.currentTarget.style.borderColor = '#827F7F30'
                                    e.currentTarget.style.color = '#827F7F'
                                  }}
                                >
                                  <Edit className="w-4 h-4" />
                                  <span>Editar</span>
                                </button>

                                {form.isPublished ? (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleUnpublishForm(form.id, form.title)
                                    }}
                                    className="flex items-center justify-center gap-2 h-10 px-4 border-2 rounded-lg shadow-sm text-sm font-semibold bg-white transition-all duration-200"
                                    style={{
                                      borderColor: '#827F7F30',
                                      color: '#827F7F',
                                    }}
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.backgroundColor = '#F0EFEE'
                                      e.currentTarget.style.borderColor = '#3E3F40'
                                      e.currentTarget.style.color = '#000000'
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.backgroundColor = '#FFFFFF'
                                      e.currentTarget.style.borderColor = '#827F7F30'
                                      e.currentTarget.style.color = '#827F7F'
                                    }}
                                  >
                                    <Eye className="w-4 h-4" />
                                    <span>Despublicar</span>
                                  </button>
                                ) : (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handlePublishForm(form.id, form.title)
                                    }}
                                    className="flex items-center justify-center gap-2 h-10 px-4 border-2 rounded-lg shadow-sm text-sm font-semibold bg-white transition-all duration-200"
                                    style={{
                                      borderColor: '#059669',
                                      backgroundColor: '#059669',
                                      color: '#FFFFFF',
                                    }}
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.backgroundColor = '#047857'
                                      e.currentTarget.style.borderColor = '#047857'
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.backgroundColor = '#059669'
                                      e.currentTarget.style.borderColor = '#059669'
                                    }}
                                  >
                                    <Send className="w-4 h-4" />
                                    <span>Publicar</span>
                                  </button>
                                )}

                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleDeleteForm(form.id, form.title)
                                  }}
                                  className="flex items-center justify-center gap-2 h-10 px-4 border-2 rounded-lg shadow-sm text-sm font-semibold bg-white transition-all duration-200"
                                  style={{
                                    borderColor: '#DC2626',
                                    backgroundColor: '#DC2626',
                                    color: '#FFFFFF',
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = '#B91C1C'
                                    e.currentTarget.style.borderColor = '#B91C1C'
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = '#DC2626'
                                    e.currentTarget.style.borderColor = '#DC2626'
                                  }}
                                >
                                  <Trash2 className="w-4 h-4" />
                                  <span>Excluir</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* Visualização em Grid */
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredForms.map((form) => {
                      // Usar estatísticas reais do backend (mesmo que na lista)
                      const realStats = formsStats[form.id] || {
                        total: 0,
                        pending: 0,
                        approved: 0,
                        rejected: 0,
                        unread: 0,
                        todaySubmissions: 0,
                        requiresApproval: false
                      };

                      return (
                      <div key={form.id} className="group rounded-lg shadow-md border hover:shadow-lg transition-all duration-200 overflow-hidden" style={{ backgroundColor: '#FFFFFF', borderColor: '#827F7F' }}>
                        <div className="p-6">
                          {/* Header do card com ícone e título */}
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center space-x-3 flex-1 min-w-0">
                              <div className="h-12 w-12 rounded-lg flex items-center justify-center flex-shrink-0 shadow-md" style={{ backgroundColor: '#3E3F40' }}>
                                <FileText className="h-6 w-6 text-white" />
                              </div>
                              <div className="flex flex-col space-y-1 flex-1 min-w-0">
                                <h3 className="font-semibold truncate text-lg" style={{ color: '#000000' }}>{form.title}</h3>
                                <p className="text-sm line-clamp-2" style={{ color: '#827F7F' }}>{form.description || 'Sem descrição'}</p>
                              </div>
                            </div>
                          </div>

                          {/* Status e informações do formulário */}
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center space-x-2">
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium text-white" 
                                    style={{ backgroundColor: form.isPublished ? '#059669' : '#3E3F40' }}>
                                {getStatusText(form)}
                              </span>
                              {(form.formSchema?.fields?.length || 0) === 0 && (
                                <span className="px-2.5 py-0.5 text-white text-xs font-medium rounded-full" style={{ backgroundColor: '#DC2626' }}>
                                  Vazio
                                </span>
                              )}
                            </div>
                            <div className="text-xs" style={{ color: '#827F7F' }}>
                              {form.formSchema?.fields?.length || 0} campo{(form.formSchema?.fields?.length || 0) !== 1 ? 's' : ''}
                            </div>
                          </div>

                          {/* Data de criação */}
                          <div className="flex items-center space-x-2 text-xs mb-4" style={{ color: '#827F7F' }}>
                            <Calendar className="h-4 w-4" />
                            <span>Criado em {new Date(form.createdAt).toLocaleDateString('pt-BR')}</span>
                          </div>

                          {/* Botões de ação refinados */}
                          <div className="space-y-2">
                            {/* Botões principais - mais compactos */}
                            <div className="grid grid-cols-2 gap-2">
                              <a
                                href={`${APP_CONFIG.SUBMISSION_URL}/form/${form.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`flex items-center justify-center space-x-1.5 px-3 py-2 rounded-md text-xs font-medium transition-all duration-200 ${
                                  (form.formSchema?.fields?.length || 0) === 0 
                                    ? 'cursor-not-allowed opacity-50' 
                                    : 'hover:opacity-90'
                                }`}
                                style={{ 
                                  backgroundColor: (form.formSchema?.fields?.length || 0) === 0 ? '#B0B0B0' : '#2563EB',
                                  color: '#FFFFFF'
                                }}
                                onClick={(e) => {
                                  if ((form.formSchema?.fields?.length || 0) === 0) {
                                    e.preventDefault();
                                    toast.error('Este formulário não possui campos configurados');
                                  }
                                }}
                              >
                                <Send className="h-3.5 w-3.5" />
                                <span>Responder</span>
                              </a>
                              <Link
                                to={`/forms/builder/${form.id}`}
                                className="flex items-center justify-center space-x-1.5 px-3 py-2 rounded-md text-xs font-medium transition-all duration-200 hover:bg-gray-50"
                                style={{ color: '#827F7F' }}
                              >
                                <Edit className="h-3.5 w-3.5" />
                                <span>Editar</span>
                              </Link>
                            </div>
                            
                            {/* Botões secundários - mais compactos */}
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                onClick={() => navigate(`/forms/${form.id}/table`)}
                                className="flex items-center justify-center space-x-1.5 px-3 py-2 rounded-md text-xs font-medium transition-all duration-200 hover:bg-gray-50"
                                style={{ color: '#827F7F' }}
                                title="Ver respostas em tabela"
                              >
                                <Table className="h-3.5 w-3.5" />
                                <span>Tabela</span>
                              </button>
                              <button
                                onClick={() => navigate(`/forms/${form.id}/inbox`)}
                                className="relative flex items-center justify-center space-x-1.5 px-3 py-2 rounded-md text-xs font-medium transition-all duration-200 hover:bg-gray-50"
                                style={{ color: '#827F7F' }}
                                title="Ver caixa de entrada"
                              >
                                <Inbox className="h-3.5 w-3.5" />
                                <span>Inbox</span>
                                {realStats.unread > 0 && (
                                  <span 
                                    className="absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white rounded-full"
                                    style={{ backgroundColor: '#DC2626' }}
                                  >
                                    {realStats.unread}
                                  </span>
                                )}
                              </button>
                            </div>
                            
                            {/* Botões de publicação e exclusão - mais compactos */}
                            <div className="grid grid-cols-2 gap-2">
                              {form.isPublished ? (
                                <button
                                  onClick={() => handleUnpublishForm(form.id, form.title)}
                                  className="flex items-center justify-center space-x-1.5 px-3 py-2 rounded-md text-xs font-medium transition-all duration-200 hover:bg-gray-50"
                                  style={{ color: '#827F7F' }}
                                  title="Despublicar formulário"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>Despublicar</span>
                                </button>
                              ) : (
                                <button
                                  onClick={() => handlePublishForm(form.id, form.title)}
                                  className="flex items-center justify-center space-x-1.5 px-3 py-2 rounded-md text-xs font-medium transition-all duration-200 hover:opacity-90"
                                  style={{ backgroundColor: '#059669', color: '#FFFFFF' }}
                                  title="Publicar formulário"
                                >
                                  <Send className="h-3.5 w-3.5" />
                                  <span>Publicar</span>
                                </button>
                              )}
                              <button 
                                onClick={() => handleDeleteForm(form.id, form.title)}
                                className="flex items-center justify-center space-x-1.5 px-3 py-2 rounded-md text-xs font-medium transition-all duration-200 hover:opacity-90"
                                style={{ backgroundColor: '#DC2626', color: '#FFFFFF' }}
                                title="Excluir formulário"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Excluir</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                )
              )}
          </main>
        </div>
      </div>
    </div>
  );
};
