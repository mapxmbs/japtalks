import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';
import {
  Building2,
  FileText,
  Search,
  Plus,
  X,
  ChevronDown,
  ChevronUp,
  MapPin,
  Layers,
  Eye,
  EyeOff,
  Power,
} from 'lucide-react';
import {
  PageTransition,
  EmptyState,
  FormCardSkeletonGrid,
} from '../../components/ui';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { useAuth } from '../../contexts/AuthContext';
import {
  Sector,
  sectorService,
} from '../../services/sectorService';
import { formService } from '../../services/formService';
import { Form } from '../../types/form';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import toast from 'react-hot-toast';

interface ActiveState {
  id: string;
  name: string;
  isActive: boolean;
}

const API_BASE_URL = (() => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  if (envURL)
    return envURL.endsWith('/api')
      ? envURL
      : `${envURL.replace(/\/$/, '')}/api`;
  return 'http://localhost:3001/api';
})();

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem('japhub_token');
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
};

const getFormStateIds = (form: Form): string[] => {
  return (form.formSchema?.settings as any)?.stateIds || [];
};

const updateFormAssignment = async (
  formId: string,
  data: { sectorId?: string | null; stateIds?: string[] }
): Promise<void> => {
  const response = await fetch(
    `${API_BASE_URL}/forms/${formId}/assignment`,
    {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    }
  );
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || `HTTP ${response.status}`);
  }
};

const fetchStates = async (): Promise<ActiveState[]> => {
  const response = await fetch(`${API_BASE_URL}/states`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const result = await response.json();
  return result.data || [];
};

// ─── Sub-components ──────────────────────────────────────────────────────────

interface FormLayoutItemProps {
  form: Form;
  allSectors: Sector[];
  activeStates: ActiveState[];
  selectedStateId: string;
  onRemove: () => void;
  onChangeSector: (sectorId: string | null) => void;
  onToggleState: (stateId: string) => void;
  onToggleActive: () => void;
  isEditingStates: boolean;
  onEditStates: () => void;
}

const FormLayoutItem: React.FC<FormLayoutItemProps> = ({
  form,
  allSectors,
  activeStates,
  selectedStateId,
  onRemove,
  onChangeSector,
  onToggleState,
  onToggleActive,
  isEditingStates,
  onEditStates,
}) => {
  const stateIds = getFormStateIds(form);
  const isInactive = !form.isActive;

  return (
    <div className="group">
      <div className={clsx('flex items-center gap-3 px-5 py-3.5 hover:bg-zinc-50/80 transition-colors', isInactive && 'opacity-50')}>
        <FileText className={clsx('w-4 h-4 shrink-0', isInactive ? 'text-amber-500' : 'text-zinc-400')} strokeWidth={2} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className={clsx(DesignTokens.typography.label, '!text-zinc-900 truncate')}>{form.title}</p>
            {isInactive ? (
              <button
                onClick={(e) => { e.stopPropagation(); onToggleActive(); }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border-0 text-sm font-medium text-amber-700 shrink-0 hover:bg-amber-100 transition-colors"
                title="Clique para ativar este formulário"
              >
                <EyeOff className="w-3 h-3" />
                Inativo
              </button>
            ) : (
              <button
                onClick={(e) => { e.stopPropagation(); onToggleActive(); }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border-0 text-sm font-medium text-emerald-700 shrink-0 hover:bg-emerald-100 transition-colors opacity-0 group-hover:opacity-100"
                title="Clique para desativar este formulário"
              >
                <Eye className="w-3 h-3" />
                Ativo
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1 mt-1.5">
            {stateIds.map((sid) => (
              <span
                key={sid}
                className={clsx(
                  'inline-flex items-center px-1.5 py-0.5 rounded text-sm font-semibold leading-none',
                  sid === selectedStateId ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-500'
                )}
              >
                {sid}
              </span>
            ))}
            <button
              onClick={onEditStates}
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-sm font-medium text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 transition-colors"
              title="Editar estados"
            >
              <MapPin className="w-3 h-3" />
              ±
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={form.sectorId || ''}
            onChange={(e) => onChangeSector(e.target.value || null)}
            className="text-sm font-medium text-zinc-700 bg-zinc-100 border-0 rounded-lg px-2.5 py-1.5 max-w-[140px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 transition-colors"
            title="Mudar setor"
          >
            <option value="">Sem setor</option>
            {allSectors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            onClick={onRemove}
            className="p-1.5 rounded-lg text-zinc-300 hover:bg-red-50 hover:text-red-500 transition-colors"
            title={`Remover de ${selectedStateId}`}
          >
            <X className="w-3.5 h-3.5" strokeWidth={2} />
          </button>
        </div>
      </div>
      <AnimatePresence>
        {isEditingStates && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-4 pt-1">
              <p className={clsx(DesignTokens.typography.label, 'mb-2')}>
                Selecione os estados em que este formulário aparece:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeStates.map((state) => {
                  const isActive = stateIds.includes(state.id);
                  return (
                    <button
                      key={state.id}
                      onClick={() => onToggleState(state.id)}
                      className={clsx(
                        'px-3 py-1.5 rounded-lg text-sm font-semibold transition-all duration-150 border-0',
                        isActive
                          ? 'bg-zinc-900 text-white shadow-sm'
                          : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200'
                      )}
                      title={`${state.name} (${state.id})`}
                    >
                      {state.id}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface SectorLayoutCardProps {
  sector: Sector & { forms: Form[] };
  allSectors: Sector[];
  activeStates: ActiveState[];
  selectedStateId: string;
  isExpanded: boolean;
  onToggle: () => void;
  onRemoveForm: (formId: string) => void;
  onChangeSector: (formId: string, sectorId: string | null) => void;
  onToggleState: (formId: string, stateId: string) => void;
  onToggleActive: (formId: string) => void;
  onAddForm: () => void;
  editingStatesFormId: string | null;
  onEditStates: (formId: string | null) => void;
}

const SectorLayoutCard: React.FC<SectorLayoutCardProps> = ({
  sector,
  allSectors,
  activeStates,
  selectedStateId,
  isExpanded,
  onToggle,
  onRemoveForm,
  onChangeSector,
  onToggleState,
  onToggleActive,
  onAddForm,
  editingStatesFormId,
  onEditStates,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={clsx(DesignTokens.card.base, 'overflow-hidden')}
    >
      <button
        type="button"
        onClick={onToggle}
        className={clsx(
          'flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors focus:outline-none',
          isExpanded ? 'bg-zinc-50/50' : 'hover:bg-zinc-50/80'
        )}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
            style={{ backgroundColor: sector.color || '#3B82F6' }}
          >
            {sector.icon ? (
              <span className="text-xl leading-none">{sector.icon}</span>
            ) : (
              <Building2 className="w-5 h-5 text-white" strokeWidth={2} />
            )}
          </div>
          <div className="min-w-0">
            <h3 className={clsx(DesignTokens.typography.label, '!text-zinc-900 !text-base truncate')}>
              {sector.name}
            </h3>
            {sector.description && (
              <p className="text-sm text-zinc-400 truncate">
                {sector.description}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="text-sm font-medium text-zinc-400 bg-zinc-100/80 px-2.5 py-1 rounded-lg">
            {sector.forms.length}{' '}
            {sector.forms.length === 1 ? 'formulário' : 'formulários'}
          </span>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-zinc-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-zinc-400" />
          )}
        </div>
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-zinc-100">
              {sector.forms.length === 0 ? (
                <div className="px-5 py-6 text-center">
                  <p className="text-sm text-zinc-400">
                    Nenhum formulário neste setor para o estado selecionado
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-50">
                  {sector.forms.map((form) => (
                    <FormLayoutItem
                      key={form.id}
                      form={form}
                      allSectors={allSectors}
                      activeStates={activeStates}
                      selectedStateId={selectedStateId}
                      onRemove={() => onRemoveForm(form.id)}
                      onChangeSector={(sId) => onChangeSector(form.id, sId)}
                      onToggleState={(stId) => onToggleState(form.id, stId)}
                      onToggleActive={() => onToggleActive(form.id)}
                      isEditingStates={editingStatesFormId === form.id}
                      onEditStates={() =>
                        onEditStates(
                          editingStatesFormId === form.id ? null : form.id
                        )
                      }
                    />
                  ))}
                </div>
              )}
              <div className="px-5 py-3 border-t border-zinc-100">
                <button
                  onClick={onAddForm}
                  className="flex items-center gap-2 text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors"
                >
                  <Plus className="w-4 h-4" strokeWidth={2} />
                  Adicionar formulário
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

interface AddFormModalProps {
  sectorId: string;
  sectorName: string;
  availableForms: Form[];
  sectors: Sector[];
  selectedStateId: string;
  onAdd: (formId: string) => void;
  onClose: () => void;
}

const AddFormModal: React.FC<AddFormModalProps> = ({
  sectorName,
  availableForms,
  sectors,
  selectedStateId,
  onAdd,
  onClose,
}) => {
  const [search, setSearch] = useState('');

  const filtered = availableForms.filter(
    (f) =>
      !search ||
      f.title.toLowerCase().includes(search.toLowerCase()) ||
      f.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={DesignTokens.modal.overlay}>
      <motion.div
        className={clsx(DesignTokens.modal.container, 'max-w-lg max-h-[80vh]')}
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      >
        <div className={DesignTokens.modal.header}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-zinc-900 flex items-center justify-center shrink-0">
                <Plus className="w-5 h-5 text-white" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <h2 className={clsx(DesignTokens.typography.modalTitle, 'truncate')}>
                  Adicionar a {sectorName}
                </h2>
                <p className={DesignTokens.typography.bodySmall}>
                  Estado: {selectedStateId}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-zinc-500 hover:bg-zinc-100 transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar formulário..."
              className={clsx(DesignTokens.form.controlSm, '!pl-9')}
              autoFocus
            />
          </div>
        </div>
        <div className={clsx(DesignTokens.modal.body, 'p-2')}>
          {filtered.length === 0 ? (
            <div className="text-center py-10">
              <FileText className="w-10 h-10 text-zinc-200 mx-auto mb-3" />
              <p className={DesignTokens.typography.bodySmall}>
                {search
                  ? 'Nenhum formulário encontrado'
                  : 'Todos os formulários já estão neste setor'}
              </p>
            </div>
          ) : (
            filtered.map((form) => {
              const formStates = getFormStateIds(form);
              const currentSector = sectors.find(
                (s) => s.id === form.sectorId
              );
              return (
                <button
                  key={form.id}
                  onClick={() => {
                    onAdd(form.id);
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-zinc-50 transition-colors text-left"
                >
                  <div className="w-9 h-9 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0 border-0">
                    <FileText className="w-4 h-4 text-zinc-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-zinc-900 truncate">
                      {form.title}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {currentSector && (
                        <span className="text-sm font-semibold text-zinc-500">
                          {currentSector.name}
                        </span>
                      )}
                      {formStates.length > 0 && (
                        <span className="text-sm text-zinc-400">
                          {formStates.join(', ')}
                        </span>
                      )}
                    </div>
                  </div>
                  <Plus className="w-4 h-4 text-zinc-400 shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </motion.div>
    </div>
  );
};

// ─── Main Component ──────────────────────────────────────────────────────────

export const FormLayoutBuilder: React.FC = () => {
  const { user } = useAuth();

  const [forms, setForms] = useState<Form[]>([]);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [activeStates, setActiveStates] = useState<ActiveState[]>([]);
  const [selectedStateId, setSelectedStateId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'layout' | 'available'>('layout');
  const [addFormToSectorId, setAddFormToSectorId] = useState<string | null>(null);
  const [expandedSectors, setExpandedSectors] = useState<Record<string, boolean>>({});
  const [editingStatesFormId, setEditingStatesFormId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [formsData, sectorsData, statesData] = await Promise.all([
        formService.getForms(false),
        sectorService.getSectors(false),
        fetchStates(),
      ]);
      setForms(formsData);
      setSectors(sectorsData);
      const active = statesData.filter((s) => s.isActive);
      setActiveStates(active);

      setSelectedStateId((prev) => {
        if (prev && active.some((s) => s.id === prev)) return prev;
        return active[0]?.id || null;
      });
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar dados do construtor');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const publishedForms = useMemo(
    () => forms.filter((f) => f.isPublished),
    [forms]
  );

  const formsInState = useMemo(() => {
    if (!selectedStateId) return [];
    return publishedForms.filter((f) =>
      getFormStateIds(f).includes(selectedStateId)
    );
  }, [publishedForms, selectedStateId]);

  const formsNotInState = useMemo(() => {
    if (!selectedStateId) return publishedForms;
    return publishedForms.filter(
      (f) => !getFormStateIds(f).includes(selectedStateId)
    );
  }, [publishedForms, selectedStateId]);

  const activeSectors = useMemo(
    () => sectors.filter((s) => s.isActive),
    [sectors]
  );

  const sectorGroups = useMemo(() => {
    return activeSectors.map((sector) => ({
      ...sector,
      forms: formsInState.filter((f) => f.sectorId === sector.id),
    }));
  }, [activeSectors, formsInState]);

  const unassignedForms = useMemo(() => {
    return formsInState.filter((f) => !f.sectorId);
  }, [formsInState]);

  const inactiveFormsCount = useMemo(() => {
    return formsInState.filter((f) => !f.isActive).length;
  }, [formsInState]);

  const updateLocalForm = useCallback(
    (formId: string, updater: (form: Form) => Form) => {
      setForms((prev) =>
        prev.map((f) => (f.id === formId ? updater(f) : f))
      );
    },
    []
  );

  const handleAddFormToState = useCallback(
    async (formId: string, sectorId: string) => {
      if (!selectedStateId) return;
      const form = forms.find((f) => f.id === formId);
      if (!form) return;

      const currentStateIds = getFormStateIds(form);
      const newStateIds = currentStateIds.includes(selectedStateId)
        ? currentStateIds
        : [...currentStateIds, selectedStateId];

      try {
        await updateFormAssignment(formId, {
          sectorId,
          stateIds: newStateIds,
        });
        updateLocalForm(formId, (f) => ({
          ...f,
          sectorId,
          formSchema: {
            ...f.formSchema,
            settings: { ...f.formSchema.settings, stateIds: newStateIds },
          },
        }));
        toast.success('Formulário adicionado ao setor');
      } catch (error: any) {
        toast.error(error.message || 'Erro ao adicionar formulário');
      }
    },
    [forms, selectedStateId, updateLocalForm]
  );

  const handleRemoveFormFromState = useCallback(
    async (formId: string) => {
      if (!selectedStateId) return;
      const form = forms.find((f) => f.id === formId);
      if (!form) return;

      const currentStateIds = getFormStateIds(form);
      const newStateIds = currentStateIds.filter(
        (id) => id !== selectedStateId
      );

      try {
        await updateFormAssignment(formId, { stateIds: newStateIds });
        updateLocalForm(formId, (f) => ({
          ...f,
          formSchema: {
            ...f.formSchema,
            settings: { ...f.formSchema.settings, stateIds: newStateIds },
          },
        }));
        toast.success(`Removido de ${selectedStateId}`);
      } catch (error: any) {
        toast.error(error.message || 'Erro ao remover formulário');
      }
    },
    [forms, selectedStateId, updateLocalForm]
  );

  const handleChangeFormSector = useCallback(
    async (formId: string, newSectorId: string | null) => {
      try {
        await updateFormAssignment(formId, { sectorId: newSectorId });
        updateLocalForm(formId, (f) => ({
          ...f,
          sectorId: newSectorId || undefined,
        }));
        const sectorName = newSectorId
          ? sectors.find((s) => s.id === newSectorId)?.name
          : 'Sem setor';
        toast.success(`Movido para ${sectorName}`);
      } catch (error: any) {
        toast.error(error.message || 'Erro ao alterar setor');
      }
    },
    [sectors, updateLocalForm]
  );

  const handleToggleFormState = useCallback(
    async (formId: string, stateId: string) => {
      const form = forms.find((f) => f.id === formId);
      if (!form) return;

      const currentStateIds = getFormStateIds(form);
      const newStateIds = currentStateIds.includes(stateId)
        ? currentStateIds.filter((id) => id !== stateId)
        : [...currentStateIds, stateId];

      try {
        await updateFormAssignment(formId, { stateIds: newStateIds });
        updateLocalForm(formId, (f) => ({
          ...f,
          formSchema: {
            ...f.formSchema,
            settings: { ...f.formSchema.settings, stateIds: newStateIds },
          },
        }));
      } catch (error: any) {
        toast.error(error.message || 'Erro ao alterar estado');
      }
    },
    [forms, updateLocalForm]
  );

  const handleToggleFormActive = useCallback(
    async (formId: string) => {
      const form = forms.find((f) => f.id === formId);
      if (!form) return;

      const newIsActive = !form.isActive;

      try {
        await formService.updateForm(formId, { isActive: newIsActive });
        updateLocalForm(formId, (f) => ({ ...f, isActive: newIsActive }));
        toast.success(
          newIsActive
            ? `"${form.title}" ativado — agora aparece no app de preenchimento`
            : `"${form.title}" desativado — não aparece mais no app de preenchimento`
        );
      } catch (error: any) {
        toast.error(error.message || 'Erro ao alterar status do formulário');
      }
    },
    [forms, updateLocalForm]
  );

  const handleActivateAllInState = useCallback(async () => {
    const inactiveForms = formsInState.filter((f) => !f.isActive);
    if (inactiveForms.length === 0) return;

    try {
      await Promise.all(
        inactiveForms.map((f) =>
          formService.updateForm(f.id, { isActive: true })
        )
      );
      setForms((prev) =>
        prev.map((f) =>
          inactiveForms.some((inf) => inf.id === f.id)
            ? { ...f, isActive: true }
            : f
        )
      );
      toast.success(
        `${inactiveForms.length} formulário${inactiveForms.length > 1 ? 's' : ''} ativado${inactiveForms.length > 1 ? 's' : ''}`
      );
    } catch (error: any) {
      toast.error(error.message || 'Erro ao ativar formulários');
    }
  }, [formsInState]);

  const toggleSector = (sectorId: string) => {
    setExpandedSectors((prev) => ({
      ...prev,
      [sectorId]: prev[sectorId] === false ? true : prev[sectorId] === undefined ? false : !prev[sectorId],
    }));
  };

  const getAvailableFormsForSector = (sectorId: string) => {
    if (!selectedStateId) return [];
    return publishedForms.filter((f) => {
      const stateIds = getFormStateIds(f);
      const isInCurrentState = stateIds.includes(selectedStateId);
      const isInThisSector = f.sectorId === sectorId;
      return !(isInCurrentState && isInThisSector);
    });
  };

  const selectedStateName =
    activeStates.find((s) => s.id === selectedStateId)?.name || '';

  const toolbarFilters = activeStates.map((s) => ({
    id: s.id,
    label: s.id,
  }));

  if (isLoading) {
    return (
      <PageTransition>
        <DashboardLayout
          user={user}
          header={
            <PageHeader
              variant="screen"
              title="Construtor de Layout"
              description="Carregando dados..."
            />
          }
        >
          <FormCardSkeletonGrid count={6} />
        </DashboardLayout>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <DashboardLayout
        user={user}
        header={
          <PageHeader
            variant="screen"
            title="Construtor de Layout"
            description="Configure quais formulários aparecem em cada setor e estado no app de submissão"
          />
        }
      >
        <PageToolbar
          filters={toolbarFilters}
          activeFilter={selectedStateId || undefined}
          onFilterChange={(id) => setSelectedStateId(id)}
          searchPlaceholder="Buscar formulário..."
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
        />

        {selectedStateId ? (
          <div className={clsx(DesignTokens.projectTab.card, 'mt-4')}>
            {/* Pills + Stats */}
            <div className="flex flex-wrap items-center gap-3 pb-5 border-b border-zinc-100 mb-5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('layout')}
                  className={clsx(
                    DesignTokens.projectTab.pill,
                    activeTab === 'layout' ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive
                  )}
                >
                  <Layers className="w-4 h-4" strokeWidth={2} />
                  Layout
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('available')}
                  className={clsx(
                    DesignTokens.projectTab.pill,
                    activeTab === 'available' ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive
                  )}
                >
                  <Plus className="w-4 h-4" strokeWidth={2} />
                  Disponíveis
                  {formsNotInState.length > 0 && (
                    <span className={clsx(
                      'ml-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full text-sm font-bold',
                      activeTab === 'available' ? 'bg-white/20 text-white' : 'bg-zinc-200 text-zinc-600'
                    )}>
                      {formsNotInState.length}
                    </span>
                  )}
                </button>
              </div>

              <div className="ml-auto flex flex-wrap items-center gap-4 text-sm text-zinc-400">
                <span><strong className="text-zinc-900 font-semibold">{publishedForms.length}</strong> publicados</span>
                <span><strong className="text-zinc-900 font-semibold">{formsInState.length}</strong> em {selectedStateId}</span>
                <span><strong className="text-zinc-900 font-semibold">{activeSectors.length}</strong> setores</span>
              </div>
            </div>

            {/* Tab: Layout */}
            {activeTab === 'layout' && (
              <div className="space-y-3">
                {inactiveFormsCount > 0 && (
                  <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-50/80 text-amber-800">
                    <EyeOff className="w-4 h-4 shrink-0 text-amber-500" />
                    <p className="text-sm font-medium flex-1">
                      <strong>{inactiveFormsCount}</strong> {inactiveFormsCount === 1 ? 'formulário inativo' : 'formulários inativos'} em {selectedStateId}
                    </p>
                    <button
                      onClick={handleActivateAllInState}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 transition-colors shadow-sm"
                    >
                      <Power className="w-3.5 h-3.5" />
                      Ativar {inactiveFormsCount === 1 ? '' : 'todos'}
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-zinc-900">
                    Layout de {selectedStateName} ({selectedStateId})
                  </h3>
                  <span className="text-sm font-medium text-zinc-400">
                    {formsInState.length} {formsInState.length === 1 ? 'formulário' : 'formulários'}
                  </span>
                </div>

                {sectorGroups.map((sector) => (
                  <SectorLayoutCard
                    key={sector.id}
                    sector={sector}
                    allSectors={activeSectors}
                    activeStates={activeStates}
                    selectedStateId={selectedStateId}
                    isExpanded={expandedSectors[sector.id] !== false}
                    onToggle={() => toggleSector(sector.id)}
                    onRemoveForm={handleRemoveFormFromState}
                    onChangeSector={handleChangeFormSector}
                    onToggleState={handleToggleFormState}
                    onToggleActive={handleToggleFormActive}
                    onAddForm={() => setAddFormToSectorId(sector.id)}
                    editingStatesFormId={editingStatesFormId}
                    onEditStates={setEditingStatesFormId}
                  />
                ))}

                {unassignedForms.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border-2 border-dashed border-zinc-200 overflow-hidden"
                  >
                    <div className="px-5 py-4 border-b border-zinc-100 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center">
                        <FileText className="w-5 h-5 text-zinc-400" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-zinc-900">Sem Setor</h3>
                        <p className="text-sm text-zinc-400">
                          {unassignedForms.length} formulários sem setor atribuído
                        </p>
                      </div>
                    </div>
                    <div className="divide-y divide-zinc-50">
                      {unassignedForms.map((form) => (
                        <FormLayoutItem
                          key={form.id}
                          form={form}
                          allSectors={activeSectors}
                          activeStates={activeStates}
                          selectedStateId={selectedStateId}
                          onRemove={() => handleRemoveFormFromState(form.id)}
                          onChangeSector={(sId) => handleChangeFormSector(form.id, sId)}
                          onToggleState={(stId) => handleToggleFormState(form.id, stId)}
                          onToggleActive={() => handleToggleFormActive(form.id)}
                          isEditingStates={editingStatesFormId === form.id}
                          onEditStates={() =>
                            setEditingStatesFormId(editingStatesFormId === form.id ? null : form.id)
                          }
                        />
                      ))}
                    </div>
                  </motion.div>
                )}

                {formsInState.length === 0 && (
                  <EmptyState
                    icon={FileText}
                    title={`Nenhum formulário em ${selectedStateName}`}
                    description="Vá na aba 'Disponíveis' para adicionar formulários a este estado"
                  />
                )}
              </div>
            )}

            {/* Tab: Disponíveis */}
            {activeTab === 'available' && (
              <div>
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar formulário disponível..."
                    className={clsx(DesignTokens.form.controlSm, '!pl-9 !pr-8')}
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-zinc-400 hover:text-zinc-900"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <p className="text-sm text-zinc-400 mb-3">
                  Formulários publicados que não estão em {selectedStateId}. Clique em <strong>+</strong> para adicionar.
                </p>

                {(() => {
                  const filteredAvailable = formsNotInState.filter(
                    (f) => !searchTerm || f.title.toLowerCase().includes(searchTerm.toLowerCase())
                  );

                  if (filteredAvailable.length === 0) {
                    return (
                      <div className="text-center py-12">
                        <Layers className="w-8 h-8 text-zinc-200 mx-auto mb-2" />
                        <p className="text-sm text-zinc-400">
                          {searchTerm ? 'Nenhum formulário encontrado' : 'Todos os formulários publicados já estão neste estado'}
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-1">
                      {filteredAvailable.map((form) => {
                        const currentSector = sectors.find((s) => s.id === form.sectorId);
                        const stateIds = getFormStateIds(form);
                        return (
                          <div
                            key={form.id}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-zinc-50 transition-colors group"
                          >
                            <FileText className="w-4 h-4 text-zinc-400 shrink-0" strokeWidth={2} />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-zinc-900 truncate">{form.title}</p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {currentSector && (
                                  <span
                                    className="inline-block w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: currentSector.color || '#ccc' }}
                                  />
                                )}
                                <span className="text-sm text-zinc-400 truncate">
                                  {currentSector?.name || 'Sem setor'}
                                  {stateIds.length > 0 && ` · ${stateIds.join(', ')}`}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => handleToggleFormState(form.id, selectedStateId)}
                              className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 transition-all shrink-0 shadow-sm"
                              title={`Adicionar a ${selectedStateId}`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        ) : (
          <div className={clsx(DesignTokens.projectTab.card, 'mt-4')}>
            <EmptyState
              icon={MapPin}
              title="Selecione um estado"
              description="Escolha um estado acima para configurar o layout de formulários"
            />
          </div>
        )}

        {addFormToSectorId && selectedStateId && (
          <AddFormModal
            sectorId={addFormToSectorId}
            sectorName={
              sectors.find((s) => s.id === addFormToSectorId)?.name || ''
            }
            availableForms={getAvailableFormsForSector(addFormToSectorId)}
            sectors={sectors}
            selectedStateId={selectedStateId}
            onAdd={(formId) =>
              handleAddFormToState(formId, addFormToSectorId)
            }
            onClose={() => setAddFormToSectorId(null)}
          />
        )}
      </DashboardLayout>
    </PageTransition>
  );
};
