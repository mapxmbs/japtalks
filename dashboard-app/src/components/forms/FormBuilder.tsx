import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { 
  DndContext, 
  DragEndEvent, 
  DragStartEvent, 
  DragOverEvent,
  DragOverlay,
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors, 
  rectIntersection,
} from '@dnd-kit/core';
import { 
  arrayMove, 
  SortableContext, 
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { FormField, FormFieldType, Form } from '../../types/form';
import { FieldPalette } from './FieldPalette';
import { FormCanvas } from './FormCanvas';
import { FieldProperties } from './FieldProperties';
import { FormPreview } from './FormPreview';
import { LogicOverview } from './LogicOverview';
import { IntegrationsTab } from './IntegrationsTab';
import { 
  Save, 
  Eye, 
  Code, 
  Settings, 
  Loader2, 
  Plus, 
  X, 
  ArrowLeft, 
  GitBranch,
  FileText,
  Sparkles,
  CheckCircle2,
  Plug,
  Users,
  AlertCircle
} from 'lucide-react';
import { formService } from '../../services/formService';
import ApprovalConfigModal from '../ApprovalConfigModal';
import toast from 'react-hot-toast';
import './FormBuilder.css';

// Interface para as configurações do formulário
interface FormSettings {
  title: string;
  description: string;
  status: 'PUBLISHED' | 'DRAFT';
  thankYouMessage: string;
  submitButtonText: string;
  allowMultipleSubmissions: boolean;
  requireAuthentication: boolean;
  showProgressBar: boolean;
  redirectUrl: string;
  successPageTitle: string;
  successPageDescription: string;
}

interface FormBuilderProps {
  initialForm?: Form;
  onSave?: (form: Form) => void;
  onBack?: () => void;
}

export const FormBuilder: React.FC<FormBuilderProps> = ({ initialForm, onSave, onBack }) => {
  const [activeTab, setActiveTab] = useState<'build' | 'preview' | 'logic' | 'integrations' | 'workflow' | 'settings'>('build');
  const [fields, setFields] = useState<FormField[]>(initialForm?.formSchema?.fields || []);
  const [selectedField, setSelectedField] = useState<FormField | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isFieldDrawerOpen, setIsFieldDrawerOpen] = useState(true);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalWorkflow, setApprovalWorkflow] = useState<any>(
    initialForm?.formSchema?.approvalWorkflow || null
  );
  
  // Configurações iniciais do formulário
  const initialSettings: FormSettings = {
    title: initialForm?.title || '',
    description: initialForm?.description || '',
    status: initialForm?.isPublished ? 'PUBLISHED' : 'DRAFT',
    thankYouMessage: initialForm?.formSchema?.settings?.successMessage || 'Obrigado! Seu formulário foi enviado com sucesso.',
    submitButtonText: initialForm?.formSchema?.settings?.submitButtonText || 'Enviar',
    allowMultipleSubmissions: initialForm?.formSchema?.settings?.allowMultipleSubmissions || false,
    requireAuthentication: initialForm?.formSchema?.settings?.requireAuthentication || false,
    showProgressBar: initialForm?.formSchema?.settings?.showProgressBar !== undefined ? initialForm.formSchema.settings.showProgressBar : true,
    redirectUrl: initialForm?.formSchema?.settings?.redirectUrl || '',
    successPageTitle: initialForm?.formSchema?.settings?.successPageTitle || 'Formulário Enviado',
    successPageDescription: initialForm?.formSchema?.settings?.successPageDescription || 'Obrigado por enviar o formulário.'
  };
  
  const [settings, setSettings] = useState<FormSettings>(initialSettings);

  // Configuração de sensores otimizada
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor)
  );

  // Memoização dos IDs dos campos para otimização
  const fieldIds = useMemo(() => {
    return fields.map(field => field.id);
  }, [fields]);

  // Detectar mudanças não salvas
  useEffect(() => {
    const isDirty = JSON.stringify(settings) !== JSON.stringify(initialSettings) || 
                   JSON.stringify(fields) !== JSON.stringify(initialForm?.formSchema?.fields || []);
    setHasUnsavedChanges(isDirty);
  }, [settings, fields, initialSettings, initialForm?.formSchema?.fields]);

  // Mapeamento de labels e placeholders em português
  const getFieldDefaults = (fieldType: FormFieldType): { label: string; placeholder: string } => {
    const defaults: Record<FormFieldType, { label: string; placeholder: string }> = {
      text: { label: 'Campo de Texto', placeholder: 'Digite aqui...' },
      email: { label: 'E-mail', placeholder: 'seu@email.com' },
      number: { label: 'Número', placeholder: 'Digite um número...' },
      date: { label: 'Data', placeholder: 'Selecione uma data' },
      textarea: { label: 'Área de Texto', placeholder: 'Digite seu texto aqui...' },
      select: { label: 'Seleção', placeholder: 'Selecione uma opção' },
      radio: { label: 'Múltipla Escolha', placeholder: 'Escolha uma opção' },
      checkbox: { label: 'Caixas de Seleção', placeholder: 'Selecione as opções' },
      file: { label: 'Upload de Arquivo', placeholder: 'Escolha um arquivo' },
      cpf: { label: 'CPF', placeholder: '000.000.000-00' },
      cnpj: { label: 'CNPJ', placeholder: '00.000.000/0000-00' },
      cep: { label: 'CEP', placeholder: '00000-000' },
      phone: { label: 'Telefone', placeholder: '(00) 00000-0000' },
      url: { label: 'URL', placeholder: 'https://exemplo.com' },
      signature: { label: 'Assinatura', placeholder: 'Assine aqui' },
      table: { label: 'Tabela', placeholder: 'Preencha a tabela' },
      rating: { label: 'Avaliação', placeholder: 'Dê sua nota' },
    };
    
    return defaults[fieldType] || { label: 'Novo Campo', placeholder: 'Digite aqui...' };
  };

  // Função para gerar nome único a partir do label
  const generateUniqueName = useCallback((label: string, excludeFieldId?: string): string => {
    if (!label) return '';
    
    // Normalizar: remover acentos, converter para minúsculas, substituir espaços por underscore
    const normalized = label
      .toLowerCase()
      .normalize('NFD') // Decompor caracteres acentuados
      .replace(/[\u0300-\u036f]/g, '') // Remover diacríticos (acentos)
      .replace(/[^a-z0-9]+/g, '_') // Substituir caracteres não alfanuméricos por underscore
      .replace(/^_+|_+$/g, '') // Remover underscores no início/fim
      .substring(0, 50); // Limitar tamanho
    
    // Garantir que seja único
    let uniqueName = normalized;
    let counter = 1;
    while (fields.some(f => (excludeFieldId ? f.id !== excludeFieldId : true) && f.name === uniqueName)) {
      uniqueName = `${normalized}_${counter}`;
      counter++;
    }
    
    return uniqueName;
  }, [fields]);

  const handleAddField = useCallback((fieldType: FormFieldType, insertAtIndex?: number) => {
    const fieldId = `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const { label, placeholder } = getFieldDefaults(fieldType);
    
    // Gerar nome único automaticamente baseado no label
    const uniqueName = generateUniqueName(label);
    
    const newField: FormField = {
      id: fieldId,
      type: fieldType,
      label,
      name: uniqueName, // Nome único gerado automaticamente
      placeholder,
      required: false,
      properties: {},
    };

    setFields(prev => {
      if (insertAtIndex !== undefined && insertAtIndex >= 0) {
        const newFields = [...prev];
        newFields.splice(insertAtIndex, 0, newField);
        return newFields;
      }
      return [...prev, newField];
    });
    setSelectedField(newField);
    toast.success(`Campo "${label}" adicionado!`);
  }, []);

  const handleUpdateField = useCallback((fieldId: string, updates: Partial<FormField>) => {
    let updatedField: FormField | null = null;
    
    setFields(prev => {
      return prev.map(field => {
        if (field.id === fieldId) {
          const newField = { ...field, ...updates };
          updatedField = newField;
          return newField;
        }
        return field;
      });
    });
    
    setSelectedField(prev => {
      if (prev?.id === fieldId && updatedField) {
        return updatedField;
      }
      return prev;
    });
  }, []);

  const handleDeleteField = useCallback((fieldId: string) => {
    setFields(prev => prev.filter(field => field.id !== fieldId));
    if (selectedField?.id === fieldId) {
      setSelectedField(null);
    }
    toast.success('Campo removido!');
  }, [selectedField]);

  const handleDuplicateField = useCallback((fieldId: string) => {
    const fieldToDuplicate = fields.find(f => f.id === fieldId);
    if (!fieldToDuplicate) return;

    const newFieldId = `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const duplicatedField: FormField = {
      ...fieldToDuplicate,
      id: newFieldId,
      label: `${fieldToDuplicate.label} (Cópia)`
    };

    setFields(prev => {
      const originalIndex = prev.findIndex(f => f.id === fieldId);
      const newFields = [...prev];
      newFields.splice(originalIndex + 1, 0, duplicatedField);
      return newFields;
    });

    setSelectedField(duplicatedField);
    toast.success('Campo duplicado com sucesso!');
  }, [fields]);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event;
    setActiveId(active.id as string);
    
    if (fields.some(f => f.id === active.id)) {
      setSelectedField(fields.find(f => f.id === active.id) || null);
    }
  }, [fields]);

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { over } = event;
    setOverId(over?.id as string || null);
  }, []);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    const activeId = active.id as string;
    const overId = over?.id as string;

    setActiveId(null);
    setOverId(null);

    // Adicionar novo campo da paleta
    if (active.data.current?.type === 'field') {
      const fieldType = active.data.current.fieldType as FormFieldType;
      
      if (over && fields.some(f => f.id === overId)) {
        const targetIndex = fields.findIndex(f => f.id === overId);
        handleAddField(fieldType, targetIndex);
      } else if (over && overId === 'form-canvas') {
        handleAddField(fieldType);
      }
      return;
    }

    // Reordenar campos existentes
    if (activeId !== overId && fields.some(f => f.id === activeId) && fields.some(f => f.id === overId)) {
      setFields((currentFields) => {
        const oldIndex = currentFields.findIndex((field) => field.id === activeId);
        const newIndex = currentFields.findIndex((field) => field.id === overId);
        
        if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
          return currentFields;
        }

        return arrayMove(currentFields, oldIndex, newIndex);
      });
    }
  }, [fields, handleAddField]);

  const handleDragCancel = useCallback(() => {
    setActiveId(null);
    setOverId(null);
  }, []);

  const handleSave = async () => {
    if (!settings.title.trim()) {
      toast.error('Título do formulário é obrigatório');
      return;
    }

    setIsSaving(true);
    try {
      const formData = {
        title: settings.title,
        description: settings.description,
        formSchema: {
          fields,
          settings: {
            allowMultipleSubmissions: settings.allowMultipleSubmissions,
            requireAuthentication: settings.requireAuthentication,
            showProgressBar: settings.showProgressBar,
            submitButtonText: settings.submitButtonText,
            successMessage: settings.thankYouMessage,
            redirectUrl: settings.redirectUrl,
            successPageTitle: settings.successPageTitle,
            successPageDescription: settings.successPageDescription
          }
        },
        isPublished: settings.status === 'PUBLISHED'
      };

      let savedForm: Form;
      
      if (initialForm?.id) {
        savedForm = await formService.updateForm(initialForm.id, formData);
        toast.success('Formulário atualizado com sucesso!');
      } else {
        savedForm = await formService.createForm(formData);
        toast.success('Formulário criado com sucesso!');
      }

      if (onSave) {
        onSave(savedForm);
      }
      
      setHasUnsavedChanges(false);
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast.error('Erro ao salvar formulário. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  const updateSetting = <K extends keyof FormSettings>(key: K, value: FormSettings[K]) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handlePublishToggle = async () => {
    if (!initialForm?.id) {
      toast.error('Salve o formulário antes de publicar');
      return;
    }

    try {
      setIsSaving(true);
      if (settings.status === 'PUBLISHED') {
        await formService.unpublishForm(initialForm.id);
        updateSetting('status', 'DRAFT');
        toast.success('Formulário despublicado com sucesso!');
      } else {
        await formService.publishForm(initialForm.id);
        updateSetting('status', 'PUBLISHED');
        toast.success('Formulário publicado com sucesso!');
      }
    } catch (error) {
      console.error('Erro ao alterar status:', error);
      toast.error('Erro ao alterar status do formulário');
    } finally {
      setIsSaving(false);
    }
  };

  const getActiveField = () => {
    if (!activeId) return null;
    return fields.find(f => f.id === activeId);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={rectIntersection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="h-screen flex flex-col bg-gradient-to-br from-gray-50 to-gray-100">
        {/* Header Moderno e Elegante */}
        <div className="bg-white border-b border-gray-200 shadow-sm z-10">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              {/* Lado Esquerdo - Navegação e Título */}
              <div className="flex items-center gap-4 flex-1 min-w-0">
                {onBack && (
                  <button
                    onClick={onBack}
                    className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-all duration-200 flex-shrink-0"
                    title="Voltar"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                )}
                
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                    <FileText className="h-5 w-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-xl font-bold text-gray-900 truncate">
                      {settings.title || 'Novo Formulário'}
                    </h1>
                    <p className="text-sm text-gray-500 truncate">
                      {initialForm?.id ? 'Editando formulário' : 'Criando novo formulário'}
                    </p>
                  </div>
                </div>

                {hasUnsavedChanges && (
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="h-2 w-2 bg-amber-500 rounded-full animate-pulse"></div>
                    <span className="text-xs font-medium text-amber-700">Alterações não salvas</span>
                  </div>
                )}
              </div>
              
              {/* Lado Direito - Tabs e Ações */}
              <div className="flex items-center gap-4">
                {/* Tabs de Navegação */}
                <div className="flex bg-gray-100 rounded-xl p-1.5 shadow-inner">
                  <button
                    onClick={() => setActiveTab('build')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                      activeTab === 'build'
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    <Code className="h-4 w-4" />
                    <span>Construir</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('preview')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                      activeTab === 'preview'
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    <Eye className="h-4 w-4" />
                    <span>Visualizar</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('logic')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 relative ${
                      activeTab === 'logic'
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    <GitBranch className="h-4 w-4" />
                    <span>Lógica</span>
                    {fields.filter(f => f.conditional).length > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 text-xs font-bold bg-purple-500 text-white rounded-full">
                        {fields.filter(f => f.conditional).length}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => setActiveTab('integrations')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                      activeTab === 'integrations'
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    <Plug className="h-4 w-4" />
                    <span>Integrações</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('workflow')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 relative ${
                      activeTab === 'workflow'
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    <Users className="h-4 w-4" />
                    <span>Workflow</span>
                    {approvalWorkflow?.requiresApproval && (
                      <span className="ml-1 px-1.5 py-0.5 text-xs font-bold bg-green-500 text-white rounded-full">
                        ✓
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => setActiveTab('settings')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                      activeTab === 'settings'
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    <Settings className="h-4 w-4" />
                    <span>Configurações</span>
                  </button>
                </div>
                
                {/* Botão de Salvar */}
                <button
                  onClick={handleSave}
                  disabled={isSaving || !hasUnsavedChanges}
                  className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center gap-2 shadow-sm ${
                    hasUnsavedChanges && !isSaving
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 hover:shadow-md transform hover:scale-105'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Salvando...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span>Salvar</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {activeTab === 'build' && (
            <>
              {/* Painel de Elementos - Esquerda */}
              <div 
                className={`bg-white border-r border-gray-200 shadow-lg transition-all duration-300 ease-in-out ${
                  isFieldDrawerOpen ? 'w-80' : 'w-0'
                } overflow-hidden flex flex-col`}
              >
                {isFieldDrawerOpen && (
                  <>
                    <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-indigo-600 flex-shrink-0">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                          <Sparkles className="h-5 w-5" />
                          Campos Disponíveis
                        </h3>
                        <button
                          onClick={() => setIsFieldDrawerOpen(false)}
                          className="p-1.5 rounded-lg text-white hover:bg-white/20 transition-colors"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                      <p className="text-blue-100 text-sm">
                        Arraste ou clique para adicionar ao formulário
                      </p>
                    </div>

                    <div className="flex-1 overflow-y-auto formbuilder-scroll panel-scroll">
                      <FieldPalette onAddField={(fieldType) => {
                        handleAddField(fieldType);
                      }} />
                    </div>
                  </>
                )}
              </div>

              {/* Form Canvas - Centro */}
              <div className="flex-1 flex flex-col min-h-0 relative bg-white">
                {/* Botão Flutuante para Abrir/Fechar Painel */}
                <button
                  onClick={() => setIsFieldDrawerOpen(!isFieldDrawerOpen)}
                  className={`absolute top-6 z-30 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-full p-3 shadow-xl hover:shadow-2xl transition-all duration-200 hover:scale-110 ${
                    isFieldDrawerOpen ? 'left-6' : 'left-6'
                  }`}
                  title={isFieldDrawerOpen ? 'Fechar Painel de Campos' : 'Abrir Painel de Campos'}
                >
                  {isFieldDrawerOpen ? (
                    <X className="h-5 w-5" />
                  ) : (
                    <Plus className="h-5 w-5" />
                  )}
                </button>

                <div className="flex-1 mx-6 my-6 min-h-0 overflow-y-auto formbuilder-scroll">
                  <SortableContext 
                    items={fieldIds} 
                    strategy={verticalListSortingStrategy}
                  >
                    <FormCanvas
                      fields={fields}
                      selectedField={selectedField}
                      onSelectField={setSelectedField}
                      onUpdateField={handleUpdateField}
                      onDeleteField={handleDeleteField}
                      onMoveField={(dragIndex: number, hoverIndex: number) => {
                        setFields(prev => {
                          const newFields = [...prev];
                          const draggedField = newFields[dragIndex];
                          newFields.splice(dragIndex, 1);
                          newFields.splice(hoverIndex, 0, draggedField);
                          return newFields;
                        });
                      }}
                      activeId={activeId}
                      overId={overId}
                      formTitle={settings.title}
                      formDescription={settings.description}
                      onUpdateTitle={(title) => updateSetting('title', title)}
                      onUpdateDescription={(description) => updateSetting('description', description)}
                    />
                  </SortableContext>
                </div>
              </div>

              {/* Field Properties - Direita */}
              <div className="w-[420px] bg-white border-l border-gray-200 flex flex-col shadow-lg">
                {selectedField ? (
                  <FieldProperties
                    field={selectedField}
                    allFields={fields}
                    onUpdateField={handleUpdateField}
                    onDuplicateField={handleDuplicateField}
                  />
                ) : (
                  <div className="flex-1 flex items-center justify-center p-8">
                    <div className="text-center">
                      <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                        <Settings className="h-8 w-8 text-gray-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        Nenhum campo selecionado
                      </h3>
                      <p className="text-sm text-gray-500">
                        Clique em um campo para editar suas propriedades
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'preview' && (
            <div className="flex-1 overflow-y-auto p-8 bg-gray-50 formbuilder-scroll">
              <div className="max-w-4xl mx-auto">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                      <Eye className="h-6 w-6 text-blue-600" />
                      Pré-visualização do Formulário
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                      Veja como seu formulário aparecerá para os usuários
                    </p>
                  </div>
                </div>
                <FormPreview
                  title={settings.title}
                  description={settings.description}
                  fields={fields}
                />
              </div>
            </div>
          )}

          {activeTab === 'logic' && (
            <div className="flex-1 overflow-hidden">
              <LogicOverview
                fields={fields}
                onUpdateField={handleUpdateField}
              />
            </div>
          )}

          {activeTab === 'integrations' && initialForm?.id && (
            <IntegrationsTab formId={initialForm.id} formFields={fields} />
          )}
          
          {activeTab === 'integrations' && !initialForm?.id && (
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-4xl mx-auto">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
                  <Plug className="h-12 w-12 text-yellow-600 mx-auto mb-4" />
                  <p className="text-yellow-800 font-semibold mb-2">
                    Salve o formulário primeiro
                  </p>
                  <p className="text-yellow-700 text-sm">
                    Você precisa salvar o formulário antes de configurar integrações.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'workflow' && initialForm?.id && (
            <div className="flex-1 overflow-y-auto p-8 bg-gray-50 formbuilder-scroll">
              <div className="max-w-5xl mx-auto">
                <div className="mb-8">
                  <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3 mb-2">
                    <Users className="h-7 w-7 text-blue-600" />
                    Workflow de Aprovação
                  </h2>
                  <p className="text-sm text-gray-500">
                    Configure se este formulário requer aprovação e quem pode aprovar as submissões
                  </p>
                </div>

                {/* Status Atual */}
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-blue-600" />
                    Status Atual
                  </h3>
                  
                  {approvalWorkflow?.requiresApproval ? (
                    <div className="space-y-4">
                      <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-xl">
                        <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-green-900 mb-1">
                            Aprovação Ativada
                          </p>
                          <p className="text-xs text-green-700">
                            Este formulário requer aprovação antes das submissões serem consideradas finalizadas
                          </p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-4 bg-gray-50 rounded-xl">
                          <p className="text-xs font-medium text-gray-500 mb-1">Tipo de Aprovação</p>
                          <p className="text-sm font-semibold text-gray-900">
                            {approvalWorkflow.approvalType === 'single' && 'Simples'}
                            {approvalWorkflow.approvalType === 'multiple' && 'Múltipla'}
                            {approvalWorkflow.approvalType === 'sequential' && 'Sequencial'}
                          </p>
                        </div>
                        
                        <div className="p-4 bg-gray-50 rounded-xl">
                          <p className="text-xs font-medium text-gray-500 mb-1">Aprovadores</p>
                          <p className="text-sm font-semibold text-gray-900">
                            {approvalWorkflow.approvers?.length || 0} usuário(s)
                          </p>
                        </div>
                        
                        <div className="p-4 bg-gray-50 rounded-xl">
                          <p className="text-xs font-medium text-gray-500 mb-1">Auto-aprovação</p>
                          <p className="text-sm font-semibold text-gray-900">
                            {approvalWorkflow.allowSelfApproval ? 'Permitida' : 'Bloqueada'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3 p-4 bg-gray-50 border border-gray-200 rounded-xl">
                      <AlertCircle className="h-5 w-5 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-700 mb-1">
                          Aprovação Desativada
                        </p>
                        <p className="text-xs text-gray-600">
                          As submissões deste formulário não precisam de aprovação e são finalizadas automaticamente
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Botão Configurar */}
                <div className="flex justify-center">
                  <button
                    onClick={() => setShowApprovalModal(true)}
                    className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 flex items-center gap-2 shadow-md hover:shadow-lg transform hover:scale-105"
                  >
                    <Settings className="h-5 w-5" />
                    <span>Configurar Aprovação</span>
                  </button>
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'workflow' && !initialForm?.id && (
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-4xl mx-auto">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
                  <AlertCircle className="h-12 w-12 text-yellow-600 mx-auto mb-4" />
                  <p className="text-yellow-800 font-semibold mb-2">
                    Salve o formulário primeiro
                  </p>
                  <p className="text-yellow-700 text-sm">
                    Você precisa salvar o formulário antes de configurar o workflow de aprovação.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="flex-1 overflow-y-auto p-8 bg-gray-50 formbuilder-scroll">
              <div className="max-w-5xl mx-auto">
                <div className="mb-8">
                  <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3 mb-2">
                    <Settings className="h-7 w-7 text-blue-600" />
                    Configurações do Formulário
                  </h2>
                  <p className="text-sm text-gray-500">
                    Configure as opções gerais e comportamento do formulário
                  </p>
                </div>

                {/* Card de Status Publicação */}
                {initialForm?.id && (
                  <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm mb-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          settings.status === 'PUBLISHED' 
                            ? 'bg-green-100' 
                            : 'bg-gray-100'
                        }`}>
                          <CheckCircle2 className={`h-6 w-6 ${
                            settings.status === 'PUBLISHED' 
                              ? 'text-green-600' 
                              : 'text-gray-400'
                          }`} />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">
                            Status do Formulário
                          </h3>
                          <p className="text-sm text-gray-600">
                            {settings.status === 'PUBLISHED' 
                              ? 'Formulário está publicado e pode receber submissões' 
                              : 'Formulário está em rascunho e não está visível para usuários'
                            }
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={handlePublishToggle}
                        disabled={isSaving}
                        className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center gap-2 shadow-sm ${
                          settings.status === 'PUBLISHED'
                            ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                            : 'bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:from-green-700 hover:to-emerald-700 transform hover:scale-105'
                        }`}
                      >
                        {isSaving ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Processando...</span>
                          </>
                        ) : settings.status === 'PUBLISHED' ? (
                          <>
                            <X className="h-4 w-4" />
                            <span>Despublicar</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Publicar</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Informações Básicas */}
                  <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <FileText className="h-5 w-5 text-blue-600" />
                      Informações Básicas
                    </h3>
                    
                    <div className="space-y-5">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Título do Formulário <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={settings.title}
                          onChange={(e) => updateSetting('title', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                          placeholder="Digite o título do formulário"
                          required
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Descrição
                        </label>
                        <textarea
                          value={settings.description}
                          onChange={(e) => updateSetting('description', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 resize-none"
                          rows={3}
                          placeholder="Descreva o propósito do formulário"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                          Status
                        </label>
                        <div className="flex items-center gap-6">
                          <label className="flex items-center cursor-pointer">
                            <input
                              type="radio"
                              name="status"
                              value="DRAFT"
                              checked={settings.status === 'DRAFT'}
                              onChange={(e) => updateSetting('status', e.target.value as 'DRAFT' | 'PUBLISHED')}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                            />
                            <span className="ml-2 text-sm text-gray-700">Rascunho</span>
                          </label>
                          <label className="flex items-center cursor-pointer">
                            <input
                              type="radio"
                              name="status"
                              value="PUBLISHED"
                              checked={settings.status === 'PUBLISHED'}
                              onChange={(e) => updateSetting('status', e.target.value as 'DRAFT' | 'PUBLISHED')}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                            />
                            <span className="ml-2 text-sm text-gray-700">Publicado</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Mensagens e Textos */}
                  <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                      Mensagens e Textos
                    </h3>
                    
                    <div className="space-y-5">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Mensagem de Agradecimento <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          value={settings.thankYouMessage}
                          onChange={(e) => updateSetting('thankYouMessage', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 resize-none"
                          rows={3}
                          placeholder="Obrigado! Seu formulário foi enviado com sucesso."
                          required
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Texto do Botão de Envio <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={settings.submitButtonText}
                          onChange={(e) => updateSetting('submitButtonText', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                          placeholder="Enviar"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Comportamento */}
                  <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <Settings className="h-5 w-5 text-orange-600" />
                      Comportamento
                    </h3>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                        <div>
                          <label className="text-sm font-medium text-gray-700">
                            Permitir múltiplas submissões
                          </label>
                          <p className="text-xs text-gray-500 mt-1">
                            Usuários podem enviar o formulário várias vezes
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={settings.allowMultipleSubmissions}
                          onChange={(e) => updateSetting('allowMultipleSubmissions', e.target.checked)}
                          className="h-5 w-5 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                      </div>
                      
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                        <div>
                          <label className="text-sm font-medium text-gray-700">
                            Exigir autenticação
                          </label>
                          <p className="text-xs text-gray-500 mt-1">
                            Apenas usuários logados podem enviar
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={settings.requireAuthentication}
                          onChange={(e) => updateSetting('requireAuthentication', e.target.checked)}
                          className="h-5 w-5 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                        <div>
                          <label className="text-sm font-medium text-gray-700">
                            Mostrar barra de progresso
                          </label>
                          <p className="text-xs text-gray-500 mt-1">
                            Exibe progresso de preenchimento
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={settings.showProgressBar}
                          onChange={(e) => updateSetting('showProgressBar', e.target.checked)}
                          className="h-5 w-5 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Redirecionamento */}
                  <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <Settings className="h-5 w-5 text-purple-600" />
                      Redirecionamento
                    </h3>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        URL de Redirecionamento
                      </label>
                      <input
                        type="url"
                        value={settings.redirectUrl}
                        onChange={(e) => updateSetting('redirectUrl', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                        placeholder="https://exemplo.com/obrigado"
                      />
                      <p className="text-xs text-gray-500 mt-2">
                        URL para onde redirecionar após o envio (opcional)
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Drag Overlay */}
        <DragOverlay>
          {activeId ? (
            <div className="opacity-90 transform rotate-2 scale-105 shadow-2xl border-2 border-blue-400 bg-white rounded-xl p-4">
              {getActiveField() ? (
                <div className="text-sm font-medium text-gray-900">
                  {getActiveField()?.label || 'Campo'}
                </div>
              ) : (
                <div className="text-sm font-medium text-blue-600">
                  {activeId === 'text' && 'Texto'}
                  {activeId === 'email' && 'E-mail'}
                  {activeId === 'number' && 'Número'}
                  {activeId === 'date' && 'Data'}
                  {activeId === 'textarea' && 'Texto Longo'}
                  {activeId === 'select' && 'Seleção'}
                  {activeId === 'checkbox' && 'Caixa de Seleção'}
                  {activeId === 'radio' && 'Botão de Rádio'}
                  {activeId === 'file' && 'Arquivo'}
                  {activeId === 'signature' && 'Assinatura'}
                  {activeId === 'table' && 'Tabela'}
                  {activeId === 'rating' && 'Avaliação'}
                </div>
              )}
            </div>
          ) : null}
        </DragOverlay>
        
        {/* Modal de Aprovação */}
        {initialForm?.id && (
          <ApprovalConfigModal
            formId={initialForm.id}
            formTitle={settings.title}
            isOpen={showApprovalModal}
            onClose={() => setShowApprovalModal(false)}
            onSave={async () => {
              // Recarregar o formulário para pegar o approvalWorkflow atualizado
              try {
                const updatedForm = await formService.getForm(initialForm.id);
                setApprovalWorkflow(updatedForm.formSchema?.approvalWorkflow || null);
                toast.success('Workflow de aprovação atualizado!');
              } catch (error) {
                console.error('Erro ao recarregar formulário:', error);
                toast.error('Erro ao recarregar configuração');
              }
            }}
          />
        )}
      </div>
    </DndContext>
  );
};
