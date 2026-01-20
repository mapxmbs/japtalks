import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, FileText, Edit, Trash2, Eye, Send, RefreshCw, Search, Calendar, Clock, CheckCircle, AlertCircle, Table, Inbox, Grid3X3, List, Activity, Settings } from 'lucide-react';
import { PageTransition, FormCardSkeletonGrid } from '../../components/ui';
import { Form } from '../../types/form';
import { formService } from '../../services/formService';
import { sectorService, Sector } from '../../services/sectorService';
import { formStatsService, FormStats } from '../../services/formStatsService';
import { Sidebar } from '../../components/dashboard/Sidebar';
import { StatsCard } from '../../components/ui/StatsCard';
import { useAuth } from '../../contexts/AuthContext';
import { APP_CONFIG } from '@japhub/shared';
import toast from 'react-hot-toast';

export const ManageForms: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const isRefetchingRef = useRef(false);
  const statsCacheRef = useRef<{ data: Record<string, any>; timestamp: number } | null>(null);
  const STATS_CACHE_DURATION = 2 * 60 * 1000;
  
  const [formsData, setFormsData] = useState<Form[]>([]);
  const [sectorsData, setSectorsData] = useState<Sector[]>([]);
  const [formsStats, setFormsStats] = useState<Record<string, FormStats>>({});
  const [formsLoading, setFormsLoading] = useState({ isLoading: true });
  const [sectorsLoading, setSectorsLoading] = useState({ isLoading: true });
  const [statsLoading, setStatsLoading] = useState({ isLoading: true });
  const [formsError, setFormsError] = useState<{ error: Error | null, hasError: boolean, retryCount: number }>({ error: null, hasError: false, retryCount: 0 });
  const [sectorsError, setSectorsError] = useState<{ error: Error | null, hasError: boolean, retryCount: number }>({ error: null, hasError: false, retryCount: 0 });
  const [statsError, setStatsError] = useState<{ error: Error | null, hasError: boolean, retryCount: number }>({ error: null, hasError: false, retryCount: 0 });

  const loadStats = useCallback(async (forms: Form[]) => {
    if (forms.length === 0) return;
    
    const cached = statsCacheRef.current;
    const formIds = forms.map(form => form.id).sort();
    const cacheKey = `stats_${formIds.join(',')}`;
    
    if (cached && 
        cached.timestamp && 
        Date.now() - cached.timestamp < STATS_CACHE_DURATION &&
        cached.data[cacheKey]) {
      setFormsStats(cached.data[cacheKey]);
      return;
    }
    
    try {
      setStatsLoading({ isLoading: true });
      const stats = await formStatsService.getMultipleFormStats(formIds);
      setFormsStats(stats);
      statsCacheRef.current = {
        data: { [cacheKey]: stats },
        timestamp: Date.now()
      };
    } catch (error) {
      setStatsError({ error: error as Error, hasError: true, retryCount: 0 });
    } finally {
      setStatsLoading({ isLoading: false });
    }
  }, []);

  useEffect(() => {
    if (isRefetchingRef.current) return;
    isRefetchingRef.current = true;
    
    const loadData = async () => {
      try {
        setFormsLoading({ isLoading: true });
        const forms = await formService.getForms();
        setFormsData(forms);
      } catch (error) {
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
        setSectorsError({ error: error as Error, hasError: true, retryCount: 0 });
      } finally {
        setSectorsLoading({ isLoading: false });
      }
    };

    const loadAllData = async () => {
      await loadData();
      await loadSectors();
      isRefetchingRef.current = false;
    };

    loadAllData();
  }, []);

  useEffect(() => {
    if (formsData.length > 0) {
      loadStats(formsData);
    }
  }, [formsData, loadStats]);

  const refetchForms = async () => {
    if (isRefetchingRef.current) return;
    isRefetchingRef.current = true;
    
    try {
      setFormsLoading({ isLoading: true });
      const forms = await formService.getForms();
      setFormsData(forms);
    } catch (error) {
      console.error('Erro ao recarregar formulários:', error);
    } finally {
      setFormsLoading({ isLoading: false });
      isRefetchingRef.current = false;
    }
  };

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({ status: 'all' });
  
  const forms = formsData || [];
  const sectors = sectorsData || [];
  
  const filteredForms = forms.filter(form => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = (
        form.title.toLowerCase().includes(searchLower) ||
        (form.description && form.description.toLowerCase().includes(searchLower)) ||
        (typeof form.createdBy === 'string' ? form.createdBy.toLowerCase().includes(searchLower) : false)
      );
      if (!matchesSearch) return false;
    }
    
    if (filters.status === 'published') {
      return form.isPublished === true;
    } else if (filters.status === 'draft') {
      return form.isPublished === false;
    }
    
    return true;
  });
  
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
      toast.error('Erro ao atualizar formulários');
    } finally {
      setIsRefreshing(false);
    }
  };

  const isLoading = formsLoading.isLoading || sectorsLoading.isLoading || statsLoading.isLoading;

  const getFormStats = () => {
    const total = forms.length;
    const published = forms.filter(f => f.isPublished).length;
    const drafts = total - published;
    const emptyForms = forms.filter(f => (f.formSchema?.fields?.length || 0) === 0).length;
    return { total, published, drafts, emptyForms };
  };

  const stats = getFormStats();

  const handleDeleteForm = async (formId: string, formTitle: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir o formulário "${formTitle}"?\n\nEsta ação não pode ser desfeita.`)) {
      return;
    }

    try {
      await formService.deleteForm(formId);
      setFormsData(prev => prev.filter(form => form.id !== formId));
      toast.success('Formulário excluído com sucesso!');
    } catch (error: any) {
      toast.error('Erro ao excluir formulário');
      await refetchForms();
    }
  };

  const handlePublishForm = async (formId: string, formTitle: string) => {
    try {
      await formService.publishForm(formId);
      setFormsData(prev => prev.map(form => 
        form.id === formId ? { ...form, isPublished: true } : form
      ));
      toast.success(`Formulário "${formTitle}" publicado com sucesso!`);
    } catch (error: any) {
      toast.error('Erro ao publicar formulário');
      await refetchForms();
    }
  };

  const handleUnpublishForm = async (formId: string, formTitle: string) => {
    if (!window.confirm(`Tem certeza que deseja despublicar o formulário "${formTitle}"?`)) {
      return;
    }
    
    try {
      await formService.unpublishForm(formId);
      setFormsData(prev => prev.map(form => 
        form.id === formId ? { ...form, isPublished: false } : form
      ));
      toast.success(`Formulário "${formTitle}" despublicado com sucesso!`);
    } catch (error: any) {
      toast.error('Erro ao despublicar formulário');
      await refetchForms();
    }
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-japhub-gray-light">
        <div className="flex">
          <Sidebar user={user} />
        <div className="flex-1 flex flex-col min-w-0">
          <main className="flex-1 overflow-y-auto">
            <div className="p-6 lg:p-8 xl:p-10">
              <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="relative">
                  <div className="absolute inset-0 bg-gray-50 rounded-3xl -z-10" />
                  <div className="relative bg-white rounded-3xl border-2 border-gray-200 p-8 shadow-lg">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-xl bg-japhub-gray-dark flex items-center justify-center shadow-md">
                          <Settings className="w-7 h-7 text-white" />
                        </div>
                        <div>
                          <h1 className="text-3xl font-extrabold text-japhub-black mb-1">
                            Gerenciar Formulários
                          </h1>
                          <p className="text-base text-japhub-gray-medium">
                            Crie, edite e gerencie todos os seus formulários
                          </p>
                        </div>
                      </div>
                      <Link
                        to="/forms/builder/new"
                        className="btn-primary px-6 py-3 flex items-center gap-2"
                      >
                        <Plus className="w-5 h-5" />
                        <span>Criar Formulário</span>
                      </Link>
                    </div>

                    {/* Estatísticas */}
                    {formsLoading.isLoading ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                        {Array.from({ length: 4 }).map((_, i) => (
                          <div key={i} className="card p-6">
                            <div className="h-20 bg-gray-200 rounded-lg animate-pulse" />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                        <StatsCard
                          icon={FileText}
                          label="Total de Formulários"
                          value={stats.total}
                          variant="neutral"
                        />
                        <StatsCard
                          icon={CheckCircle}
                          label="Publicados"
                          value={stats.published}
                          variant="success"
                        />
                        <StatsCard
                          icon={Clock}
                          label="Rascunhos"
                          value={stats.drafts}
                          variant="neutral"
                        />
                        <StatsCard
                          icon={AlertCircle}
                          label="Vazios"
                          value={stats.emptyForms}
                          variant="error"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Search and Filters */}
                <div className="bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-sm">
                  {/* Search Bar */}
                  <div className="mb-6">
                    <div className="relative max-w-2xl">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-japhub-gray-medium" />
                      <input
                        type="text"
                        placeholder="Buscar formulários por título ou descrição..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="input pl-12"
                      />
                    </div>
                  </div>

                  {/* Filter Tabs and Controls */}
                  <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                    <div className="flex items-center gap-2 p-1 bg-gray-50 rounded-xl border-2 border-gray-200">
                      <button
                        onClick={() => setFilters({ ...filters, status: 'all' })}
                        className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                          filters.status === 'all' 
                            ? 'bg-japhub-gray-dark text-white shadow-md' 
                            : 'text-japhub-gray-dark hover:bg-gray-100'
                        }`}
                      >
                        Todos ({stats.total})
                      </button>
                      <button
                        onClick={() => setFilters({ ...filters, status: 'published' })}
                        className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                          filters.status === 'published' 
                            ? 'bg-accent-success text-white shadow-md' 
                            : 'text-japhub-gray-dark hover:bg-gray-100'
                        }`}
                      >
                        Publicados ({stats.published})
                      </button>
                      <button
                        onClick={() => setFilters({ ...filters, status: 'draft' })}
                        className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                          filters.status === 'draft' 
                            ? 'bg-japhub-gray-dark text-white shadow-md' 
                            : 'text-japhub-gray-dark hover:bg-gray-100'
                        }`}
                      >
                        Rascunhos ({stats.drafts})
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1 p-1 bg-gray-50 rounded-xl border-2 border-gray-200">
                        <button
                          onClick={() => setViewMode('list')}
                          className={`p-2.5 rounded-lg transition-all ${
                            viewMode === 'list' 
                              ? 'bg-japhub-gray-dark text-white shadow-md' 
                              : 'text-japhub-gray-dark hover:bg-gray-100'
                          }`}
                        >
                          <List className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => setViewMode('grid')}
                          className={`p-2.5 rounded-lg transition-all ${
                            viewMode === 'grid' 
                              ? 'bg-japhub-gray-dark text-white shadow-md' 
                              : 'text-japhub-gray-dark hover:bg-gray-100'
                          }`}
                        >
                          <Grid3X3 className="w-5 h-5" />
                        </button>
                      </div>
                      <button
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        className="btn-outline flex items-center gap-2"
                      >
                        <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                        <span>Atualizar</span>
                      </button>
                    </div>
                  </div>

                  {/* Results count */}
                  <div className="mt-4 text-sm text-japhub-gray-medium">
                    Exibindo <span className="font-bold text-japhub-black">{filteredForms.length}</span> de{' '}
                    <span className="font-bold text-japhub-black">{forms.length}</span> formulário(s)
                  </div>
                </div>

                {/* Forms List/Grid */}
                {forms.length === 0 ? (
                  <div className="bg-white rounded-2xl border-2 border-gray-200 p-16 text-center shadow-sm">
                    <div className="w-24 h-24 mx-auto mb-6 bg-gray-50 rounded-full flex items-center justify-center">
                      <FileText className="w-12 h-12 text-gray-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-japhub-black mb-3">
                      Nenhum formulário encontrado
                    </h3>
                    <p className="text-japhub-gray-medium mb-8 max-w-md mx-auto">
                      Crie seu primeiro formulário para começar a coletar respostas e dados de forma organizada.
                    </p>
                    <Link
                      to="/forms/builder/new"
                      className="btn-primary inline-flex items-center gap-2 px-8 py-4"
                    >
                      <Plus className="w-5 h-5" />
                      <span>Criar Primeiro Formulário</span>
                    </Link>
                  </div>
                ) : filteredForms.length === 0 ? (
                  <div className="bg-white rounded-2xl border-2 border-gray-200 p-16 text-center shadow-sm">
                    <div className="w-24 h-24 mx-auto mb-6 bg-gray-50 rounded-full flex items-center justify-center">
                      <Search className="w-12 h-12 text-gray-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-japhub-black mb-3">
                      Nenhum formulário encontrado
                    </h3>
                    <p className="text-japhub-gray-medium mb-8 max-w-md mx-auto">
                      Tente ajustar os filtros para encontrar o que procura.
                    </p>
                    <button
                      onClick={resetFilters}
                      className="btn-outline inline-flex items-center gap-2 px-8 py-4"
                    >
                      <span>Limpar Filtros</span>
                    </button>
                  </div>
                ) : viewMode === 'list' ? (
                  <div className="space-y-4">
                    {filteredForms.map((form) => {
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
                          className="group bg-white rounded-2xl border-2 border-gray-200 hover:border-gray-300 shadow-sm hover:shadow-lg transition-all duration-200 p-6"
                        >
                          <div className="flex items-start gap-6">
                            {/* Ícone */}
                            <div className={`w-14 h-14 rounded-xl flex items-center justify-center shadow-md flex-shrink-0 ${
                              requiresApproval ? 'bg-accent-success' : 'bg-japhub-gray-dark'
                            }`}>
                              <FileText className="w-7 h-7 text-white" />
                            </div>

                            {/* Informações */}
                            <div className="flex-1 min-w-0 pr-4">
                              <h3 className="text-lg font-bold text-japhub-black mb-2 break-words leading-tight">
                                {form.title}
                              </h3>
                              <div className="flex items-center gap-2 flex-wrap">
                                {form.isPublished ? (
                                  <span className="badge-success inline-flex items-center gap-1">
                                    <CheckCircle className="w-3 h-3" />
                                    Publicado
                                  </span>
                                ) : (
                                  <span className="badge-neutral inline-flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    Rascunho
                                  </span>
                                )}
                                {requiresApproval && (
                                  <span className="badge-primary inline-flex items-center gap-1">
                                    <CheckCircle className="w-3 h-3" />
                                    Com Aprovação
                                  </span>
                                )}
                                {hasActivity && (
                                  <span className="bg-accent-success text-white px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1">
                                    <Activity className="w-3 h-3" />
                                    {realStats.todaySubmissions}
                                  </span>
                                )}
                                {(form.formSchema?.fields?.length || 0) === 0 && (
                                  <span className="badge-danger inline-flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3" />
                                    Vazio
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Estatísticas */}
                            <div className="text-center px-4 border-l-2 border-gray-200 flex-shrink-0">
                              <div className="text-3xl font-bold text-japhub-black">{realStats.total}</div>
                              <div className="text-xs text-japhub-gray-medium font-semibold">envios</div>
                            </div>

                            {/* Data */}
                            <div className="text-center px-4 border-l-2 border-gray-200 flex-shrink-0">
                              <div className="flex items-center gap-2 text-sm text-japhub-gray-medium whitespace-nowrap">
                                <Calendar className="w-4 h-4" />
                                <span>{new Date(form.createdAt).toLocaleDateString('pt-BR')}</span>
                              </div>
                            </div>

                            {/* Ações */}
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <button
                                onClick={() => navigate(`/forms/${form.id}/inbox`)}
                                className="relative flex items-center gap-1.5 px-4 py-2.5 rounded-xl border-2 border-gray-200 bg-white text-japhub-gray-dark hover:bg-gray-50 hover:border-accent-info hover:text-accent-info transition-all duration-200 font-bold text-sm shadow-sm hover:shadow-md"
                              >
                                <Inbox className="w-4 h-4" />
                                <span className="whitespace-nowrap">Inbox</span>
                                {realStats.unread > 0 && (
                                  <span className="absolute -top-2 -right-2 w-6 h-6 bg-accent-info text-white rounded-full text-xs font-bold flex items-center justify-center border-2 border-white shadow-lg">
                                    {realStats.unread}
                                  </span>
                                )}
                              </button>
                              <button
                                onClick={() => navigate(`/forms/${form.id}/table`)}
                                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border-2 border-gray-200 bg-white text-japhub-gray-dark hover:bg-gray-50 hover:border-japhub-gray-dark hover:text-japhub-black transition-all duration-200 font-bold text-sm shadow-sm hover:shadow-md"
                              >
                                <Table className="w-4 h-4" />
                                <span className="whitespace-nowrap">Tabela</span>
                              </button>
                              <button
                                onClick={() => navigate(`/forms/builder/${form.id}`)}
                                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border-2 border-japhub-gray-dark bg-japhub-gray-dark text-white hover:bg-black hover:border-black transition-all duration-200 font-bold text-sm shadow-lg hover:shadow-xl"
                              >
                                <Edit className="w-4 h-4" />
                                <span className="whitespace-nowrap">Editar</span>
                              </button>
                              {form.isPublished ? (
                                <button
                                  onClick={() => handleUnpublishForm(form.id, form.title)}
                                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border-2 border-gray-200 bg-white text-japhub-gray-dark hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 font-bold text-sm shadow-sm hover:shadow-md"
                                >
                                  <Eye className="w-4 h-4" />
                                  <span className="whitespace-nowrap">Despublicar</span>
                                </button>
                              ) : (
                                <button
                                  onClick={() => handlePublishForm(form.id, form.title)}
                                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border-2 border-accent-success bg-accent-success text-white hover:bg-green-700 hover:border-green-700 transition-all duration-200 font-bold text-sm shadow-lg hover:shadow-xl"
                                >
                                  <Send className="w-4 h-4" />
                                  <span className="whitespace-nowrap">Publicar</span>
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteForm(form.id, form.title)}
                                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border-2 border-accent-error bg-accent-error text-white hover:bg-red-700 hover:border-red-700 transition-all duration-200 font-bold text-sm shadow-lg hover:shadow-xl"
                              >
                                <Trash2 className="w-4 h-4" />
                                <span className="whitespace-nowrap">Excluir</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredForms.map((form) => {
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
                        <div
                          key={form.id}
                          className="group bg-white rounded-2xl border-2 border-gray-200 hover:border-gray-300 shadow-sm hover:shadow-lg transition-all duration-200 p-6"
                        >
                          {/* Header */}
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <div className="w-12 h-12 rounded-xl bg-japhub-gray-dark flex items-center justify-center shadow-md flex-shrink-0">
                                <FileText className="w-6 h-6 text-white" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <h3 className="font-bold text-japhub-black mb-1 break-words">{form.title}</h3>
                                <p className="text-sm text-japhub-gray-medium line-clamp-2">{form.description || 'Sem descrição'}</p>
                              </div>
                            </div>
                          </div>

                          {/* Status */}
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2 flex-wrap">
                              {form.isPublished ? (
                                <span className="badge-success text-xs">Publicado</span>
                              ) : (
                                <span className="badge-neutral text-xs">Rascunho</span>
                              )}
                              {(form.formSchema?.fields?.length || 0) === 0 && (
                                <span className="badge-danger text-xs">Vazio</span>
                              )}
                            </div>
                            <div className="text-xs text-japhub-gray-medium">
                              {form.formSchema?.fields?.length || 0} campo(s)
                            </div>
                          </div>

                          {/* Data */}
                          <div className="flex items-center gap-2 text-xs text-japhub-gray-medium mb-4">
                            <Calendar className="w-4 h-4" />
                            <span>Criado em {new Date(form.createdAt).toLocaleDateString('pt-BR')}</span>
                          </div>

                          {/* Ações */}
                          <div className="space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              <a
                                href={`${APP_CONFIG.SUBMISSION_URL}/form/${form.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 font-semibold text-xs transition-all duration-200 ${
                                  (form.formSchema?.fields?.length || 0) === 0 
                                    ? 'opacity-50 cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400' 
                                    : 'border-accent-info bg-accent-info text-white hover:bg-blue-700 hover:border-blue-700 shadow-md hover:shadow-lg'
                                }`}
                                onClick={(e) => {
                                  if ((form.formSchema?.fields?.length || 0) === 0) {
                                    e.preventDefault();
                                    toast.error('Este formulário não possui campos configurados');
                                  }
                                }}
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>Responder</span>
                              </a>
                              <Link
                                to={`/forms/builder/${form.id}`}
                                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 border-japhub-gray-dark bg-japhub-gray-dark text-white hover:bg-black hover:border-black font-semibold text-xs transition-all duration-200 shadow-md hover:shadow-lg"
                              >
                                <Edit className="w-3.5 h-3.5" />
                                <span>Editar</span>
                              </Link>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                onClick={() => navigate(`/forms/${form.id}/table`)}
                                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 border-gray-200 bg-white text-japhub-gray-dark hover:bg-gray-50 hover:border-gray-300 font-semibold text-xs transition-all duration-200"
                              >
                                <Table className="w-3.5 h-3.5" />
                                <span>Tabela</span>
                              </button>
                              <button
                                onClick={() => navigate(`/forms/${form.id}/inbox`)}
                                className="relative flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 border-gray-200 bg-white text-japhub-gray-dark hover:bg-gray-50 hover:border-gray-300 font-semibold text-xs transition-all duration-200"
                              >
                                <Inbox className="w-3.5 h-3.5" />
                                <span>Inbox</span>
                                {realStats.unread > 0 && (
                                  <span className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 bg-accent-info text-white rounded-full text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-md">
                                    {realStats.unread}
                                  </span>
                                )}
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              {form.isPublished ? (
                                <button
                                  onClick={() => handleUnpublishForm(form.id, form.title)}
                                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 border-gray-200 bg-white text-japhub-gray-dark hover:bg-gray-50 hover:border-gray-300 font-semibold text-xs transition-all duration-200"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Despublicar</span>
                                </button>
                              ) : (
                                <button
                                  onClick={() => handlePublishForm(form.id, form.title)}
                                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 border-accent-success bg-accent-success text-white hover:bg-green-700 hover:border-green-700 font-semibold text-xs transition-all duration-200 shadow-md hover:shadow-lg"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>Publicar</span>
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteForm(form.id, form.title)}
                                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 border-accent-error bg-accent-error text-white hover:bg-red-700 hover:border-red-700 font-semibold text-xs transition-all duration-200 shadow-md hover:shadow-lg"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Excluir</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
      </div>
    </PageTransition>
  );
};
