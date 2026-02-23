import React, { useState, useEffect, useRef } from 'react';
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
  Trash2
} from 'lucide-react';
import { jotformService, JotFormForm, JotFormFormDetails, ImportResult } from '../../services/jotformService';
import { Sidebar } from '../../components/dashboard/Sidebar';
import { PageTransition } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

type Step = 1 | 2 | 3 | 4;

// Chaves para localStorage
const STORAGE_KEY_API_KEY = 'jotform_api_key';
const STORAGE_KEY_CUSTOM_DOMAIN = 'jotform_custom_domain';

export const JotformMigration: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [apiKey, setApiKey] = useState('');
  const [customDomain, setCustomDomain] = useState('japurapneus.jotform.com'); // Domínio padrão enterprise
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

  // Função para limpar chave de API salva
  const clearSavedApiKey = () => {
    localStorage.removeItem(STORAGE_KEY_API_KEY);
    localStorage.removeItem(STORAGE_KEY_CUSTOM_DOMAIN);
    setApiKey('');
    setHasSavedApiKey(false);
    toast.success('Chave de API removida!');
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
      setLoadingForms(false); // Liberar a UI imediatamente
      
      // Depois, carregar detalhes em background em lotes menores
      // para não sobrecarregar a API e não bloquear a UI
      const BATCH_SIZE = 10; // Carregar 10 de cada vez
      const detailsMap: Record<string, JotFormFormDetails> = {};
      
      // Carregar detalhes em lotes
      for (let i = 0; i < formsList.length; i += BATCH_SIZE) {
        // Verificar se foi cancelado ou componente desmontado
        if (signal.aborted || !isMountedRef.current) {
          return;
        }
        
        const batch = formsList.slice(i, i + BATCH_SIZE);
        const batchPromises = batch.map(form => 
          jotformService.getFormDetails(form.id, apiKey, customDomain, signal)
            .then(details => ({ formId: form.id, details }))
            .catch((error) => {
              // Se foi cancelado, retornar null sem logar erro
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
        
        // Atualizar o estado incrementalmente para mostrar progresso (só se ainda montado)
        if (isMountedRef.current) {
          setFormDetails({ ...detailsMap });
        }
        
        // Pequeno delay entre lotes para não sobrecarregar a API
        if (i + BATCH_SIZE < formsList.length) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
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
    setSelectedForms(new Set(forms.map(f => f.id)));
  };

  const deselectAll = () => {
    setSelectedForms(new Set());
  };

  // Passo 4: Importar
  const handleImport = async () => {
    // Proteção contra múltiplos cliques
    if (importing) {
      toast('Importação já em andamento. Aguarde...', { icon: '⚠️' });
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
          const result = await jotformService.importForm(formId, apiKey, customDomain, signal);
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
    setCurrentStep((prev) => Math.max(1, prev - 1) as Step);
  };

  const getStepStatus = (step: Step) => {
    if (step < currentStep) return 'completed';
    if (step === currentStep) return 'active';
    return 'pending';
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-gray-50">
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
                className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar para Formulários
              </button>
              <h1 className="text-3xl font-bold text-gray-900">Migração do JotForm</h1>
              <p className="text-gray-600 mt-2">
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
                              ? 'bg-green-500 text-white'
                              : status === 'active'
                              ? 'bg-blue-500 text-white'
                              : 'bg-gray-200 text-gray-600'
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
                              status === 'active' ? 'text-blue-600' : 'text-gray-600'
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
                            status === 'completed' ? 'bg-green-500' : 'bg-gray-200'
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
                  <p className="text-gray-600 mb-6">
                    Insira sua API key do JotForm para começar a migração.
                  </p>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Domínio do JotForm (Enterprise)
                      </label>
                      <input
                        type="text"
                        value={customDomain}
                        onChange={(e) => setCustomDomain(e.target.value)}
                        placeholder="japurapneus.jotform.com"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        disabled={isConnecting || isConnected}
                      />
                      <p className="text-xs text-gray-500 mt-2">
                        Domínio da sua conta enterprise do JotForm (ex: japurapneus.jotform.com)
                        <br />
                        <span className="text-yellow-600 font-medium">
                          ⚠️ Nota: Para contas enterprise, a API geralmente usa api.jotform.com mesmo com domínio customizado. 
                          Se receber erro 404, deixe este campo em branco.
                        </span>
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-sm font-medium text-gray-700">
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
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-10"
                          disabled={isConnecting || isConnected}
                        />
                        {hasSavedApiKey && apiKey && localStorage.getItem(STORAGE_KEY_API_KEY) === apiKey && (
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                            <span title="Chave carregada do armazenamento"><CheckCircle2 className="w-5 h-5 text-green-500" /></span>
                          </div>
                        )}
                      </div>
                      <div className="mt-2 space-y-1">
                        <p className="text-xs text-gray-500">
                          Você pode encontrar sua API key em:{' '}
                          <a
                            href={`https://${customDomain || 'www.jotform.com'}/myaccount/api`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline"
                          >
                            JotForm Account Settings → API
                          </a>
                        </p>
                        <label className="flex items-center text-xs text-gray-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={saveApiKey}
                            onChange={(e) => setSaveApiKey(e.target.checked)}
                            className="mr-2 h-3 w-3 text-blue-600"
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
                      className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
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
                  </div>
                </div>
              )}

              {/* Step 2: Selecionar Formulários */}
              {currentStep === 2 && (
                <div>
                  <h2 className="text-2xl font-semibold mb-4">Selecionar Formulários</h2>
                  <p className="text-gray-600 mb-6">
                    Selecione os formulários que deseja importar para o JAPFORM.
                  </p>

                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-4">
                      <button
                        onClick={selectAll}
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                      >
                        Selecionar todos
                      </button>
                      <button
                        onClick={deselectAll}
                        className="text-sm text-gray-600 hover:text-gray-700 font-medium"
                      >
                        Desmarcar todos
                      </button>
                    </div>
                    <div className="text-sm text-gray-600">
                      {selectedForms.size} de {forms.length} selecionados
                    </div>
                  </div>

                  {loadingForms ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                    </div>
                  ) : forms.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      Nenhum formulário encontrado no JotForm
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-96 overflow-y-auto">
                      {forms.map((form) => {
                        const details = formDetails[form.id];
                        const isSelected = selectedForms.has(form.id);
                        return (
                          <div
                            key={form.id}
                            onClick={() => toggleFormSelection(form.id)}
                            className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                              isSelected
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => toggleFormSelection(form.id)}
                                    className="mr-3 h-4 w-4 text-blue-600"
                                  />
                                  <h3 className="font-semibold text-gray-900">{form.title}</h3>
                                </div>
                                {details && (
                                  <div className="mt-2 text-sm text-gray-600 space-y-1">
                                    <div className="flex items-center">
                                      <FileText className="w-4 h-4 mr-1" />
                                      {details.fieldsCount} campos
                                    </div>
                                    <div className="flex items-center">
                                      <CheckCircle className="w-4 h-4 mr-1" />
                                      {details.integrationsCount} integração(ões)
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Step 3: Configurar (Opcional) */}
              {currentStep === 3 && (
                <div>
                  <h2 className="text-2xl font-semibold mb-4">Configurações de Importação</h2>
                  <p className="text-gray-600 mb-6">
                    Revise os formulários selecionados. A migração preservará campos, nomes únicos, lógica condicional e integrações.
                  </p>

                  <div className="space-y-4">
                    {Array.from(selectedForms).map((formId) => {
                      const form = forms.find(f => f.id === formId);
                      const details = formDetails[formId];
                      return (
                        <div key={formId} className="border border-gray-200 rounded-lg p-4">
                          <h3 className="font-semibold text-gray-900 mb-2">{form?.title}</h3>
                          {details && (
                            <div className="text-sm text-gray-600 space-y-1">
                              <div>• {details.fieldsCount} campos serão importados</div>
                              <div>• {details.integrationsCount} integração(ões) será(ão) migrada(s)</div>
                              {Object.keys(details.conditionalLogic).length > 0 && (
                                <div>• Lógica condicional será preservada</div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <Info className="w-5 h-5 text-blue-600 mr-2 mt-0.5" />
                      <div className="text-sm text-blue-800">
                        <p className="font-medium mb-1">Nota importante:</p>
                        <ul className="list-disc list-inside space-y-1">
                          <li>Nomes únicos dos campos serão preservados</li>
                          <li>Integrações N8N (webhooks) serão migradas automaticamente</li>
                          <li>Integrações Google (Sheets, Drive, Calendar) precisarão ser reautorizadas após a importação</li>
                          <li>Lógica condicional será convertida para o formato do JAPFORM</li>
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
                  <p className="text-gray-600 mb-6">
                    Processando importação dos formulários selecionados...
                  </p>

                  {importing ? (
                    <div className="flex flex-col items-center justify-center py-12">
                      <Loader2 className="w-12 h-12 animate-spin text-blue-600 mb-4" />
                      <p className="text-gray-600 font-medium mb-2">Importando formulários...</p>
                      {importProgress && (
                        <div className="w-full max-w-md mt-4">
                          <div className="flex justify-between text-sm text-gray-600 mb-2">
                            <span>Formulário {importProgress.current} de {importProgress.total}</span>
                            <span>{Math.round((importProgress.current / importProgress.total) * 100)}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${(importProgress.current / importProgress.total) * 100}%` }}
                            />
                          </div>
                          {importProgress.currentForm && (
                            <p className="text-sm text-gray-500 mt-2 text-center">
                              {importProgress.currentForm}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ) : importResults.length > 0 ? (
                    <div className="space-y-4">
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
                              <div className="flex-1">
                                <div className="flex items-center mb-2">
                                  {isSuccess ? (
                                    <CheckCircle2 className="w-5 h-5 text-green-600 mr-2" />
                                  ) : (
                                    <X className="w-5 h-5 text-red-600 mr-2" />
                                  )}
                                  <h3 className="font-semibold">{form?.title || result.jotformFormId}</h3>
                                </div>
                                {isSuccess && (
                                  <div className="text-sm text-green-800 ml-7">
                                    <p>✅ Formulário importado com sucesso!</p>
                                    {result.integrations.length > 0 && (
                                      <p className="mt-1">
                                        {result.integrations.length} integração(ões) migrada(s)
                                      </p>
                                    )}
                                    {result.warnings.length > 0 && (
                                      <div className="mt-2">
                                        {result.warnings.map((warning, i) => (
                                          <p key={i} className="text-yellow-700">
                                            ⚠️ {warning}
                                          </p>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}
                                {result.errors.length > 0 && (
                                  <div className="text-sm text-red-800 ml-7 mt-2">
                                    {result.errors.map((error, i) => (
                                      <p key={i}>❌ {error}</p>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <button
                        onClick={handleImport}
                        className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 flex items-center mx-auto"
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
                  className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Voltar
                </button>
                {currentStep < 4 ? (
                  <button
                    onClick={nextStep}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
                  >
                    Avançar
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </button>
                ) : (
                  <button
                    onClick={() => navigate('/forms/manage')}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center"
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
