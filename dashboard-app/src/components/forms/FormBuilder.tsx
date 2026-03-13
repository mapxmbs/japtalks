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
  Save, 
  Eye, 
  Settings, 
  Loader2, 
  ArrowLeft, 
  GitBranch,
  FileText,
  CheckCircle2,
  Plug,
  Users,
  AlertCircle,
  PanelLeftClose,
  PanelLeftOpen,
  LayoutGrid,
  Layers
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

interface FormBuilderProps {
  initialForm?: Form;
  onSave?: (form: Form) => void;
  onBack?: () => void;
  initialTab?: ActiveTab;
}

type ActiveTab = 'build' | 'preview' | 'logic' | 'integrations' | 'workflow' | 'settings';

interface TabConfig {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | string;
}

export const FormBuilder: React.FC<FormBuilderProps> = ({ initialForm, onSave, onBack, initialTab }) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialTab || 'build');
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
    allowMultipleSubmissions: initialForm?.formSchema?.settings?.allowMultipleSubmissions || false,
    requireAuthentication: initialForm?.formSchema?.settings?.requireAuthentication || false,
    showProgressBar: initialForm?.formSchema?.settings?.showProgressBar !== undefined ? initialForm.formSchema.settings.showProgressBar : true,
    redirectUrl: initialForm?.formSchema?.settings?.redirectUrl || '',
    successPageTitle: initialForm?.formSchema?.settings?.successPageTitle || 'Formulário Enviado',
    successPageDescription: initialForm?.formSchema?.settings?.successPageDescription || 'Obrigado por enviar o formulário.',
    sectorId: (initialForm as any)?.sectorId || '',
    stateIds: Array.isArray((initialForm?.formSchema as any)?.settings?.stateIds)
      ? (initialForm.formSchema as any).settings.stateIds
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

  // Tabs config com badges dinâmicos
  const tabs: TabConfig[] = useMemo(() => [
    { id: 'build', label: 'Construir', icon: LayoutGrid },
    { id: 'preview', label: 'Visualizar', icon: Eye },
    { 
      id: 'logic', label: 'Lógica', icon: GitBranch, 
      badge: fields.filter(f => f.conditional).length || undefined 
    },
    { id: 'integrations', label: 'Integrações', icon: Plug },
    { 
      id: 'workflow', label: 'Workflow', icon: Users, 
      badge: approvalWorkflow?.requiresApproval ? '✓' : undefined 
    },
    { id: 'settings', label: 'Config.', icon: Settings },
  ], [fields, approvalWorkflow]);

  // Detectar mudanças não salvas
  useEffect(() => {
    const isDirty = JSON.stringify(settings) !== JSON.stringify(initialSettings) || 
                   JSON.stringify(fields) !== JSON.stringify(initialForm?.formSchema?.fields || []);
    setHasUnsavedChanges(isDirty);
  }, [settings, fields, initialSettings, initialForm?.formSchema?.fields]);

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
      <div className="h-screen flex flex-col bg-japhub-gray-light">
        {/* ===== HEADER ===== */}
        <header className="bg-white border-b-2 border-gray-300 z-10 flex-shrink-0 shadow-sm">
          <div className="flex items-center min-h-[56px] h-14 px-4 lg:px-6 gap-4">
            {/* Left: Back + Title */}
            <div className="flex items-center gap-3 min-w-0 flex-shrink-0">
              {onBack && (
                <button
                  onClick={onBack}
                  className="btn btn-ghost p-2 rounded-xl text-japhub-gray-medium hover:text-japhub-black hover:bg-japhub-gray-light"
                  title="Voltar"
                >
                  <ArrowLeft className="h-5 w-5" strokeWidth={2} />
                </button>
              )}
              
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-japhub-gray-dark flex items-center justify-center flex-shrink-0">
                  <FileText className="h-5 w-5 text-white" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <h1 className="text-lg font-bold text-japhub-black truncate leading-tight tracking-tight">
                    {settings.title || 'Novo Formulário'}
                  </h1>
                  <p className="text-xs text-japhub-gray-medium leading-tight mt-0.5">
                    {fields.length} campo{fields.length !== 1 ? 's' : ''}
                    {hasUnsavedChanges && (
                      <span className="ml-1.5 text-japhub-gray-dark font-semibold">
                        · Não salvo
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Center: Tabs */}
            <nav className="flex-1 flex items-center justify-center">
              <div className="flex items-center bg-japhub-gray-light rounded-xl p-1 border border-gray-300">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                        isActive
                          ? 'bg-white text-japhub-black shadow-md border border-gray-200'
                          : 'text-japhub-gray-dark hover:text-japhub-black hover:bg-white/80'
                      }`}
                    >
                      <Icon className="h-4 w-4 flex-shrink-0" strokeWidth={2} />
                      <span className="hidden lg:inline">{tab.label}</span>
                      {tab.badge !== undefined && (
                        <span className={`ml-0.5 px-2 py-0.5 text-[10px] font-bold rounded-full leading-none ${
                          isActive 
                            ? 'bg-japhub-gray-light text-japhub-gray-dark' 
                            : 'bg-gray-200 text-japhub-gray-medium'
                        }`}>
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </nav>

            {/* Right: Actions */}
            <div className="flex items-center gap-3 flex-shrink-0">
              {initialForm?.id && (
                <span className={settings.status === 'PUBLISHED' ? 'badge badge-success' : 'badge badge-gray'}>
                  {settings.status === 'PUBLISHED' ? 'Publicado' : 'Rascunho'}
                </span>
              )}
              
              <button
                onClick={handleSave}
                disabled={isSaving || !hasUnsavedChanges}
                className={`btn flex items-center gap-2 px-4 py-2 ${
                  hasUnsavedChanges && !isSaving
                    ? 'btn-primary'
                    : 'btn-secondary opacity-60 cursor-not-allowed'
                }`}
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
                ) : (
                  <Save className="h-4 w-4" strokeWidth={2} />
                )}
                <span>{isSaving ? 'Salvando...' : 'Salvar'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* ===== MAIN CONTENT ===== */}
        <div className="flex-1 flex overflow-hidden">
          {activeTab === 'build' && (
            <>
              {/* Sidebar: Field Palette - design system sidebar */}
              <aside 
                className={`sidebar transition-all duration-300 ease-in-out flex flex-col flex-shrink-0 ${
                  isFieldDrawerOpen ? 'w-[280px]' : 'w-0'
                } overflow-hidden`}
              >
                <div className="flex items-center justify-between px-4 py-3.5 border-b-2 border-gray-300 flex-shrink-0 bg-white">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-japhub-gray-light border border-gray-300 flex items-center justify-center">
                      <Layers className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
                    </div>
                    <span className="text-sm font-bold text-japhub-black">Campos</span>
                  </div>
                  <button
                    onClick={() => setIsFieldDrawerOpen(false)}
                    className="btn btn-ghost p-2 rounded-lg text-japhub-gray-medium hover:text-japhub-black"
                    title="Fechar painel"
                  >
                    <PanelLeftClose className="h-4 w-4" strokeWidth={2} />
                  </button>
                </div>
                
                <FieldPalette onAddField={(fieldType) => {
                  handleAddField(fieldType);
                }} />
              </aside>

              {/* Canvas Area */}
              <div className="flex-1 flex flex-col min-h-0 relative">
                {/* Toggle sidebar button */}
                {!isFieldDrawerOpen && (
                  <button
                    onClick={() => setIsFieldDrawerOpen(true)}
                    className="btn btn-secondary btn-sm absolute top-3 left-3 z-20 flex items-center gap-1.5"
                    title="Abrir painel de campos"
                  >
                    <PanelLeftOpen className="h-3.5 w-3.5" />
                    <span>Campos</span>
                  </button>
                )}

                <div className="flex-1 overflow-y-auto main-scroll-clean p-6 lg:p-8">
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

              {/* Properties Panel - design system */}
              <aside className={`sidebar border-l flex flex-col flex-shrink-0 transition-all duration-300 ${
                selectedField ? 'w-80' : 'w-0'
              } overflow-hidden`}>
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
            <div className="flex-1 overflow-y-auto main-scroll-clean bg-japhub-gray-light">
              <div className="max-w-3xl mx-auto py-8 px-6 lg:px-8">
                <div className="mb-6">
                  <h2 className="text-xl font-bold text-japhub-black flex items-center gap-2 tracking-tight">
                    <Eye className="h-5 w-5 text-japhub-gray-dark" />
                    Pré-visualização
                  </h2>
                  <p className="text-sm text-japhub-gray-medium mt-0.5">
                    Como seu formulário aparecerá para os usuários
                  </p>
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
            <div className="flex-1 flex items-center justify-center p-6 bg-japhub-gray-light">
              <div className="empty-state max-w-sm">
                <div className="empty-state-icon mx-auto w-16 h-16 rounded-xl bg-japhub-gray-light flex items-center justify-center border border-gray-200">
                  <Plug className="h-8 w-8 text-japhub-gray-medium" />
                </div>
                <p className="empty-state-title">Salve o formulário primeiro</p>
                <p className="empty-state-description text-sm">
                  Você precisa salvar o formulário antes de configurar integrações.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'workflow' && initialForm?.id && (
            <div className="flex-1 overflow-y-auto main-scroll-clean bg-japhub-gray-light">
              <div className="max-w-3xl mx-auto py-8 px-6 lg:px-8">
                <div className="mb-6">
                  <h2 className="text-xl font-bold text-japhub-black flex items-center gap-2 tracking-tight">
                    <Users className="h-5 w-5 text-japhub-gray-dark" />
                    Workflow de Aprovação
                  </h2>
                  <p className="text-sm text-japhub-gray-medium mt-0.5">
                    Configure o fluxo de aprovação das submissões
                  </p>
                </div>

                {/* Status card - design system */}
                <div className="card p-6 mb-6">
                  <h3 className="text-sm font-semibold text-japhub-black mb-3 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-japhub-gray-dark" />
                    Status Atual
                  </h3>
                  
                  {approvalWorkflow?.requiresApproval ? (
                    <div className="space-y-4">
                      <div className="flex items-start gap-3 p-3 alert alert-success rounded-lg">
                        <CheckCircle2 className="h-4 w-4 text-japhub-gray-dark mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-japhub-black">Aprovação Ativada</p>
                          <p className="text-xs text-japhub-gray-medium mt-0.5">
                            Submissões requerem aprovação antes de serem finalizadas
                          </p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-3">
                        <div className="p-3 bg-japhub-gray-light rounded-lg">
                          <p className="text-[10px] font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Tipo</p>
                          <p className="text-sm font-semibold text-japhub-black">
                            {approvalWorkflow.approvalType === 'single' && 'Simples'}
                            {approvalWorkflow.approvalType === 'multiple' && 'Múltipla'}
                            {approvalWorkflow.approvalType === 'sequential' && 'Sequencial'}
                          </p>
                        </div>
                        <div className="p-3 bg-japhub-gray-light rounded-lg">
                          <p className="text-[10px] font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Aprovadores</p>
                          <p className="text-sm font-semibold text-japhub-black">
                            {approvalWorkflow.approvers?.length || 0}
                          </p>
                        </div>
                        <div className="p-3 bg-japhub-gray-light rounded-lg">
                          <p className="text-[10px] font-medium text-japhub-gray-medium uppercase tracking-wide mb-1">Auto-aprovação</p>
                          <p className="text-sm font-semibold text-japhub-black">
                            {approvalWorkflow.allowSelfApproval ? 'Sim' : 'Não'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3 p-3 bg-japhub-gray-light border border-gray-200 rounded-lg">
                      <AlertCircle className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-japhub-gray-dark">Aprovação Desativada</p>
                        <p className="text-xs text-japhub-gray-medium mt-0.5">
                          Submissões são finalizadas automaticamente
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-center">
                  <button
                    onClick={() => setShowApprovalModal(true)}
                    className="btn btn-primary flex items-center gap-2"
                  >
                    <Settings className="h-4 w-4" />
                    Configurar Aprovação
                  </button>
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'workflow' && !initialForm?.id && (
            <div className="flex-1 flex items-center justify-center p-6 bg-japhub-gray-light">
              <div className="empty-state max-w-sm">
                <div className="empty-state-icon mx-auto w-16 h-16 rounded-xl bg-japhub-gray-light flex items-center justify-center border border-gray-200">
                  <AlertCircle className="h-8 w-8 text-japhub-gray-medium" />
                </div>
                <p className="empty-state-title">Salve o formulário primeiro</p>
                <p className="empty-state-description text-sm">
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
