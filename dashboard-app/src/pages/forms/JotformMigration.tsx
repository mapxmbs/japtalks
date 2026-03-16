import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  ArrowRight, 
  CheckCircle, 
  X, 
  Loader2, 
  AlertCircle, 
  FileText,
  CheckCircle2,
  AlertTriangle,
  Info,
  Download,
  RefreshCw,
  Save,
  Trash2,
  Search,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  XCircle,
  Settings2,
  Eye,
  Tag
} from 'lucide-react';
import { jotformService, JotFormForm, JotFormFormDetails, ImportResult, JotFormLabel } from '../../services/jotformService';
import { Sidebar } from '../../components/dashboard/Sidebar';
import { PageTransition } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

type Step = 1 | 2 | 3 | 4;

// Chaves para localStorage
const STORAGE_KEY_API_KEY = 'jotform_api_key';
const STORAGE_KEY_CUSTOM_DOMAIN = 'jotform_custom_domain';

const JOTFORM_TYPE_LABELS: Record<string, string> = {
  'control_textbox': 'Texto',
  'control_textarea': 'Texto longo',
  'control_email': 'Email',
  'control_phone': 'Telefone',
  'control_url': 'URL',
  'control_dropdown': 'Seleção',
  'control_radio': 'Escolha única',
  'control_checkbox': 'Múltipla escolha',
  'control_datetime': 'Data e hora',
  'control_date': 'Data',
  'control_time': 'Hora',
  'control_fileupload': 'Upload de arquivo',
  'control_number': 'Número',
  'control_currency': 'Moeda',
  'control_signature': 'Assinatura',
  'control_fullname': 'Nome completo',
  'control_address': 'Endereço',
  'control_rating': 'Avaliação',
  'control_yesno': 'Sim/Não',
  'control_hidden': 'Oculto',
  'control_geolocation': 'Geolocalização',
  'control_birthdate': 'Data de nascimento',
  'control_matrix': 'Tabela/Matriz',
  'control_slider': 'Slider',
  'control_scale': 'Escala',
  'control_star': 'Estrelas',
  'control_terms': 'Termos',
  'control_image': 'Imagem',
  'control_listbox': 'Lista',
  'control_password': 'Senha',
};

const IGNORED_JOTFORM_TYPES = ['control_pagebreak', 'control_button', 'control_captcha'];

export interface ImportOptions {
  importIntegrations: boolean;
  importConditionalLogic: boolean;
  importAsPublished: boolean;
  labelName?: string;
  labelColor?: string;
}

export const JotformMigration: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [apiKey, setApiKey] = useState('');
  const [customDomain, setCustomDomain] = useState('');
  const [saveApiKey, setSaveApiKey] = useState(true); // Checkbox para salvar API key
  const [hasSavedApiKey, setHasSavedApiKey] = useState(false); // Indica se há chave salva
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [forms, setForms] = useState<JotFormForm[]>([]);
  const [selectedForms, setSelectedForms] = useState<Set<string>>(new Set());
  const [formDetails, setFormDetails] = useState<Record<string, JotFormFormDetails>>({});
  const [loadingForms, setLoadingForms] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResults, setImportResults] = useState<Array<ImportResult & { jotformFormId: string }>>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [importProgress, setImportProgress] = useState<{
    current: number;
    total: number;
    currentForm: string;
  } | null>(null);

  // Step 2: busca, filtro, ordenação
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ENABLED' | 'DISABLED'>('all');
  const [labelFilter, setLabelFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'title' | 'date' | 'count'>('title');
  const [detailsLoadingProgress, setDetailsLoadingProgress] = useState<{ loaded: number; total: number } | null>(null);

  // Step 3: opções de importação
  const [importOptions, setImportOptions] = useState<ImportOptions>({
    importIntegrations: true,
    importConditionalLogic: true,
    importAsPublished: true,
  });
  const [expandedPreviews, setExpandedPreviews] = useState<Set<string>>(new Set());

  // Atualização de integrações
  const [updatingIntegrations, setUpdatingIntegrations] = useState(false);
  const [updateIntegrationsProgress, setUpdateIntegrationsProgress] = useState<{
    current: number;
    total: number;
    currentForm: string;
  } | null>(null);
  const [updateIntegrationsResult, setUpdateIntegrationsResult] = useState<{
    results: Array<{
      japformFormId: string;
      japformTitle: string;
      jotformFormId: string;
      created: any[];
      skipped: string[];
      warnings: string[];
      errors: string[];
    }>;
    summary: {
      formsProcessed: number;
      integrationsCreated: number;
      integrationsSkipped: number;
      errors: number;
    };
  } | null>(null);

  // Refs para controle de cancelamento
  const abortControllerRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);

  // Cleanup quando o componente for desmontado
  useEffect(() => {
    isMountedRef.current = true;
    
    return () => {
      // Cleanup: cancelar requisições quando o componente for desmontado
      isMountedRef.current = false;
      
      if (abortControllerRef.current) {
        console.log('🛑 [JotformMigration] Cancelando requisições pendentes ao desmontar componente');
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      
      // Resetar estados para evitar atualizações em componente desmontado
      setImporting(false);
      setLoadingForms(false);
      setImportProgress(null);
    };
  }, []);

  // Carregar chave de API salva ao montar o componente
  useEffect(() => {
    const savedApiKey = localStorage.getItem(STORAGE_KEY_API_KEY);
    const savedCustomDomain = localStorage.getItem(STORAGE_KEY_CUSTOM_DOMAIN);
    
    if (savedApiKey) {
      setApiKey(savedApiKey);
      setHasSavedApiKey(true);
    }
    
    if (savedCustomDomain) {
      setCustomDomain(savedCustomDomain);
    }
  }, []);

  // Lista de labels únicas disponíveis
  const availableLabels = useMemo(() => {
    const labelsMap = new Map<string, JotFormLabel>();
    for (const form of forms) {
      if (form.labels) {
        for (const label of form.labels) {
          if (!labelsMap.has(label.id)) {
            labelsMap.set(label.id, label);
          }
        }
      }
    }
    return Array.from(labelsMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [forms]);

  // Formulários filtrados e ordenados
  const filteredForms = useMemo(() => {
    let result = [...forms];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(f => f.title.toLowerCase().includes(query));
    }

    if (statusFilter !== 'all') {
      result = result.filter(f => f.status === statusFilter);
    }

    if (labelFilter !== 'all') {
      if (labelFilter === '_none') {
        result = result.filter(f => !f.labels || f.labels.length === 0);
      } else {
        result = result.filter(f => f.labels?.some(l => l.id === labelFilter));
      }
    }

    result.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'date') return new Date(b.updatedAt || '').getTime() - new Date(a.updatedAt || '').getTime();
      if (sortBy === 'count') return (b.count || 0) - (a.count || 0);
      return 0;
    });

    return result;
  }, [forms, searchQuery, statusFilter, labelFilter, sortBy]);

  const togglePreview = (formId: string) => {
    setExpandedPreviews(prev => {
      const newSet = new Set(prev);
      if (newSet.has(formId)) {
        newSet.delete(formId);
      } else {
        newSet.add(formId);
      }
      return newSet;
    });
  };

  // Função para limpar chave de API salva
  const clearSavedApiKey = () => {
    localStorage.removeItem(STORAGE_KEY_API_KEY);
    localStorage.removeItem(STORAGE_KEY_CUSTOM_DOMAIN);
    setApiKey('');
    setHasSavedApiKey(false);
    toast.success('Chave de API removida!');
  };

  // Atualizar integrações de formulários já importados (um a um com progresso)
  const handleUpdateIntegrations = async () => {
    if (updatingIntegrations) return;
    if (!apiKey.trim()) {
      toast.error('Conecte-se ao JotForm primeiro');
      return;
    }

    setUpdatingIntegrations(true);
    setUpdateIntegrationsResult(null);
    setUpdateIntegrationsProgress(null);

    try {
      // 1. Buscar lista de formulários importados
      const importedForms = await jotformService.getImportedForms();

      if (importedForms.length === 0) {
        toast('Nenhum formulário importado do JotForm encontrado.', { icon: 'ℹ️' });
        setUpdatingIntegrations(false);
        return;
      }

      setUpdateIntegrationsProgress({ current: 0, total: importedForms.length, currentForm: '' });

      // 2. Processar cada formulário individualmente
      const results: Array<{
        japformFormId: string;
        japformTitle: string;
        jotformFormId: string;
        created: any[];
        skipped: string[];
        warnings: string[];
        errors: string[];
      }> = [];

      let totalCreated = 0;
      let totalSkipped = 0;
      let totalErrors = 0;

      for (let i = 0; i < importedForms.length; i++) {
        if (!isMountedRef.current) break;

        const form = importedForms[i];
        setUpdateIntegrationsProgress({
          current: i + 1,
          total: importedForms.length,
          currentForm: form.title
        });

        try {
          const result = await jotformService.updateFormIntegrations(form.id, apiKey, customDomain);
          results.push({
            japformFormId: form.id,
            japformTitle: form.title,
            jotformFormId: form.jotformFormId,
            created: result.created || [],
            skipped: result.skipped || [],
            warnings: result.warnings || [],
            errors: result.errors || []
          });
          totalCreated += (result.created || []).length;
          totalSkipped += (result.skipped || []).length;
          totalErrors += (result.errors || []).length;
        } catch (error: any) {
          results.push({
            japformFormId: form.id,
            japformTitle: form.title,
            jotformFormId: form.jotformFormId,
            created: [],
            skipped: [],
            warnings: [],
            errors: [error?.error?.userMessage || error?.message || 'Erro desconhecido']
          });
          totalErrors += 1;
        }
      }

      if (isMountedRef.current) {
        setUpdateIntegrationsResult({
          results,
          summary: {
            formsProcessed: results.length,
            integrationsCreated: totalCreated,
            integrationsSkipped: totalSkipped,
            errors: totalErrors
          }
        });

        if (totalCreated > 0) {
          toast.success(`${totalCreated} integração(ões) criada(s) com sucesso!`);
        } else if (totalErrors === 0) {
          toast('Todas as integrações já estavam atualizadas.', { icon: 'ℹ️' });
        }
        if (totalErrors > 0) {
          toast.error(`${totalErrors} erro(s) durante a atualização`);
        }
      }
    } catch (error: any) {
      const errorMessage = error?.error?.userMessage || error?.message || 'Erro ao atualizar integrações';
      toast.error(errorMessage);
    } finally {
      if (isMountedRef.current) {
        setUpdatingIntegrations(false);
        setUpdateIntegrationsProgress(null);
      }
    }
  };

  // Passo 1: Conectar
  const handleConnect = async () => {
    if (!apiKey.trim()) {
      toast.error('Por favor, insira a API key do JotForm');
      return;
    }

    setIsConnecting(true);
    setErrors([]);

    try {
      const connected = await jotformService.testConnection(apiKey, customDomain);
      if (connected) {
        setIsConnected(true);
        // Salvar chave de API se o checkbox estiver marcado
        if (saveApiKey && apiKey.trim()) {
          localStorage.setItem(STORAGE_KEY_API_KEY, apiKey.trim());
          if (customDomain.trim()) {
            localStorage.setItem(STORAGE_KEY_CUSTOM_DOMAIN, customDomain.trim());
          }
          setHasSavedApiKey(true);
          toast.success('Conectado ao JotForm com sucesso! Chave de API salva.');
        } else {
          toast.success('Conectado ao JotForm com sucesso!');
        }
      } else {
        let errorMsg = 'Falha ao conectar com JotForm. Verifique a API key e o domínio.';
        if (customDomain) {
          errorMsg += ' Para contas enterprise, tente deixar o campo de domínio em branco (a API geralmente usa api.jotform.com mesmo com domínio customizado).';
        }
        setErrors([errorMsg]);
        toast.error('Falha ao conectar com JotForm');
      }
    } catch (error: any) {
      let errorMessage = error?.error?.userMessage || error?.message || 'Erro ao conectar com JotForm';
      
      // Se for erro 404 e tiver domínio customizado, sugerir deixar em branco
      if (error?.error?.type === 'INVALID_DOMAIN' || (error?.status === 404 && customDomain)) {
        errorMessage = 'Erro 404: O domínio customizado pode não ter acesso à API. ' +
          'Para contas enterprise do JotForm, a API geralmente usa api.jotform.com mesmo com domínio customizado. ' +
          'Tente deixar o campo de domínio em branco.';
      }
      
      setErrors([errorMessage]);
      toast.error(errorMessage);
    } finally {
      setIsConnecting(false);
    }
  };

  // Passo 2: Carregar formulários
  useEffect(() => {
    if (currentStep === 2 && isConnected && apiKey) {
      loadForms();
    }
  }, [currentStep, isConnected, apiKey]);

  const loadForms = async () => {
    // Cancelar requisição anterior se existir
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Criar novo AbortController para esta operação
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    setLoadingForms(true);
    try {
      // Primeiro, carregar apenas a lista de formulários (rápido)
      const formsList = await jotformService.getForms(apiKey, customDomain, signal);
      
      // Verificar se foi cancelado ou componente desmontado
      if (signal.aborted || !isMountedRef.current) {
        return;
      }
      
      setForms(formsList);
      setLoadingForms(false);
      
      const BATCH_SIZE = 10;
      const detailsMap: Record<string, JotFormFormDetails> = {};
      setDetailsLoadingProgress({ loaded: 0, total: formsList.length });
      
      for (let i = 0; i < formsList.length; i += BATCH_SIZE) {
        if (signal.aborted || !isMountedRef.current) {
          return;
        }
        
        const batch = formsList.slice(i, i + BATCH_SIZE);
        const batchPromises = batch.map(form => 
          jotformService.getFormDetails(form.id, apiKey, customDomain, signal)
            .then(details => ({ formId: form.id, details }))
            .catch((error) => {
              if (error?.name === 'AbortError') {
                return { formId: form.id, details: null };
              }
              return { formId: form.id, details: null };
            })
        );
        
        const batchResults = await Promise.all(batchPromises);
        batchResults.forEach(({ formId, details }) => {
          if (details) {
            detailsMap[formId] = details;
          }
        });
        
        if (isMountedRef.current) {
          setFormDetails({ ...detailsMap });
          setDetailsLoadingProgress({ loaded: Math.min(i + BATCH_SIZE, formsList.length), total: formsList.length });
        }
        
        if (i + BATCH_SIZE < formsList.length) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
      
      if (isMountedRef.current) {
        setDetailsLoadingProgress(null);
      }
    } catch (error: any) {
      // Se foi cancelado, não mostrar erro
      if (signal.aborted || error?.name === 'AbortError') {
        return;
      }
      
      if (isMountedRef.current) {
        const errorMessage = error?.error?.userMessage || error?.message || 'Erro ao carregar formulários';
        toast.error(errorMessage);
        setLoadingForms(false);
      }
    }
  };

  const toggleFormSelection = (formId: string) => {
    setSelectedForms(prev => {
      const newSet = new Set(prev);
      if (newSet.has(formId)) {
        newSet.delete(formId);
      } else {
        newSet.add(formId);
      }
      return newSet;
    });
  };

  const selectAll = () => {
    setSelectedForms(new Set(filteredForms.map(f => f.id)));
  };

  const deselectAll = () => {
    setSelectedForms(new Set());
  };

  // Passo 4: Importar
  const handleImport = async () => {
    // Proteção contra múltiplos cliques
    if (importing) {
      toast('Importação já em andamento. Aguarde...', { icon: '⏳' });
      return;
    }

    if (selectedForms.size === 0) {
      toast.error('Selecione pelo menos um formulário para importar');
      return;
    }

    // Cancelar requisição anterior se existir
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Criar novo AbortController para esta importação
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    setImporting(true);
    setImportResults([]);
    const formIds = Array.from(selectedForms);
    setImportProgress({ current: 0, total: formIds.length, currentForm: '' });

    try {
      // Importar formulários um por um para mostrar progresso
      const results: Array<ImportResult & { jotformFormId: string }> = [];
      
      for (let i = 0; i < formIds.length; i++) {
        // Verificar se foi cancelado ou componente desmontado
        if (signal.aborted || !isMountedRef.current) {
          console.log('🛑 [JotformMigration] Importação cancelada', { 
            reason: signal.aborted ? 'abort signal' : 'component unmounted',
            completed: i,
            total: formIds.length 
          });
          break;
        }

        const formId = formIds[i];
        const form = forms.find(f => f.id === formId);
        
        if (isMountedRef.current) {
          setImportProgress({
            current: i + 1,
            total: formIds.length,
            currentForm: form?.title || formId
          });
        }

        try {
          // Incluir label do JotForm para mapeamento automático de setor
          const formImportOptions = { ...importOptions };
          const primaryLabel = form?.labels?.[0];
          if (primaryLabel) {
            formImportOptions.labelName = primaryLabel.name;
            formImportOptions.labelColor = primaryLabel.color;
          }

          const result = await jotformService.importForm(formId, apiKey, customDomain, signal, formImportOptions);
          results.push({
            ...result,
            jotformFormId: formId
          });
        } catch (error: any) {
          // Se foi cancelado, não adicionar erro e parar o loop
          if (signal.aborted || error?.name === 'AbortError') {
            console.log('🛑 [JotformMigration] Requisição cancelada durante importação', { formId });
            break;
          }
          
          // Tratar diferentes tipos de erro
          let errorMessage = 'Erro ao importar formulário';
          
          if (error?.error?.userMessage) {
            errorMessage = error.error.userMessage;
          } else if (error?.message) {
            errorMessage = error.message;
          }
          
          results.push({
            form: null as any,
            integrations: [],
            warnings: [],
            errors: [errorMessage],
            jotformFormId: formId
          });
        }
      }

      // Só atualizar resultados se ainda estiver montado e não foi cancelado
      if (isMountedRef.current && !signal.aborted) {
        setImportResults(results);

        const successCount = results.filter(r => r.form && r.errors.length === 0).length;
        const errorCount = results.filter(r => !r.form || r.errors.length > 0).length;

        if (successCount > 0) {
          toast.success(`${successCount} formulário(s) importado(s) com sucesso!`);
        }
        if (errorCount > 0) {
          toast.error(`${errorCount} formulário(s) falharam ao importar`);
        }
      }
    } catch (error: any) {
      // Se foi cancelado, não mostrar erro
      if (signal.aborted || error?.name === 'AbortError') {
        console.log('🛑 [JotformMigration] Importação cancelada');
        return;
      }
      
      if (isMountedRef.current) {
        let errorMessage = 'Erro ao importar formulários';
        
        if (error?.error?.userMessage) {
          errorMessage = error.error.userMessage;
        } else if (error?.message) {
          errorMessage = error.message;
        }
        
        toast.error(errorMessage);
      }
    } finally {
      if (isMountedRef.current) {
        setImporting(false);
        setImportProgress(null);
      }
      abortControllerRef.current = null;
    }
  };

  const nextStep = () => {
    if (currentStep === 1 && !isConnected) {
      toast.error('Conecte-se ao JotForm primeiro');
      return;
    }
    if (currentStep === 2 && selectedForms.size === 0) {
      toast.error('Selecione pelo menos um formulário');
      return;
    }
    setCurrentStep((prev) => Math.min(4, prev + 1) as Step);
  };

  const prevStep = () => {
    if (currentStep === 4 && (importing || importResults.length > 0)) {
      if (!window.confirm('Tem certeza que deseja voltar? Os resultados da importação serão perdidos.')) {
        return;
      }
      if (importing && abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      setImporting(false);
      setImportProgress(null);
    }
    setCurrentStep((prev) => Math.max(1, prev - 1) as Step);
  };

  const getStepStatus = (step: Step) => {
    if (step < currentStep) return 'completed';
    if (step === currentStep) return 'active';
    return 'pending';
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-japhub-gray-light">
        <div className="flex">
          <Sidebar user={user} />
          <div className="flex-1 flex flex-col min-w-0">
            <main className="flex-1 overflow-y-auto">
              <div className="p-6 lg:p-8 xl:p-10">
                <div className="max-w-6xl mx-auto">
            {/* Header */}
            <div className="mb-8">
              <button
                onClick={() => navigate('/forms/manage')}
                className="flex items-center justify-center p-2 rounded-lg text-japhub-gray-medium hover:text-japhub-black hover:bg-japhub-gray-light mb-4"
                title="Voltar para Formulários"
                aria-label="Voltar para Formulários"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <h1 className="text-3xl font-bold text-japhub-black">Migração do JotForm</h1>
              <p className="text-japhub-gray-medium mt-2">
                Importe seus formulários do JotForm para o JAPFORM
              </p>
            </div>

            {/* Progress Steps */}
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <div className="flex items-center justify-between">
                {[1, 2, 3, 4].map((step) => {
                  const status = getStepStatus(step as Step);
                  return (
                    <React.Fragment key={step}>
                      <div className="flex items-center">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                            status === 'completed'
                              ? 'bg-japhub-gray-dark text-white'
                              : status === 'active'
                              ? 'bg-japhub-gray-dark text-white'
                              : 'bg-gray-200 text-japhub-gray-medium'
                          }`}
                        >
                          {status === 'completed' ? (
                            <CheckCircle className="w-6 h-6" />
                          ) : (
                            step
                          )}
                        </div>
                        <div className="ml-3">
                          <div
                            className={`text-sm font-medium ${
                              status === 'active' ? 'text-japhub-gray-dark' : 'text-japhub-gray-medium'
                            }`}
                          >
                            {step === 1 && 'Conectar'}
                            {step === 2 && 'Selecionar'}
                            {step === 3 && 'Configurar'}
                            {step === 4 && 'Importar'}
                          </div>
                        </div>
                      </div>
                      {step < 4 && (
                        <div
                          className={`flex-1 h-1 mx-4 ${
                            status === 'completed' ? 'bg-japhub-gray-dark' : 'bg-gray-200'
                          }`}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Step Content */}
            <div className="bg-white rounded-lg shadow-sm p-8">
              {/* Step 1: Conectar */}
              {currentStep === 1 && (
                <div>
                  <h2 className="text-2xl font-semibold mb-4">Conectar com JotForm</h2>
                  <p className="text-japhub-gray-medium mb-6">
                    Insira sua API key do JotForm para começar a migração.
                  </p>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                        Domínio do JotForm (Enterprise)
                      </label>
                      <input
                        type="text"
                        value={customDomain}
                        onChange={(e) => setCustomDomain(e.target.value)}
                        placeholder="suaempresa.jotform.com (opcional)"
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-japhub-gray-dark focus:border-transparent"
                        disabled={isConnecting || isConnected}
                      />
                      <p className="text-xs text-japhub-gray-medium mt-2">
                        Domínio da sua conta enterprise do JotForm (ex: suaempresa.jotform.com).
                        Deixe em branco para usar a API padrão.
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-sm font-medium text-japhub-gray-dark">
                          API Key do JotForm
                        </label>
                        {hasSavedApiKey && (
                          <button
                            onClick={clearSavedApiKey}
                            className="text-xs text-red-600 hover:text-red-700 flex items-center"
                            type="button"
                            disabled={isConnecting || isConnected}
                          >
                            <Trash2 className="w-3 h-3 mr-1" />
                            Limpar chave salva
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          type="password"
                          value={apiKey}
                          onChange={(e) => setApiKey(e.target.value)}
                          placeholder="Cole sua API key aqui"
                          className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-japhub-gray-dark focus:border-transparent pr-10"
                          disabled={isConnecting || isConnected}
                        />
                        {hasSavedApiKey && apiKey && localStorage.getItem(STORAGE_KEY_API_KEY) === apiKey && (
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2" title="Chave carregada do armazenamento">
                            <CheckCircle2 className="w-5 h-5 text-green-500" />
                          </div>
                        )}
                      </div>
                      <div className="mt-2 space-y-1">
                        <p className="text-xs text-japhub-gray-medium">
                          Você pode encontrar sua API key em:{' '}
                          <a
                            href={`https://${customDomain || 'www.jotform.com'}/myaccount/api`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-japhub-gray-dark hover:underline"
                          >
                            JotForm Account Settings → API
                          </a>
                        </p>
                        <label className="flex items-center text-xs text-japhub-gray-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={saveApiKey}
                            onChange={(e) => setSaveApiKey(e.target.checked)}
                            className="mr-2 h-3 w-3 text-japhub-gray-dark"
                            disabled={isConnecting || isConnected}
                          />
                          <span className="flex items-center">
                            <Save className="w-3 h-3 mr-1" />
                            Salvar chave de API para uso futuro
                          </span>
                        </label>
                        {hasSavedApiKey && (
                          <p className="text-xs text-green-600 flex items-center">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Chave de API salva encontrada e carregada automaticamente
                          </p>
                        )}
                      </div>
                    </div>

                    {errors.length > 0 && (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                        {errors.map((error, index) => (
                          <div key={index} className="flex items-center text-red-800">
                            <AlertCircle className="w-5 h-5 mr-2" />
                            <span>{error}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {isConnected && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center">
                        <CheckCircle2 className="w-5 h-5 text-green-600 mr-2" />
                        <span className="text-green-800">Conectado com sucesso!</span>
                      </div>
                    )}

                    <button
                      onClick={handleConnect}
                      disabled={isConnecting || isConnected}
                      className="w-full bg-japhub-gray-dark text-white py-3 rounded-lg font-medium hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                      {isConnecting ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          Conectando...
                        </>
                      ) : isConnected ? (
                        <>
                          <CheckCircle2 className="w-5 h-5 mr-2" />
                          Conectado
                        </>
                      ) : (
                        'Conectar'
                      )}
                    </button>

                    {/* Botão para atualizar integrações de formulários já importados */}
                    {isConnected && (
                      <div className="mt-6 border-t border-gray-200 pt-6">
                        <h3 className="text-lg font-semibold text-japhub-black mb-2">
                          Atualizar Integrações
                        </h3>
                        <p className="text-sm text-japhub-gray-medium mb-4">
                          Busca integrações (Slack, N8N, Email, Google Sheets) no JotForm e adiciona nos formulários já importados, sem duplicar.
                        </p>
                        <button
                          onClick={handleUpdateIntegrations}
                          disabled={updatingIntegrations}
                          className="w-full bg-purple-600 text-white py-3 rounded-lg font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
                        >
                          {updatingIntegrations ? (
                            <>
                              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                              Atualizando integrações...
                            </>
                          ) : (
                            <>
                              <RefreshCw className="w-5 h-5 mr-2" />
                              Atualizar Integrações dos Formulários Importados
                            </>
                          )}
                        </button>

                        {/* Barra de progresso */}
                        {updatingIntegrations && updateIntegrationsProgress && (
                          <div className="mt-4">
                            <div className="flex justify-between text-sm text-japhub-gray-medium mb-2">
                              <span>Formulário {updateIntegrationsProgress.current} de {updateIntegrationsProgress.total}</span>
                              <span>{Math.round((updateIntegrationsProgress.current / updateIntegrationsProgress.total) * 100)}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2.5">
                              <div
                                className="bg-purple-600 h-2.5 rounded-full transition-all duration-300"
                                style={{ width: `${(updateIntegrationsProgress.current / updateIntegrationsProgress.total) * 100}%` }}
                              />
                            </div>
                            {updateIntegrationsProgress.currentForm && (
                              <p className="text-sm text-japhub-gray-medium mt-2 truncate">
                                {updateIntegrationsProgress.currentForm}
                              </p>
                            )}
                          </div>
                        )}

                        {/* Resultado da atualização */}
                        {updateIntegrationsResult && (
                          <div className="mt-4 space-y-3">
                            <div className="bg-japhub-gray-light border border-gray-200 rounded-lg p-4">
                              <div className="flex flex-wrap gap-3 text-sm">
                                <span className="flex items-center text-japhub-gray-dark font-medium">
                                  <FileText className="w-4 h-4 mr-1" />
                                  {updateIntegrationsResult.summary.formsProcessed} formulário(s)
                                </span>
                                {updateIntegrationsResult.summary.integrationsCreated > 0 && (
                                  <span className="flex items-center text-green-700 font-medium">
                                    <CheckCircle2 className="w-4 h-4 mr-1" />
                                    {updateIntegrationsResult.summary.integrationsCreated} integração(ões) criada(s)
                                  </span>
                                )}
                                {updateIntegrationsResult.summary.integrationsSkipped > 0 && (
                                  <span className="flex items-center text-japhub-gray-medium font-medium">
                                    <Info className="w-4 h-4 mr-1" />
                                    {updateIntegrationsResult.summary.integrationsSkipped} já existente(s)
                                  </span>
                                )}
                                {updateIntegrationsResult.summary.errors > 0 && (
                                  <span className="flex items-center text-red-600 font-medium">
                                    <AlertCircle className="w-4 h-4 mr-1" />
                                    {updateIntegrationsResult.summary.errors} erro(s)
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Detalhes por formulário (apenas os que tiveram alterações) */}
                            {updateIntegrationsResult.results
                              .filter(r => r.created.length > 0 || r.errors.length > 0 || r.warnings.length > 0)
                              .map((r, idx) => (
                                <div
                                  key={idx}
                                  className={`border rounded-lg p-3 text-sm ${
                                    r.errors.length > 0 ? 'border-red-200 bg-red-50' :
                                    r.created.length > 0 ? 'border-green-200 bg-green-50' :
                                    'border-yellow-200 bg-yellow-50'
                                  }`}
                                >
                                  <p className="font-semibold text-japhub-black">{r.japformTitle}</p>
                                  {r.created.length > 0 && (
                                    <p className="text-green-700 mt-1">
                                      + {r.created.length} integração(ões) criada(s): {r.created.map(c => (c.type as string)).join(', ')}
                                    </p>
                                  )}
                                  {r.warnings.map((w, i) => (
                                    <p key={i} className="text-yellow-700 mt-1 flex items-start">
                                      <AlertTriangle className="w-3.5 h-3.5 mr-1 mt-0.5 flex-shrink-0" />
                                      {w}
                                    </p>
                                  ))}
                                  {r.errors.map((e, i) => (
                                    <p key={i} className="text-red-700 mt-1 flex items-start">
                                      <AlertCircle className="w-3.5 h-3.5 mr-1 mt-0.5 flex-shrink-0" />
                                      {e}
                                    </p>
                                  ))}
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Step 2: Selecionar Formulários */}
              {currentStep === 2 && (
                <div>
                  <h2 className="text-2xl font-semibold mb-4">Selecionar Formulários</h2>
                  <p className="text-japhub-gray-medium mb-6">
                    Selecione os formulários que deseja importar para o JAPFORM.
                  </p>

                  {/* Busca, filtro e ordenação */}
                  <div className="flex flex-col sm:flex-row gap-3 mb-4">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 absolute left-4 top-1/2 transform -translate-y-1/2 text-japhub-gray-dark pointer-events-none" aria-hidden />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Buscar formulário por título..."
                        className="input-with-icon-left input-with-icon-right w-full py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-japhub-gray-dark focus:border-japhub-gray-dark text-sm bg-white text-japhub-black placeholder:text-japhub-gray-medium"
                      />
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery('')}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-japhub-gray-medium"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as 'all' | 'ENABLED' | 'DISABLED')}
                      className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-japhub-gray-dark focus:border-transparent"
                    >
                      <option value="all">Todos os status</option>
                      <option value="ENABLED">Ativos</option>
                      <option value="DISABLED">Inativos</option>
                    </select>
                    {availableLabels.length > 0 && (
                      <select
                        value={labelFilter}
                        onChange={(e) => setLabelFilter(e.target.value)}
                        className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-japhub-gray-dark focus:border-transparent"
                      >
                        <option value="all">Todas as etiquetas</option>
                        <option value="_none">Sem etiqueta</option>
                        {availableLabels.map(label => (
                          <option key={label.id} value={label.id}>{label.name}</option>
                        ))}
                      </select>
                    )}
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as 'title' | 'date' | 'count')}
                      className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-japhub-gray-dark focus:border-transparent"
                    >
                      <option value="title">Ordenar por título</option>
                      <option value="date">Ordenar por data</option>
                      <option value="count">Ordenar por submissões</option>
                    </select>
                  </div>

                  {/* Controles de seleção */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-4">
                      <button
                        onClick={selectAll}
                        className="text-sm text-japhub-gray-dark hover:text-japhub-gray-dark font-medium"
                      >
                        Selecionar todos
                      </button>
                      <button
                        onClick={deselectAll}
                        className="text-sm text-japhub-gray-medium hover:text-japhub-gray-dark font-medium"
                      >
                        Desmarcar todos
                      </button>
                    </div>
                    <div className="flex items-center gap-4">
                      {detailsLoadingProgress && detailsLoadingProgress.loaded < detailsLoadingProgress.total && (
                        <div className="flex items-center text-sm text-japhub-gray-medium">
                          <Loader2 className="w-3 h-3 animate-spin mr-1.5" />
                          Detalhes: {detailsLoadingProgress.loaded}/{detailsLoadingProgress.total}
                        </div>
                      )}
                      <div className="text-sm text-japhub-gray-medium">
                        {selectedForms.size} de {filteredForms.length} selecionados
                        {filteredForms.length !== forms.length && (
                          <span className="text-gray-400"> ({forms.length} total)</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {loadingForms ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="w-8 h-8 animate-spin text-japhub-gray-dark" />
                    </div>
                  ) : forms.length === 0 ? (
                    <div className="text-center py-12 text-japhub-gray-medium">
                      Nenhum formulário encontrado no JotForm
                    </div>
                  ) : filteredForms.length === 0 ? (
                    <div className="text-center py-8 text-japhub-gray-medium">
                      <Search className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                      <p>Nenhum formulário encontrado com os filtros aplicados</p>
                      <button
                        onClick={() => { setSearchQuery(''); setStatusFilter('all'); setLabelFilter('all'); }}
                        className="text-sm text-japhub-gray-dark hover:text-japhub-gray-dark mt-2"
                      >
                        Limpar filtros
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[32rem] overflow-y-auto pr-1">
                      {filteredForms.map((form) => {
                        const details = formDetails[form.id];
                        const isSelected = selectedForms.has(form.id);
                        return (
                          <div
                            key={form.id}
                            onClick={() => toggleFormSelection(form.id)}
                            className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                              isSelected
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 hover:border-gray-200'
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => toggleFormSelection(form.id)}
                                    className="mr-3 h-4 w-4 text-japhub-gray-dark flex-shrink-0"
                                  />
                                  <h3 className="font-semibold text-japhub-black truncate">{form.title}</h3>
                                </div>
                                <div className="mt-2 ml-7 flex flex-wrap gap-2">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                                    form.status === 'ENABLED'
                                      ? 'bg-green-100 text-green-700'
                                      : 'bg-japhub-gray-light text-japhub-gray-medium'
                                  }`}>
                                    {form.status === 'ENABLED' ? 'Ativo' : 'Inativo'}
                                  </span>
                                  {form.count !== undefined && form.count > 0 && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-purple-100 text-purple-700">
                                      {form.count} submissões
                                    </span>
                                  )}
                                  {form.labels && form.labels.length > 0 && form.labels.map(label => (
                                    <span
                                      key={label.id}
                                      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium"
                                      style={{
                                        backgroundColor: label.color ? `${label.color}20` : '#F3F4F6',
                                        color: label.color || '#4B5563'
                                      }}
                                    >
                                      <Tag className="w-3 h-3 mr-1" />
                                      {label.name}
                                    </span>
                                  ))}
                                </div>
                                {details && (
                                  <div className="mt-2 ml-7 text-sm text-japhub-gray-medium space-y-0.5">
                                    <div className="flex items-center">
                                      <FileText className="w-3.5 h-3.5 mr-1.5 flex-shrink-0" />
                                      {details.fieldsCount} campos
                                    </div>
                                    {details.integrationsCount > 0 && (
                                      <div className="flex items-center">
                                        <Settings2 className="w-3.5 h-3.5 mr-1.5 flex-shrink-0" />
                                        {details.integrationsCount} integração(ões)
                                      </div>
                                    )}
                                  </div>
                                )}
                                {form.updatedAt && (
                                  <div className="mt-1.5 ml-7 text-xs text-gray-400">
                                    Atualizado em {new Date(form.updatedAt).toLocaleDateString('pt-BR')}
                                  </div>
                                )}
                              </div>
                              {form.url && (
                                <a
                                  href={form.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="ml-2 p-1 text-gray-400 hover:text-japhub-gray-dark flex-shrink-0"
                                  title="Abrir no JotForm"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Step 3: Configurar */}
              {currentStep === 3 && (
                <div>
                  <h2 className="text-2xl font-semibold mb-4">Configurações de Importação</h2>
                  <p className="text-japhub-gray-medium mb-6">
                    Configure as opções e revise os campos dos formulários selecionados antes de importar.
                  </p>

                  {/* Opções de importação */}
                  <div className="bg-japhub-gray-light border border-gray-200 rounded-lg p-5 mb-6">
                    <h3 className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide mb-4">Opções de Importação</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <label className="flex items-start space-x-3 cursor-pointer p-3 rounded-lg hover:bg-white transition-colors">
                        <input
                          type="checkbox"
                          checked={importOptions.importIntegrations}
                          onChange={(e) => setImportOptions(prev => ({ ...prev, importIntegrations: e.target.checked }))}
                          className="h-4 w-4 text-japhub-gray-dark rounded mt-0.5"
                        />
                        <div>
                          <span className="text-sm font-medium text-japhub-gray-dark">Importar integrações</span>
                          <p className="text-xs text-japhub-gray-medium mt-0.5">Webhooks N8N, email, Google Sheets</p>
                        </div>
                      </label>
                      <label className="flex items-start space-x-3 cursor-pointer p-3 rounded-lg hover:bg-white transition-colors">
                        <input
                          type="checkbox"
                          checked={importOptions.importConditionalLogic}
                          onChange={(e) => setImportOptions(prev => ({ ...prev, importConditionalLogic: e.target.checked }))}
                          className="h-4 w-4 text-japhub-gray-dark rounded mt-0.5"
                        />
                        <div>
                          <span className="text-sm font-medium text-japhub-gray-dark">Lógica condicional</span>
                          <p className="text-xs text-japhub-gray-medium mt-0.5">Regras de exibir/ocultar campos</p>
                        </div>
                      </label>
                      <label className="flex items-start space-x-3 cursor-pointer p-3 rounded-lg hover:bg-white transition-colors">
                        <input
                          type="checkbox"
                          checked={importOptions.importAsPublished}
                          onChange={(e) => setImportOptions(prev => ({ ...prev, importAsPublished: e.target.checked }))}
                          className="h-4 w-4 text-japhub-gray-dark rounded mt-0.5"
                        />
                        <div>
                          <span className="text-sm font-medium text-japhub-gray-dark">Publicar automaticamente</span>
                          <p className="text-xs text-japhub-gray-medium mt-0.5">Desative para importar como rascunho</p>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Formulários com preview */}
                  <div className="space-y-3">
                    {Array.from(selectedForms).map((formId) => {
                      const form = forms.find(f => f.id === formId);
                      const details = formDetails[formId];
                      const isExpanded = expandedPreviews.has(formId);
                      const questions = details?.questions || {};
                      const questionEntries = Object.entries(questions)
                        .filter(([, q]: [string, any]) => !IGNORED_JOTFORM_TYPES.includes(q.type))
                        .sort((a, b) => {
                          const orderA = a[1].order ? Number(a[1].order) : 999;
                          const orderB = b[1].order ? Number(b[1].order) : 999;
                          return orderA - orderB;
                        });

                      return (
                        <div key={formId} className="border border-gray-200 rounded-lg overflow-hidden">
                          <div className="p-4 flex items-center justify-between">
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-japhub-black truncate">{form?.title}</h3>
                              <div className="flex flex-wrap items-center gap-3 mt-1.5 text-sm text-japhub-gray-medium">
                                {details && (
                                  <>
                                    <span className="flex items-center">
                                      <FileText className="w-3.5 h-3.5 mr-1" />
                                      {details.fieldsCount} campos
                                    </span>
                                    {details.integrationsCount > 0 && (
                                      <span className="flex items-center">
                                        <Settings2 className="w-3.5 h-3.5 mr-1" />
                                        {details.integrationsCount} integração(ões)
                                      </span>
                                    )}
                                    {Object.keys(details.conditionalLogic || {}).length > 0 && (
                                      <span className="text-japhub-gray-dark text-xs font-medium">Com lógica condicional</span>
                                    )}
                                  </>
                                )}
                                {form?.labels && form.labels.length > 0 && form.labels.map(label => (
                                  <span
                                    key={label.id}
                                    className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium"
                                    style={{
                                      backgroundColor: label.color ? `${label.color}20` : '#F3F4F6',
                                      color: label.color || '#4B5563'
                                    }}
                                  >
                                    <Tag className="w-3 h-3 mr-1" />
                                    {label.name}
                                  </span>
                                ))}
                              </div>
                            </div>
                            {details && questionEntries.length > 0 && (
                              <button
                                onClick={() => togglePreview(formId)}
                                className="flex items-center text-sm text-japhub-gray-dark hover:text-japhub-gray-dark font-medium ml-4 flex-shrink-0"
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                {isExpanded ? 'Ocultar' : 'Ver campos'}
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4 ml-0.5" />
                                ) : (
                                  <ChevronDown className="w-4 h-4 ml-0.5" />
                                )}
                              </button>
                            )}
                          </div>

                          {isExpanded && questionEntries.length > 0 && (
                            <div className="border-t border-gray-100 bg-japhub-gray-light px-4 py-3">
                              <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                  <thead>
                                    <tr className="text-left text-xs text-japhub-gray-medium uppercase tracking-wide">
                                      <th className="pb-2 pr-4 font-medium">Campo</th>
                                      <th className="pb-2 pr-4 font-medium">Tipo</th>
                                      <th className="pb-2 font-medium">Obrigatório</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-gray-200">
                                    {questionEntries.slice(0, 25).map(([qid, q]: [string, any]) => (
                                      <tr key={qid} className="text-japhub-gray-dark">
                                        <td className="py-1.5 pr-4 font-medium">{q.text || q.name || `Campo ${qid}`}</td>
                                        <td className="py-1.5 pr-4 text-japhub-gray-medium">
                                          {JOTFORM_TYPE_LABELS[q.type] || q.type?.replace('control_', '') || '—'}
                                        </td>
                                        <td className="py-1.5">
                                          {q.required === 'Yes' || q.required === '1' || q.required === true
                                            ? <span className="text-orange-600 text-xs font-medium">Sim</span>
                                            : <span className="text-gray-400 text-xs">Não</span>
                                          }
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                                {questionEntries.length > 25 && (
                                  <p className="text-xs text-gray-400 mt-2">
                                    Mostrando 25 de {questionEntries.length} campos
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-6 bg-blue-50 border border-gray-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <Info className="w-5 h-5 text-japhub-gray-dark mr-2 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-blue-800">
                        <p className="font-medium mb-1">O que será importado:</p>
                        <ul className="list-disc list-inside space-y-1">
                          <li>Nomes únicos dos campos serão preservados</li>
                          {availableLabels.length > 0 && (
                            <li>Etiquetas do JotForm serão convertidas em <strong>setores</strong> automaticamente</li>
                          )}
                          {importOptions.importIntegrations && (
                            <>
                              <li>Integrações N8N (webhooks) serão migradas automaticamente</li>
                              <li>Integrações Google precisarão ser reautorizadas após a importação</li>
                            </>
                          )}
                          {!importOptions.importIntegrations && (
                            <li className="text-japhub-gray-medium">Integrações <strong>não</strong> serão importadas</li>
                          )}
                          {importOptions.importConditionalLogic && (
                            <li>Lógica condicional será convertida para o formato do JAPFORM</li>
                          )}
                          {!importOptions.importAsPublished && (
                            <li>Formulários serão importados como <strong>rascunho</strong></li>
                          )}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Importar */}
              {currentStep === 4 && (
                <div>
                  <h2 className="text-2xl font-semibold mb-4">Importar Formulários</h2>
                  <p className="text-japhub-gray-medium mb-6">
                    {importing
                      ? 'Processando importação dos formulários selecionados...'
                      : importResults.length > 0
                        ? 'Importação concluída. Veja os resultados abaixo.'
                        : `${selectedForms.size} formulário(s) pronto(s) para importar.`
                    }
                  </p>

                  {importing ? (
                    <div className="flex flex-col items-center justify-center py-12">
                      <Loader2 className="w-12 h-12 animate-spin text-japhub-gray-dark mb-4" />
                      <p className="text-japhub-gray-medium font-medium mb-2">Importando formulários...</p>
                      {importProgress && (
                        <div className="w-full max-w-md mt-4">
                          <div className="flex justify-between text-sm text-japhub-gray-medium mb-2">
                            <span>Formulário {importProgress.current} de {importProgress.total}</span>
                            <span>{Math.round((importProgress.current / importProgress.total) * 100)}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-japhub-gray-dark h-2 rounded-full transition-all duration-300"
                              style={{ width: `${(importProgress.current / importProgress.total) * 100}%` }}
                            />
                          </div>
                          {importProgress.currentForm && (
                            <p className="text-sm text-japhub-gray-medium mt-2 text-center truncate">
                              {importProgress.currentForm}
                            </p>
                          )}
                        </div>
                      )}
                      <button
                        onClick={() => {
                          if (abortControllerRef.current) {
                            abortControllerRef.current.abort();
                            toast('Importação cancelada');
                          }
                        }}
                        className="mt-6 px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 flex items-center text-sm font-medium transition-colors"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Cancelar Importação
                      </button>
                    </div>
                  ) : importResults.length > 0 ? (
                    <div className="space-y-4">
                      {/* Resumo */}
                      <div className="bg-japhub-gray-light border border-gray-200 rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="text-sm flex flex-wrap gap-3">
                          {importResults.filter(r => r.form && r.errors.length === 0).length > 0 && (
                            <span className="flex items-center text-green-700 font-medium">
                              <CheckCircle2 className="w-4 h-4 mr-1" />
                              {importResults.filter(r => r.form && r.errors.length === 0).length} importado(s)
                            </span>
                          )}
                          {importResults.filter(r => !r.form || r.errors.length > 0).length > 0 && (
                            <span className="flex items-center text-red-600 font-medium">
                              <AlertCircle className="w-4 h-4 mr-1" />
                              {importResults.filter(r => !r.form || r.errors.length > 0).length} com erro
                            </span>
                          )}
                          {importResults.some(r => r.warnings.length > 0) && (
                            <span className="flex items-center text-yellow-600 font-medium">
                              <AlertTriangle className="w-4 h-4 mr-1" />
                              {importResults.filter(r => r.warnings.length > 0).length} com aviso(s)
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => {
                            setImportResults([]);
                            setSelectedForms(new Set());
                            setCurrentStep(2);
                          }}
                          className="text-sm text-japhub-gray-dark hover:text-japhub-gray-dark font-medium flex items-center flex-shrink-0"
                        >
                          <RefreshCw className="w-4 h-4 mr-1" />
                          Importar mais
                        </button>
                      </div>

                      {/* Resultados individuais */}
                      {importResults.map((result, index) => {
                        const form = forms.find(f => f.id === result.jotformFormId);
                        const isSuccess = result.form && result.errors.length === 0;
                        return (
                          <div
                            key={index}
                            className={`border-2 rounded-lg p-4 ${
                              isSuccess
                                ? 'border-green-200 bg-green-50'
                                : 'border-red-200 bg-red-50'
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center mb-2">
                                  {isSuccess ? (
                                    <CheckCircle2 className="w-5 h-5 text-green-600 mr-2 flex-shrink-0" />
                                  ) : (
                                    <X className="w-5 h-5 text-red-600 mr-2 flex-shrink-0" />
                                  )}
                                  <h3 className="font-semibold truncate">{form?.title || result.jotformFormId}</h3>
                                </div>
                                {isSuccess && (
                                  <div className="text-sm text-green-800 ml-7">
                                    <p>Formulário importado com sucesso!</p>
                                    {result.integrations.length > 0 && (
                                      <p className="mt-1">
                                        {result.integrations.length} integração(ões) migrada(s)
                                      </p>
                                    )}
                                    {result.warnings.length > 0 && (
                                      <div className="mt-2 space-y-0.5">
                                        {result.warnings.map((warning, i) => (
                                          <p key={i} className="text-yellow-700 flex items-start">
                                            <AlertTriangle className="w-3.5 h-3.5 mr-1 mt-0.5 flex-shrink-0" />
                                            {warning}
                                          </p>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}
                                {result.errors.length > 0 && (
                                  <div className="text-sm text-red-800 ml-7 mt-2 space-y-0.5">
                                    {result.errors.map((error, i) => (
                                      <p key={i} className="flex items-start">
                                        <AlertCircle className="w-3.5 h-3.5 mr-1 mt-0.5 flex-shrink-0" />
                                        {error}
                                      </p>
                                    ))}
                                  </div>
                                )}
                              </div>
                              {isSuccess && result.form?.id && (
                                <div className="flex gap-2 ml-4 flex-shrink-0">
                                  <button
                                    onClick={() => navigate(`/forms/edit/${result.form.id}`)}
                                    className="text-sm text-japhub-gray-dark hover:text-japhub-gray-dark font-medium flex items-center px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-japhub-gray-light transition-colors"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5 mr-1" />
                                    Editar
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <div className="mb-6 text-sm text-japhub-gray-medium">
                        <p>{selectedForms.size} formulário(s) selecionado(s)</p>
                        {!importOptions.importIntegrations && (
                          <p className="text-yellow-600 mt-1">Integrações não serão importadas</p>
                        )}
                        {!importOptions.importConditionalLogic && (
                          <p className="text-yellow-600 mt-1">Lógica condicional não será importada</p>
                        )}
                        {!importOptions.importAsPublished && (
                          <p className="text-yellow-600 mt-1">Formulários serão importados como rascunho</p>
                        )}
                      </div>
                      <button
                        onClick={handleImport}
                        disabled={importing}
                        className="bg-japhub-gray-dark text-white px-8 py-3 rounded-lg font-medium hover:bg-black disabled:opacity-50 flex items-center mx-auto transition-colors"
                      >
                        <Download className="w-5 h-5 mr-2" />
                        Iniciar Importação
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-200">
                <button
                  onClick={prevStep}
                  disabled={currentStep === 1}
                  className="p-2 border border-gray-200 rounded-lg text-japhub-gray-dark hover:bg-japhub-gray-light disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  title="Voltar"
                  aria-label="Voltar"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                {currentStep < 4 ? (
                  <button
                    onClick={nextStep}
                    className="px-6 py-2 bg-japhub-gray-dark text-white rounded-lg hover:bg-black flex items-center"
                  >
                    Avançar
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </button>
                ) : (
                  <button
                    onClick={() => navigate('/forms/manage')}
                    className="px-6 py-2 bg-japhub-gray-dark text-white rounded-lg hover:bg-black flex items-center"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Finalizar
                  </button>
                )}
              </div>
            </div>
                </div>
              </div>
            </main>
          </div>
        </div>
      </div>
    </PageTransition>
  );
};
