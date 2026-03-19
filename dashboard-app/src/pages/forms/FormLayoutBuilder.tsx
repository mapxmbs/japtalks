import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  FileText,
  Search,
  Plus,
  X,
  ChevronDown,
  ChevronUp,
  MapPin,
  RefreshCw,
  Layers,
  Eye,
  ArrowRightLeft,
  EyeOff,
  Power,
} from 'lucide-react';
import {
  PageTransition,
  Button,
  StatsCard,
  EmptyState,
  FormCardSkeletonGrid,
} from '../../components/ui';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { useAuth } from '../../contexts/AuthContext';
import {
  Sector,
  sectorService,
  CreateSectorData,
} from '../../services/sectorService';
import { formService } from '../../services/formService';
import { Form } from '../../types/form';
import { icons } from '../../config/icons';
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
      <div className={`flex items-center gap-3 px-5 py-3 hover:bg-japhub-gray-light/50 transition-colors ${isInactive ? 'opacity-60' : ''}`}>
        <FileText className={`w-4 h-4 shrink-0 ${isInactive ? 'text-amber-500' : 'text-japhub-gray-medium'}`} strokeWidth={2} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-japhub-black truncate">{form.title}</p>
            {isInactive ? (
              <button
                onClick={(e) => { e.stopPropagation(); onToggleActive(); }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-700 shrink-0 hover:bg-amber-100 hover:border-amber-300 transition-colors cursor-pointer"
                title="Clique para ativar este formulário"
              >
                <EyeOff className="w-3 h-3" />
                Inativo
              </button>
            ) : (
              <button
                onClick={(e) => { e.stopPropagation(); onToggleActive(); }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700 shrink-0 hover:bg-emerald-100 hover:border-emerald-300 transition-colors cursor-pointer opacity-0 group-hover:opacity-100"
                title="Clique para desativar este formulário"
              >
                <Eye className="w-3 h-3" />
                Ativo
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-1">
            {stateIds.map((sid) => (
              <span
                key={sid}
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                  sid === selectedStateId
                    ? 'bg-japhub-gray-dark text-white'
                    : 'bg-gray-100 text-japhub-gray-medium'
                }`}
              >
                {sid}
              </span>
            ))}
            <button
              onClick={onEditStates}
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-transparent text-japhub-gray-medium hover:bg-gray-100 transition-colors"
              title="Editar estados"
            >
              <MapPin className="w-3 h-3" />
              <span>±</span>
            </button>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <select
            value={form.sectorId || ''}
            onChange={(e) => onChangeSector(e.target.value || null)}
            className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white text-japhub-gray-dark focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/20 max-w-[120px] cursor-pointer"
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
            className="p-1.5 rounded-lg text-japhub-gray-medium hover:bg-danger-50 hover:text-accent-error transition-colors"
            title={`Remover de ${selectedStateId}`}
          >
            <X className="w-3.5 h-3.5" strokeWidth={2.5} />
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
            <div className="px-5 pb-3 pt-1">
              <p className="text-xs font-semibold text-japhub-gray-dark mb-2">
                Selecione os estados em que este formulário aparece:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeStates.map((state) => {
                  const isActive = stateIds.includes(state.id);
                  return (
                    <button
                      key={state.id}
                      onClick={() => onToggleState(state.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 border ${
                        isActive
                          ? 'bg-japhub-gray-dark text-white border-japhub-gray-dark'
                          : 'bg-white text-japhub-gray-medium border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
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
      className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-gray-50/80 transition-colors focus:outline-none"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: sector.color || '#3B82F6' }}
          >
            {sector.icon ? (
              <span className="text-xl leading-none">{sector.icon}</span>
            ) : (
              <Building2 className="w-5 h-5 text-white" strokeWidth={2} />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-japhub-black truncate">
              {sector.name}
            </h3>
            {sector.description && (
              <p className="text-xs text-japhub-gray-medium truncate">
                {sector.description}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs font-semibold text-japhub-gray-medium bg-white border border-gray-200 px-3 py-1.5 rounded-lg">
            {sector.forms.length}{' '}
            {sector.forms.length === 1 ? 'formulário' : 'formulários'}
          </span>
          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-japhub-gray-dark" />
          ) : (
            <ChevronDown className="w-5 h-5 text-japhub-gray-dark" />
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
            <div className="border-t border-gray-100">
              {sector.forms.length === 0 ? (
                <div className="px-5 py-6 text-center">
                  <p className="text-sm text-japhub-gray-medium">
                    Nenhum formulário neste setor para o estado selecionado
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-50">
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
              <div className="px-5 py-3 border-t border-gray-100">
                <button
                  onClick={onAddForm}
                  className="flex items-center gap-2 text-sm font-semibold text-japhub-gray-dark hover:text-japhub-black transition-colors"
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
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-[1000] animate-fade-in">
      <motion.div
        className="relative overflow-hidden bg-white rounded-2xl border border-gray-200 shadow-lg max-w-lg w-full max-h-[80vh] flex flex-col"
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage: `url(${icons.repeticaoLogoLateral})`,
            backgroundRepeat: 'repeat',
            backgroundSize: '72px',
          }}
        />
        <div className="relative z-10 flex flex-col h-full">
          <div className="p-5 border-b border-gray-200 shrink-0">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-japhub-gray-dark flex items-center justify-center shrink-0">
                  <Plus className="w-5 h-5 text-white" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-japhub-black truncate">
                    Adicionar a {sectorName}
                  </h2>
                  <p className="text-xs text-japhub-gray-medium">
                    Estado: {selectedStateId}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-japhub-gray-medium hover:bg-japhub-gray-light transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-japhub-gray-medium" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar formulário..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20"
                autoFocus
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <div className="text-center py-10">
                <FileText className="w-10 h-10 text-japhub-gray-light mx-auto mb-3" />
                <p className="text-sm text-japhub-gray-medium">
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
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-japhub-gray-light transition-colors text-left"
                  >
                    <div className="w-9 h-9 rounded-lg bg-japhub-gray-light flex items-center justify-center shrink-0 border border-gray-200">
                      <FileText className="w-4 h-4 text-japhub-gray-dark" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-japhub-black truncate">
                        {form.title}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {currentSector && (
                          <span className="text-[10px] font-semibold text-japhub-gray-medium">
                            {currentSector.name}
                          </span>
                        )}
                        {formStates.length > 0 && (
                          <span className="text-[10px] text-japhub-gray-medium">
                            {formStates.join(', ')}
                          </span>
                        )}
                      </div>
                    </div>
                    <Plus className="w-4 h-4 text-japhub-gray-medium shrink-0" />
                  </button>
                );
              })
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

interface CreateSectorModalProps {
  onClose: () => void;
  onSave: (data: CreateSectorData) => void;
}

const CreateSectorModal: React.FC<CreateSectorModalProps> = ({
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#3B82F6',
    icon: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Nome do setor é obrigatório');
      return;
    }
    onSave(formData);
  };

  const predefinedColors = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
    '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6B7280',
  ];

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-[1000] animate-fade-in">
      <motion.div
        className="relative overflow-hidden bg-white rounded-2xl border border-gray-200 shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto"
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage: `url(${icons.repeticaoLogoLateral})`,
            backgroundRepeat: 'repeat',
            backgroundSize: '72px',
          }}
        />
        <div className="relative z-10 p-6">
          <div className="flex items-center justify-between gap-4 mb-6 pb-5 border-b border-gray-200">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-japhub-gray-dark flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6 text-white" strokeWidth={2} />
              </div>
              <h2 className="text-xl font-bold text-japhub-black tracking-tight truncate">
                Criar Novo Setor
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 rounded-xl text-japhub-gray-medium hover:bg-japhub-gray-light transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="form-field">
              <label className="form-label">
                Nome do Setor <span className="form-required">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="input rounded-xl"
                placeholder="Ex: Logística, Financeiro, Comercial"
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Descrição</label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="input min-h-[88px] resize-y rounded-xl"
                placeholder="Descrição opcional do setor"
                rows={3}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Cor de Identificação</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={formData.color}
                  onChange={(e) =>
                    setFormData({ ...formData, color: e.target.value })
                  }
                  className="h-11 w-14 rounded-xl border-2 border-gray-200 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={formData.color}
                  onChange={(e) =>
                    setFormData({ ...formData, color: e.target.value })
                  }
                  className="input flex-1 font-mono text-sm rounded-xl"
                  placeholder="#3B82F6"
                />
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {predefinedColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormData({ ...formData, color })}
                    className={`w-8 h-8 rounded-full border-2 transition-all duration-200 ${
                      formData.color === color
                        ? 'border-japhub-gray-dark ring-2 ring-japhub-gray-dark/30 ring-offset-2'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
            <div className="form-field">
              <label className="form-label">Ícone (opcional)</label>
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl flex items-center justify-center bg-japhub-gray-light border-2 border-gray-200 shrink-0">
                  {formData.icon ? (
                    <span className="text-2xl leading-none">
                      {formData.icon}
                    </span>
                  ) : (
                    <span className="font-semibold text-lg text-japhub-gray-medium">
                      {formData.name.charAt(0).toUpperCase() || '?'}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={formData.icon}
                  onChange={(e) =>
                    setFormData({ ...formData, icon: e.target.value })
                  }
                  className="input flex-1 rounded-xl"
                  placeholder="Ex: emoji ou sigla"
                  maxLength={2}
                />
              </div>
              <p className="form-help mt-1">
                Use um emoji para identificar o setor. Windows + . abre o
                seletor de emojis.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary">
                Criar Setor
              </Button>
            </div>
          </form>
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
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showCreateSector, setShowCreateSector] = useState(false);
  const [addFormToSectorId, setAddFormToSectorId] = useState<string | null>(
    null
  );
  const [expandedSectors, setExpandedSectors] = useState<
    Record<string, boolean>
  >({});
  const [editingStatesFormId, setEditingStatesFormId] = useState<string | null>(
    null
  );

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
    (
      formId: string,
      updater: (form: Form) => Form
    ) => {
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

  const handleCreateSector = async (data: CreateSectorData) => {
    try {
      const newSector = await sectorService.createSector(data);
      setSectors((prev) => [...prev, newSector]);
      setShowCreateSector(false);
      toast.success('Setor criado com sucesso!');
    } catch (error: any) {
      toast.error(error.message || 'Erro ao criar setor');
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
    toast.success('Dados atualizados');
  };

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
            action={
              <div className="flex items-center gap-3">
                <Button
                  onClick={handleRefresh}
                  variant="outline"
                  icon={RefreshCw}
                  loading={isRefreshing}
                  disabled={isRefreshing}
                >
                  Atualizar
                </Button>
                <Button
                  variant="primary"
                  icon={Plus}
                  onClick={() => setShowCreateSector(true)}
                >
                  Novo Setor
                </Button>
              </div>
            }
          />
        }
      >
        {/* State Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 mb-6"
        >
          <p className="text-sm font-semibold text-japhub-gray-dark mb-3">
            Selecione o estado para configurar o layout:
          </p>
          <div className="flex flex-wrap gap-2">
            {activeStates.map((state) => (
              <button
                key={state.id}
                onClick={() => setSelectedStateId(state.id)}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
                  selectedStateId === state.id
                    ? 'bg-japhub-gray-dark text-white shadow-sm'
                    : 'bg-japhub-gray-light text-japhub-gray-dark hover:bg-gray-200 border border-gray-200'
                }`}
              >
                {state.id}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatsCard
            icon={FileText}
            label="Formulários Publicados"
            value={publishedForms.length}
            variant="neutral"
            index={0}
          />
          <StatsCard
            icon={Eye}
            label={`Visíveis em ${selectedStateId || '...'}`}
            value={formsInState.length}
            variant="neutral"
            index={1}
          />
          <StatsCard
            icon={Building2}
            label="Setores Ativos"
            value={activeSectors.length}
            variant="neutral"
            index={2}
          />
          <StatsCard
            icon={ArrowRightLeft}
            label="Sem Setor"
            value={unassignedForms.length}
            variant="neutral"
            index={3}
          />
        </div>

        {inactiveFormsCount > 0 && selectedStateId && (
          <div className="flex items-center gap-3 p-3 mb-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
            <EyeOff className="w-5 h-5 shrink-0 text-amber-500" />
            <p className="text-sm flex-1">
              <strong>{inactiveFormsCount}</strong> {inactiveFormsCount === 1 ? 'formulário está' : 'formulários estão'} <strong>inativo{inactiveFormsCount > 1 ? 's' : ''}</strong> em {selectedStateId}. Formulários inativos não aparecem no app de preenchimento.
            </p>
            <button
              onClick={handleActivateAllInState}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 transition-colors shrink-0"
            >
              <Power className="w-3.5 h-3.5" />
              Ativar {inactiveFormsCount === 1 ? '' : 'todos'}
            </button>
          </div>
        )}

        {selectedStateId ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Panel: Available forms */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm lg:sticky lg:top-4">
                <div className="p-4 border-b border-gray-100">
                  <h3 className="text-sm font-bold text-japhub-black mb-1">
                    Formulários fora de {selectedStateId}
                  </h3>
                  <p className="text-xs text-japhub-gray-medium mb-3">
                    Clique em + para adicionar ao estado
                  </p>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-japhub-gray-medium" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Buscar..."
                      className="w-full pl-9 pr-8 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20"
                    />
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-japhub-gray-medium hover:text-japhub-black"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="max-h-[60vh] overflow-y-auto p-2">
                  {formsNotInState.filter(
                    (f) =>
                      !searchTerm ||
                      f.title
                        .toLowerCase()
                        .includes(searchTerm.toLowerCase())
                  ).length === 0 ? (
                    <div className="text-center py-8 px-4">
                      <Layers className="w-8 h-8 text-japhub-gray-light mx-auto mb-2" />
                      <p className="text-sm text-japhub-gray-medium">
                        {searchTerm
                          ? 'Nenhum formulário encontrado'
                          : 'Todos os formulários publicados já estão neste estado'}
                      </p>
                    </div>
                  ) : (
                    formsNotInState
                      .filter(
                        (f) =>
                          !searchTerm ||
                          f.title
                            .toLowerCase()
                            .includes(searchTerm.toLowerCase())
                      )
                      .map((form) => {
                        const currentSector = sectors.find(
                          (s) => s.id === form.sectorId
                        );
                        const stateIds = getFormStateIds(form);
                        return (
                          <div
                            key={form.id}
                            className="flex items-center gap-2 p-2.5 rounded-lg hover:bg-japhub-gray-light transition-colors group"
                          >
                            <FileText className="w-4 h-4 text-japhub-gray-medium shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-japhub-black truncate">
                                {form.title}
                              </p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {currentSector && (
                                  <span
                                    className="inline-block w-2 h-2 rounded-full shrink-0"
                                    style={{
                                      backgroundColor:
                                        currentSector.color || '#ccc',
                                    }}
                                  />
                                )}
                                <span className="text-[10px] text-japhub-gray-medium truncate">
                                  {currentSector?.name || 'Sem setor'}
                                  {stateIds.length > 0 &&
                                    ` · ${stateIds.join(', ')}`}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                handleToggleFormState(
                                  form.id,
                                  selectedStateId
                                );
                              }}
                              className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg bg-japhub-gray-dark text-white hover:bg-japhub-black transition-all shrink-0"
                              title={`Adicionar a ${selectedStateId}`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })
                  )}
                </div>
              </div>
            </div>

            {/* Right Panel: Layout Preview */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold text-japhub-black">
                  Layout de {selectedStateName} ({selectedStateId})
                </h3>
                <span className="text-sm text-japhub-gray-medium">
                  {formsInState.length}{' '}
                  {formsInState.length === 1
                    ? 'formulário'
                    : 'formulários'}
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
                  className="bg-white rounded-xl border-2 border-dashed border-gray-300 shadow-sm overflow-hidden"
                >
                  <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-japhub-gray-light flex items-center justify-center">
                      <FileText className="w-5 h-5 text-japhub-gray-medium" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-japhub-gray-dark">
                        Sem Setor
                      </h3>
                      <p className="text-xs text-japhub-gray-medium">
                        {unassignedForms.length} formulários sem setor
                        atribuído — atribua usando o seletor
                      </p>
                    </div>
                  </div>
                  <div className="divide-y divide-gray-50">
                    {unassignedForms.map((form) => (
                      <FormLayoutItem
                        key={form.id}
                        form={form}
                        allSectors={activeSectors}
                        activeStates={activeStates}
                        selectedStateId={selectedStateId}
                        onRemove={() =>
                          handleRemoveFormFromState(form.id)
                        }
                        onChangeSector={(sId) =>
                          handleChangeFormSector(form.id, sId)
                        }
                        onToggleState={(stId) =>
                          handleToggleFormState(form.id, stId)
                        }
                        onToggleActive={() =>
                          handleToggleFormActive(form.id)
                        }
                        isEditingStates={
                          editingStatesFormId === form.id
                        }
                        onEditStates={() =>
                          setEditingStatesFormId(
                            editingStatesFormId === form.id
                              ? null
                              : form.id
                          )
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
                  description="Use o painel lateral para adicionar formulários a este estado, ou clique em 'Adicionar formulário' em um setor"
                />
              )}
            </div>
          </div>
        ) : (
          <EmptyState
            icon={MapPin}
            title="Selecione um estado"
            description="Escolha um estado acima para configurar o layout de formulários"
          />
        )}

        {/* Add Form Modal */}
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

        {/* Create Sector Modal */}
        {showCreateSector && (
          <CreateSectorModal
            onClose={() => setShowCreateSector(false)}
            onSave={handleCreateSector}
          />
        )}
      </DashboardLayout>
    </PageTransition>
  );
};
