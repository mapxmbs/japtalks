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
  DragOverlay as DndDragOverlay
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
import { Save, Eye, Code, Settings, Loader2, Plus, FileText, X, ArrowLeft, GitBranch } from 'lucide-react';
import { formService } from '../../services/formService';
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
  const [activeTab, setActiveTab] = useState<'build' | 'preview' | 'logic' | 'settings'>('build');
  const [fields, setFields] = useState<FormField[]>(initialForm?.formSchema?.fields || []);
  const [selectedField, setSelectedField] = useState<FormField | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  
  // Estado de loading para salvamento
  const [isSaving, setIsSaving] = useState(false);
  
  // Estado do drawer de campos
  const [isFieldDrawerOpen, setIsFieldDrawerOpen] = useState(false);
  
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
  
  // Estado das configurações do formulário
  const [settings, setSettings] = useState<FormSettings>(initialSettings);

  // Configuração de sensores otimizada
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Distância mínima para iniciar o drag
      },
    }),
    useSensor(KeyboardSensor)
  );

  // Memoização dos IDs dos campos para otimização
  const fieldIds = useMemo(() => {
    return fields.map(field => field.id);
  }, [fields]);

  // Função para adicionar campo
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

  const handleAddField = useCallback((fieldType: FormFieldType, insertAtIndex?: number) => {
    const fieldId = `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const { label, placeholder } = getFieldDefaults(fieldType);
    
    const newField: FormField = {
      id: fieldId,
      type: fieldType,
      label,
      placeholder,
      required: false,
      properties: {},
    };

    setFields(prev => {
      // Se um índice foi fornecido, insere na posição específica
      if (insertAtIndex !== undefined && insertAtIndex >= 0) {
        const newFields = [...prev];
        newFields.splice(insertAtIndex, 0, newField);
        return newFields;
      }
      // Caso contrário, adiciona no final
      return [...prev, newField];
    });
    setSelectedField(newField); // Seleciona o novo campo automaticamente
  }, []);

  // Função para atualizar campo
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
    
    // Atualizar selectedField se for o campo sendo editado
    setSelectedField(prev => {
      if (prev?.id === fieldId && updatedField) {
        return updatedField;
      }
      return prev;
    });
  }, []);

  // Função para deletar campo
  const handleDeleteField = useCallback((fieldId: string) => {
    setFields(prev => prev.filter(field => field.id !== fieldId));
    if (selectedField?.id === fieldId) {
      setSelectedField(null);
    }
  }, [selectedField]);

  // Função para duplicar campo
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

  // Função para lidar com o início do arrasto
  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event;
    setActiveId(active.id as string);
    
    // Se está arrastando um campo existente, seleciona o campo
    if (fields.some(f => f.id === active.id)) {
      setSelectedField(fields.find(f => f.id === active.id) || null);
    }
  }, [fields]);

  // Função para lidar com o arrasto sobre elementos
  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { active, over } = event;
    setOverId(over?.id as string || null);
  }, []);

  // Função para lidar com o final do arrasto
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    const activeId = active.id as string;
    const overId = over?.id as string;

    // Reset dos estados
    setActiveId(null);
    setOverId(null);

    // CENÁRIO 1: Adicionar novo campo da paleta para o canvas
    if (active.data.current?.type === 'field') {
      const fieldType = active.data.current.fieldType as FormFieldType;
      
      // Se soltou sobre um campo existente, insere antes dele
      if (over && fields.some(f => f.id === overId)) {
        const targetIndex = fields.findIndex(f => f.id === overId);
        handleAddField(fieldType, targetIndex);
      }
      // Se soltou sobre form-canvas (área vazia), adiciona no final
      else if (over && overId === 'form-canvas') {
        handleAddField(fieldType);
      }
      return;
    }

    // CENÁRIO 2: Reordenar campos existentes no canvas
    if (activeId !== overId && fields.some(f => f.id === activeId) && fields.some(f => f.id === overId)) {
      setFields((currentFields) => {
        const oldIndex = currentFields.findIndex((field) => field.id === activeId);
        const newIndex = currentFields.findIndex((field) => field.id === overId);
        
        // Validação de índices
        if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
          return currentFields;
        }

        // Usa arrayMove para reordenação suave
        return arrayMove(currentFields, oldIndex, newIndex);
      });
    }
  }, [fields, handleAddField]);

  // Função para cancelar o arrasto
  const handleDragCancel = useCallback(() => {
    setActiveId(null);
    setOverId(null);
  }, []);

  // Função para salvar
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
        // Atualizar formulário existente
        savedForm = await formService.updateForm(initialForm.id, formData);
        toast.success('Formulário atualizado com sucesso!');
      } else {
        // Criar novo formulário
        savedForm = await formService.createForm(formData);
        toast.success('Formulário criado com sucesso!');
      }

      // Chamar callback se fornecido
      if (onSave) {
        onSave(savedForm);
      }
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast.error('Erro ao salvar formulário. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  // Função para atualizar configurações específicas
  const updateSetting = <K extends keyof FormSettings>(key: K, value: FormSettings[K]) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  // Verificar se há mudanças não salvas (dirty state)
  const isDirty = useMemo(() => {
    return JSON.stringify(settings) !== JSON.stringify(initialSettings) || 
           JSON.stringify(fields) !== JSON.stringify(initialForm?.formSchema?.fields || []);
  }, [settings, initialSettings, fields, initialForm?.formSchema?.fields]);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={rectIntersection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="h-screen flex flex-col bg-gray-50">
        {/* Header Moderno */}
        <div className="bg-white border-b border-gray-200 px-8 py-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 flex-1 max-w-2xl">
              {/* Botão Voltar */}
              {onBack && (
                <button
                  onClick={onBack}
                  className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200 group flex-shrink-0"
                  title="Voltar"
                >
                  <ArrowLeft className="h-5 w-5 group-hover:-translate-x-1 transition-transform duration-200" />
                </button>
              )}
              
              {/* Título do FormBuilder */}
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900">
                  Form Builder
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                  Construa seu formulário arrastando campos da paleta
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-6">
              {/* Tabs de Navegação */}
              <div className="flex bg-gray-100 rounded-lg p-1 shadow-inner">
                <button
                  onClick={() => setActiveTab('build')}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 flex items-center space-x-2 ${
                    activeTab === 'build'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Code className="h-4 w-4" />
                  <span>Construir</span>
                </button>
                <button
                  onClick={() => setActiveTab('preview')}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 flex items-center space-x-2 ${
                    activeTab === 'preview'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Eye className="h-4 w-4" />
                  <span>Visualizar</span>
                </button>
                <button
                  onClick={() => setActiveTab('logic')}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 flex items-center space-x-2 ${
                    activeTab === 'logic'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  }`}
                  title="Gerenciar lógica condicional do formulário"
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
                  onClick={() => setActiveTab('settings')}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 flex items-center space-x-2 ${
                    activeTab === 'settings'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Settings className="h-4 w-4" />
                  <span>Configurações</span>
                </button>
              </div>
              
              {/* Botão de Salvar */}
              <button
                onClick={handleSave}
                disabled={isSaving}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center space-x-2 shadow-sm ${
                  isDirty && !isSaving
                    ? 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>{isSaving ? 'Salvando...' : 'Salvar'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content - Layout de 3 colunas */}
        <div className="flex-1 flex overflow-hidden bg-gray-50">
          {activeTab === 'build' && (
            <>
              {/* Painel de Elementos - Esquerda (320px quando aberto) */}
              <div 
                className={`bg-white border-r border-gray-200 shadow-lg transition-all duration-300 ease-in-out ${
                  isFieldDrawerOpen ? 'w-80' : 'w-0'
                } overflow-hidden flex flex-col`}
              >
                {isFieldDrawerOpen && (
                  <>
                    {/* Header do Painel */}
                    <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-indigo-600 flex-shrink-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-white flex items-center">
                          <Plus className="h-5 w-5 mr-2" />
                          Adicionar Campos
                        </h3>
                        <button
                          onClick={() => setIsFieldDrawerOpen(false)}
                          className="p-1 rounded-lg text-white hover:bg-white/20 transition-colors"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                      <p className="text-blue-100 text-sm mt-1">
                        Arraste ou clique para adicionar
                      </p>
                    </div>

                    {/* Paleta de Campos */}
                    <div className="flex-1 overflow-y-auto formbuilder-scroll panel-scroll">
                      <FieldPalette onAddField={(fieldType) => {
                        handleAddField(fieldType);
                      }} />
                    </div>
                  </>
                )}
              </div>

              {/* Form Canvas - Centro (expansível) */}
              <div className="flex-1 flex flex-col min-h-0 relative">
                {/* Botão para abrir/fechar painel de elementos */}
                <button
                  onClick={() => setIsFieldDrawerOpen(!isFieldDrawerOpen)}
                  className={`absolute top-4 z-30 bg-blue-600 hover:bg-blue-700 text-white rounded-full p-4 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-110 group ${
                    isFieldDrawerOpen ? 'left-4' : 'left-4'
                  }`}
                  title={isFieldDrawerOpen ? 'Fechar Painel de Campos' : 'Abrir Painel de Campos'}
                >
                  {isFieldDrawerOpen ? (
                    <X className="h-6 w-6 transition-transform duration-200" />
                  ) : (
                    <Plus className="h-6 w-6 group-hover:rotate-90 transition-transform duration-200" />
                  )}
                </button>

                <div className="flex-1 mx-4 my-4 min-h-0">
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

              {/* Field Properties - Direita (420px fixo) */}
              <div className="w-[420px] bg-white border-l border-gray-200 flex flex-col shadow-lg">
                <FieldProperties
                  field={selectedField}
                  allFields={fields}
                  onUpdateField={handleUpdateField}
                  onDuplicateField={handleDuplicateField}
                />
              </div>
            </>
          )}

          {activeTab === 'preview' && (
            <div className="flex-1 overflow-y-auto p-8 bg-gray-50">
              <div className="max-w-4xl mx-auto">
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

          {activeTab === 'settings' && (
            <div className="flex-1 overflow-y-auto p-8 bg-gray-50">
              <div className="max-w-5xl mx-auto">
                <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                  <Settings className="h-6 w-6 mr-3 text-blue-600" />
                  Configurações do Formulário
                </h2>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Informações Básicas */}
                  <div className="bg-white border border-gray-200 rounded-xl p-8 shadow-md hover:shadow-lg transition-shadow duration-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <FileText className="h-5 w-5 mr-2 text-blue-600" />
                      Informações Básicas
                    </h3>
                    
                    <div className="space-y-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                          Título do Formulário <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={settings.title}
                          onChange={(e) => updateSetting('title', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:border-gray-400"
                          placeholder="Digite o título do formulário"
                          required
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                          Descrição
                        </label>
                        <textarea
                          value={settings.description}
                          onChange={(e) => updateSetting('description', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:border-gray-400 resize-none"
                          rows={3}
                          placeholder="Descreva o propósito do formulário"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Status
                        </label>
                        <div className="flex items-center space-x-4">
                          <label className="flex items-center">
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
                          <label className="flex items-center">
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
                  <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <Settings className="h-5 w-5 mr-2 text-green-600" />
                      Mensagens e Textos
                    </h3>
                    
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Mensagem de Agradecimento <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          value={settings.thankYouMessage}
                          onChange={(e) => updateSetting('thankYouMessage', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Enviar"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Comportamento */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <Settings className="h-5 w-5 mr-2 text-orange-600" />
                      Comportamento
                    </h3>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div>
                          <label className="text-sm font-medium text-gray-700">
                            Permitir múltiplas submissões
                          </label>
                          <p className="text-xs text-gray-500">
                            Usuários podem enviar o formulário várias vezes
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={settings.allowMultipleSubmissions}
                          onChange={(e) => updateSetting('allowMultipleSubmissions', e.target.checked)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                      </div>
                      
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div>
                          <label className="text-sm font-medium text-gray-700">
                            Exigir autenticação
                          </label>
                          <p className="text-xs text-gray-500">
                            Apenas usuários logados podem enviar
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={settings.requireAuthentication}
                          onChange={(e) => updateSetting('requireAuthentication', e.target.checked)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div>
                          <label className="text-sm font-medium text-gray-700">
                            Mostrar barra de progresso
                          </label>
                          <p className="text-xs text-gray-500">
                            Exibe progresso de preenchimento
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={settings.showProgressBar}
                          onChange={(e) => updateSetting('showProgressBar', e.target.checked)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Redirecionamento */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <Settings className="h-5 w-5 mr-2 text-purple-600" />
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
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="https://exemplo.com/obrigado"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        URL para onde redirecionar após o envio (opcional)
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

        {/* Drag Overlay para feedback visual durante o arrasto */}
        <DndDragOverlay>
          {activeId ? (
            <div className="opacity-90 transform rotate-2 scale-105 shadow-2xl border-2 border-blue-400 bg-white rounded-lg p-4">
              {/* Renderiza o campo sendo arrastado */}
              {fields.find(f => f.id === activeId) ? (
                <div className="text-sm font-medium text-gray-900">
                  {fields.find(f => f.id === activeId)?.label || 'Campo'}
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
                </div>
              )}
            </div>
          ) : null}
        </DndDragOverlay>
        </div>
      </div>
    </DndContext>
  );
};
