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
import { FormSettingsPanel } from './FormSettingsPanel';
import { 
  Settings, 
  ArrowLeft, 
  FileText,
  CheckCircle2,
  Plug,
  Users,
  AlertCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Layers,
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
  sectorId: string;
  stateIds: string[];
}

type ActiveTab = 'build' | 'preview' | 'logic' | 'integrations' | 'workflow' | 'settings';

interface FormBuilderProps {
  initialForm?: Form;
  onSave?: (form: Form) => void;
  onBack?: () => void;
  activeTab?: ActiveTab;
  onTabChange?: (tab: ActiveTab) => void;
  initialTab?: ActiveTab;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onSaveStateChange?: (state: { isSaving: boolean; hasUnsaved: boolean }) => void;
  saveRef?: React.MutableRefObject<(() => void) | null>;
}

export const FormBuilder: React.FC<FormBuilderProps> = ({
  initialForm,
  onSave,
  onBack,
  activeTab: controlledTab,
  onTabChange,
  initialTab,
  isFullscreen = false,
  onToggleFullscreen,
  onSaveStateChange,
  saveRef,
}) => {
  const [internalTab, setInternalTab] = useState<ActiveTab>(initialTab || 'build');
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = onTabChange ?? setInternalTab;
  const [fields, setFields] = useState<FormField[]>(initialForm?.formSchema?.fields || []);
  const [selectedField, setSelectedField] = useState<FormField | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isFieldDrawerOpen, setIsFieldDrawerOpen] = useState(true);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalWorkflow, setApprovalWorkflow] = useState<any>(
    (initialForm?.formSchema as any)?.approvalWorkflow || null
  );
  
  // Configurações iniciais do formulário
  const initialSettings: FormSettings = {
    title: initialForm?.title || '',
    description: initialForm?.description || '',
    status: initialForm?.isPublished ? 'PUBLISHED' : 'DRAFT',
    thankYouMessage: initialForm?.formSchema?.settings?.successMessage || 'Obrigado! Seu formulário foi enviado com sucesso.',
    submitButtonText: initialForm?.formSchema?.settings?.submitButtonText || 'Enviar',
    allowMultipleSubmissions: initialForm?.formSchema?.settings?.allowMultipleSubmissions ?? true,
    requireAuthentication: initialForm?.formSchema?.settings?.requireAuthentication || false,
    showProgressBar: initialForm?.formSchema?.settings?.showProgressBar !== undefined ? initialForm.formSchema.settings.showProgressBar : true,
    redirectUrl: initialForm?.formSchema?.settings?.redirectUrl || '',
    successPageTitle: initialForm?.formSchema?.settings?.successPageTitle || 'Formulário Enviado',
    successPageDescription: initialForm?.formSchema?.settings?.successPageDescription || 'Obrigado por enviar o formulário.',
    sectorId: (initialForm as any)?.sectorId || '',
    stateIds: Array.isArray((initialForm?.formSchema as any)?.settings?.stateIds)
      ? (initialForm!.formSchema as any).settings.stateIds
      : []
  };
  
  const [settings, setSettings] = useState<FormSettings>(initialSettings);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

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

  useEffect(() => {
    onSaveStateChange?.({ isSaving, hasUnsaved: hasUnsavedChanges });
  }, [isSaving, hasUnsavedChanges, onSaveStateChange]);

  // Atalho de teclado Ctrl+S
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (hasUnsavedChanges && !isSaving) {
          handleSave();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasUnsavedChanges, isSaving]);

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
      address: { label: 'Endereço', placeholder: 'Digite o endereço' },
      time: { label: 'Hora', placeholder: 'Selecione a hora' },
      datetime: { label: 'Data e Hora', placeholder: 'Selecione data e hora' },
      geolocation: { label: 'Geolocalização', placeholder: '' },
      repeater: { label: 'Pedido', placeholder: '' },
      header: { label: 'Cabeçalho da Seção', placeholder: '' },
      display_image: { label: 'Imagem de orientação', placeholder: '' },
    };

    return defaults[fieldType] || { label: 'Novo Campo', placeholder: 'Digite aqui...' };
  };

  // Função para gerar nome único a partir do label
  const generateUniqueName = useCallback((label: string, excludeFieldId?: string): string => {
    if (!label) return '';
    
    const normalized = label
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .substring(0, 50);
    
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
    const uniqueName = generateUniqueName(label);
    
    const newField: FormField = {
      id: fieldId,
      type: fieldType,
      label,
      name: uniqueName,
      placeholder,
      required: false,
      properties: fieldType === 'repeater' ? {
        subFields: [
          { id: `sf_${Date.now()}_1`, type: 'text', label: 'Campo 1', placeholder: '' },
          { id: `sf_${Date.now()}_2`, type: 'text', label: 'Campo 2', placeholder: '' },
        ],
        minRows: 1,
        maxRows: 20,
      } : fieldType === 'header' ? {
        headerStyle: 'accent',
      } : fieldType === 'display_image' ? {
        imageUrl: '',
        imageAlt: '',
      } : {},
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
    toast.success(`Campo "${label}" adicionado`);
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
    toast.success('Campo removido');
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
    toast.success('Campo duplicado');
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
      setActiveTab('settings');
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
            successPageDescription: settings.successPageDescription,
            stateIds: Array.isArray(settings.stateIds) ? settings.stateIds : []
          }
        },
        isPublished: settings.status === 'PUBLISHED',
        sectorId: settings.sectorId || undefined
      };

      // Regra: Estado(s) e Setor são obrigatórios para manter organização por filtros
      if (!formData.sectorId || !formData.sectorId.trim()) {
        toast.error('Selecione um setor. É obrigatório para organizar os formulários.');
        setIsSaving(false);
        return;
      }
      const stateIds = (formData.formSchema as any).settings?.stateIds ?? [];
      if (!Array.isArray(stateIds) || stateIds.length === 0) {
        toast.error('Selecione pelo menos um estado. É obrigatório para os filtros.');
        setIsSaving(false);
        return;
      }

      let savedForm: Form;
      
      if (initialForm?.id) {
        savedForm = await formService.updateForm(initialForm.id, formData);
        toast.success('Formulário salvo');
      } else {
        savedForm = await formService.createForm(formData);
        toast.success('Formulário criado');
      }

      if (onSave) {
        onSave(savedForm);
      }
      
      setHasUnsavedChanges(false);
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast.error('Erro ao salvar formulário');
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (saveRef) saveRef.current = handleSave;
  });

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
        toast.success('Formulário despublicado');
      } else {
        await formService.publishForm(initialForm.id);
        updateSetting('status', 'PUBLISHED');
        toast.success('Formulário publicado');
      }
    } catch (error) {
      console.error('Erro ao alterar status:', error);
      toast.error('Erro ao alterar status');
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
      <div className="h-full flex flex-col min-h-0">

        {/* ===== MAIN CONTENT ===== */}
        <div className="flex-1 flex overflow-hidden min-h-0">
          {activeTab === 'build' && (
            <>
              {/* Sidebar: paleta de campos (tema claro, estilo Inbox) */}
              <aside 
                className={`flex flex-col flex-shrink-0 border-r border-zinc-200 bg-white transition-all duration-300 ${
                  isFieldDrawerOpen ? 'w-[280px]' : 'w-0'
                } overflow-hidden shadow-sm`}
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 flex-shrink-0 bg-zinc-50/80">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-white border border-zinc-200 flex items-center justify-center shadow-sm">
                      <Layers className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
                    </div>
                    <span className="text-sm font-bold text-japhub-text">Campos</span>
                  </div>
                  <button
                    onClick={() => setIsFieldDrawerOpen(false)}
                    className="p-2 rounded-lg text-japhub-gray-medium hover:text-japhub-text hover:bg-zinc-100 transition-colors"
                    title="Fechar painel"
                  >
                    <PanelLeftClose className="h-4 w-4" strokeWidth={2} />
                  </button>
                </div>
                <FieldPalette onAddField={(fieldType) => handleAddField(fieldType)} />
              </aside>

              {/* Área do canvas */}
              <div className="flex-1 flex flex-col min-h-0 min-w-0 relative">
                {!isFieldDrawerOpen && (
                  <button
                    onClick={() => setIsFieldDrawerOpen(true)}
                    className="absolute top-4 left-4 z-20 flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-zinc-200 text-japhub-text text-sm font-medium hover:bg-zinc-50 shadow-md transition-colors"
                    title="Abrir painel de campos"
                  >
                    <PanelLeftOpen className="h-4 w-4" />
                    <span>Campos</span>
                  </button>
                )}

                <div className="flex-1 overflow-y-auto main-scroll-clean px-6 lg:px-8 pt-6 pb-8 bg-white">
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

              {/* Painel de propriedades: min-h-0 para o flex filho respeitar altura e rolar por dentro */}
              <aside
                className={`flex flex-col flex-shrink-0 border-l border-zinc-200 bg-white transition-all duration-300 min-h-0 min-w-0 ${
                  selectedField ? 'w-80' : 'w-0'
                } overflow-hidden shadow-sm`}
              >
                {selectedField ? (
                  <FieldProperties
                    field={selectedField}
                    allFields={fields}
                    onUpdateField={handleUpdateField}
                    onDuplicateField={handleDuplicateField}
                    onClose={() => setSelectedField(null)}
                  />
                ) : null}
              </aside>
            </>
          )}

          {activeTab === 'preview' && (
            <div className="flex-1 overflow-y-auto main-scroll-clean bg-zinc-50">
              <FormPreview
                title={settings.title}
                description={settings.description}
                fields={fields}
              />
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
            <div className="flex-1 flex items-center justify-center p-6 bg-zinc-50">
              <div className="text-center max-w-sm">
                <div className="w-14 h-14 rounded-xl bg-zinc-100 flex items-center justify-center mx-auto mb-4">
                  <Plug className="h-7 w-7 text-zinc-400" />
                </div>
                <p className="text-sm font-semibold text-zinc-900 mb-1">Salve o formulário primeiro</p>
                <p className="text-sm text-zinc-500">
                  Você precisa salvar o formulário antes de configurar integrações.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'workflow' && initialForm?.id && (
            <div className="flex-1 overflow-y-auto main-scroll-clean bg-zinc-50">
              <div className="max-w-3xl mx-auto py-6 px-6">
                <div className="mb-5">
                  <h2 className="text-xl font-bold text-zinc-900 tracking-tight flex items-center gap-2">
                    <Users className="h-5 w-5 text-zinc-400" />
                    Workflow de Aprovação
                  </h2>
                  <p className="text-sm text-zinc-500 mt-0.5">
                    Configure o fluxo de aprovação das submissões
                  </p>
                </div>

                <div className="bg-white rounded-2xl shadow-card p-5 mb-5">
                  <h3 className="text-sm font-semibold text-zinc-900 mb-3 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-zinc-500" />
                    Status Atual
                  </h3>
                  
                  {approvalWorkflow?.requiresApproval ? (
                    <div className="space-y-4">
                      <div className="flex items-start gap-3 p-3 bg-emerald-50 rounded-xl">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-zinc-900">Aprovação Ativada</p>
                          <p className="text-sm text-zinc-500 mt-0.5">
                            Submissões requerem aprovação antes de serem finalizadas
                          </p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-3">
                        <div className="p-3 bg-zinc-50 rounded-xl">
                          <p className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-1">Tipo</p>
                          <p className="text-sm font-semibold text-zinc-900">
                            {approvalWorkflow.approvalType === 'single' && 'Simples'}
                            {approvalWorkflow.approvalType === 'multiple' && 'Múltipla'}
                            {approvalWorkflow.approvalType === 'sequential' && 'Sequencial'}
                          </p>
                        </div>
                        <div className="p-3 bg-zinc-50 rounded-xl">
                          <p className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-1">Aprovadores</p>
                          <p className="text-sm font-semibold text-zinc-900">
                            {approvalWorkflow.approvers?.length || 0}
                          </p>
                        </div>
                        <div className="p-3 bg-zinc-50 rounded-xl">
                          <p className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-1">Auto-aprovação</p>
                          <p className="text-sm font-semibold text-zinc-900">
                            {approvalWorkflow.allowSelfApproval ? 'Sim' : 'Não'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3 p-3 bg-zinc-50 rounded-xl">
                      <AlertCircle className="h-4 w-4 text-zinc-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-zinc-700">Aprovação Desativada</p>
                        <p className="text-sm text-zinc-500 mt-0.5">
                          Submissões são finalizadas automaticamente
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-center">
                  <button
                    onClick={() => setShowApprovalModal(true)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors shadow-sm"
                  >
                    <Settings className="h-4 w-4" />
                    Configurar Aprovação
                  </button>
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'workflow' && !initialForm?.id && (
            <div className="flex-1 flex items-center justify-center p-6 bg-zinc-50">
              <div className="text-center max-w-sm">
                <div className="w-14 h-14 rounded-xl bg-zinc-100 flex items-center justify-center mx-auto mb-4">
                  <AlertCircle className="h-7 w-7 text-zinc-400" />
                </div>
                <p className="text-sm font-semibold text-zinc-900 mb-1">Salve o formulário primeiro</p>
                <p className="text-sm text-zinc-500">
                  Você precisa salvar o formulário antes de configurar o workflow.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <FormSettingsPanel
              settings={settings}
              updateSetting={updateSetting}
              handlePublishToggle={handlePublishToggle}
              isSaving={isSaving}
              initialForm={initialForm}
            />
          )}
        </div>

        {/* Drag Overlay - design system */}
        <DragOverlay>
          {activeId ? (
            <div className="opacity-95 transform rotate-1 shadow-card border-2 border-japhub-gray-dark bg-white rounded-xl px-4 py-3">
              {getActiveField() ? (
                <div className="text-sm font-semibold text-japhub-black">
                  {getActiveField()?.label || 'Campo'}
                </div>
              ) : (
                <div className="text-sm font-medium text-japhub-gray-dark">
                  {activeId === 'text' && 'Texto'}
                  {activeId === 'email' && 'E-mail'}
                  {activeId === 'number' && 'Número'}
                  {activeId === 'date' && 'Data'}
                  {activeId === 'textarea' && 'Texto Longo'}
                  {activeId === 'select' && 'Seleção'}
                  {activeId === 'checkbox' && 'Checkbox'}
                  {activeId === 'radio' && 'Rádio'}
                  {activeId === 'file' && 'Arquivo'}
                  {activeId === 'signature' && 'Assinatura'}
                  {activeId === 'table' && 'Tabela'}
                  {activeId === 'rating' && 'Avaliação'}
                  {activeId === 'url' && 'URL'}
                  {activeId === 'phone' && 'Telefone'}
                  {activeId === 'cep' && 'CEP'}
                  {activeId === 'cpf' && 'CPF'}
                  {activeId === 'cnpj' && 'CNPJ'}
                  {activeId === 'time' && 'Horário'}
                  {activeId === 'datetime' && 'Data e Hora'}
                  {activeId === 'geolocation' && 'Localização'}
                  {activeId === 'address' && 'Endereço'}
                  {activeId === 'header' && 'Cabeçalho'}
                  {activeId === 'display_image' && 'Imagem (orientação)'}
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
              try {
                const updatedForm = await formService.getForm(initialForm.id);
                setApprovalWorkflow((updatedForm.formSchema as any)?.approvalWorkflow || null);
                toast.success('Workflow atualizado');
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
