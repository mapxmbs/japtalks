import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { usePermissions } from '../contexts/PermissionContext';
import { ErrorToast, useErrorToast, redirectTo, DesignTokens, PageToolbar, type PageToolbarFilterOption } from '@japhub/shared';
import {
  PageTransition,
  Button,
  Badge,
} from '../components/ui';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { PageHeader } from '../components/layout/PageHeader';
import ApprovalConfigModal from '../components/ApprovalConfigModal';
import { requiresApproval, getApprovalWorkflow } from '../utils/approvalHelpers';
import {
  CheckCircle,
  FileText,
  Settings,
  Layers,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import clsx from 'clsx';

interface Form {
  id: string;
  title: string;
  description?: string;
  status: string;
  approvalWorkflow?: {
    requiresApproval: boolean;
    approvers: string[];
    approvalType: string;
  };
}

const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  if (envURL) {
    return envURL.endsWith('/api')
      ? envURL
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  return 'http://localhost:3001/api';
};

const API_BASE_URL = getApiBaseURL();

type FilterId = 'all' | 'with' | 'without';

export const FormApprovals: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { hasPermission } = usePermissions();
  const { error: errorToast, showError, dismissError } = useErrorToast();

  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedForm, setSelectedForm] = useState<{ id: string; title: string } | null>(null);
  const [showModal, setShowModal] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterId>('all');

  useEffect(() => {
    if (isAuthenticated && !hasPermission('manage_approvals')) {
      window.location.href = '/';
    } else if (!isAuthenticated) {
      redirectTo.login();
    }
  }, [isAuthenticated, hasPermission]);

  useEffect(() => {
    if (isAuthenticated && hasPermission('manage_approvals')) {
      loadForms();
    }
  }, [isAuthenticated, hasPermission]);

  const loadForms = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('japhub_token');
      const response = await fetch(`${API_BASE_URL}/forms`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        setForms(data.data || []);
      } else {
        throw new Error(data.message || 'Erro ao carregar formulários');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      setError(errorMessage);
      setForms([]);
      showError(err as any);
    } finally {
      setLoading(false);
    }
  };

  const handleConfigureApproval = (form: Form) => {
    setSelectedForm({ id: form.id, title: form.title });
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedForm(null);
  };

  const handleSaveApproval = () => {
    loadForms();
  };

  const { filteredForms, withCount, withoutCount } = useMemo(() => {
    const wc = forms.filter((f) => requiresApproval(f)).length;
    const woc = forms.filter((f) => !requiresApproval(f)).length;

    const search = searchTerm.toLowerCase();
    const filtered = forms.filter((form) => {
      const matchesSearch =
        form.title.toLowerCase().includes(search) ||
        (form.description || '').toLowerCase().includes(search);
      if (!matchesSearch) return false;
      if (filterStatus === 'with') return requiresApproval(form);
      if (filterStatus === 'without') return !requiresApproval(form);
      return true;
    });

    return { filteredForms: filtered, withCount: wc, withoutCount: woc };
  }, [forms, searchTerm, filterStatus]);

  const toolbarFilters = useMemo<PageToolbarFilterOption[]>(() => [
    { id: 'all', label: `Todos (${forms.length})`, icon: Layers as PageToolbarFilterOption['icon'] },
    { id: 'with', label: `Com Aprovação (${withCount})`, icon: ShieldCheck as PageToolbarFilterOption['icon'] },
    { id: 'without', label: `Sem Aprovação (${withoutCount})`, icon: ShieldOff as PageToolbarFilterOption['icon'] },
  ], [forms.length, withCount, withoutCount]);

  const pt = DesignTokens.projectTab;

  return (
    <PageTransition>
      <DashboardLayout
        user={user}
        header={
          <PageHeader
            variant="screen"
            title="Sistemas de Aprovação"
            description="Configure quais formulários precisam de aprovação e defina os aprovadores"
          />
        }
      >
        {/* Barrinha — PageToolbar com pills + lupinha */}
        <PageToolbar
          filters={toolbarFilters}
          activeFilter={filterStatus}
          onFilterChange={(id) => setFilterStatus(id as FilterId)}
          searchPlaceholder="Buscar formulários..."
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
        />

        {/* ProjectTabCard — container da lista */}
        <div className={clsx(pt.card, 'mt-3')}>
          {/* Resultado da busca */}
          {searchTerm && (
            <p className={clsx(DesignTokens.typography.bodySmall, 'pb-4')}>
              {filteredForms.length === 0 ? (
                <span className={DesignTokens.text.error}>
                  Nenhum resultado para "{searchTerm}"
                </span>
              ) : (
                <span>
                  Mostrando <strong>{filteredForms.length}</strong> de{' '}
                  <strong>{forms.length}</strong> formulários
                </span>
              )}
            </p>
          )}

          {/* Loading skeleton */}
          {loading && (
            <div className="space-y-2 py-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 py-3 animate-pulse">
                  <div className="w-10 h-10 rounded-xl bg-zinc-200 flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-zinc-200 rounded w-1/3" />
                    <div className="h-3 bg-zinc-200 rounded w-2/3" />
                  </div>
                  <div className="w-24 h-8 bg-zinc-200 rounded-xl flex-shrink-0" />
                </div>
              ))}
            </div>
          )}

          {/* Erro */}
          {!loading && error && (
            <div className="flex items-center justify-center py-16">
              <div className="text-center max-w-md">
                <div className="bg-red-50 border border-red-200 text-red-800 px-5 py-4 rounded-xl mb-5 shadow-sm">
                  <p className="font-semibold">Erro ao carregar</p>
                  <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2')}>
                    {error}
                  </p>
                </div>
                <Button variant="primary" onClick={loadForms}>
                  Tentar Novamente
                </Button>
              </div>
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && filteredForms.length === 0 && (
            <div className="py-12 text-center">
              <FileText className="h-12 w-12 mx-auto mb-3 text-zinc-300" />
              <h3 className="text-sm font-medium text-zinc-900">
                Nenhum formulário encontrado
              </h3>
              <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>
                {searchTerm
                  ? 'Tente outro termo de busca'
                  : 'Não há formulários nesta categoria'}
              </p>
            </div>
          )}

          {/* Lista de formulários */}
          {!loading && !error && filteredForms.length > 0 && (
            <div className="divide-y divide-zinc-100">
              {filteredForms.map((form) => {
                const hasApproval = requiresApproval(form);
                const wf = getApprovalWorkflow(form);
                const approvalInfo =
                  hasApproval && wf
                    ? ` · ${wf.approvalType === 'single' ? 'Simples' : wf.approvalType === 'multiple' ? 'Múltipla' : 'Sequencial'} · ${wf.approvers?.length ?? 0} aprov.`
                    : ' · Aprovação não configurada';

                return (
                  <div
                    key={form.id}
                    className={clsx(
                      'flex items-center justify-between gap-3 px-2 py-3 -mx-2 rounded-xl',
                      'hover:bg-zinc-50',
                      DesignTokens.animation.transition,
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center bg-japhub-gray-dark text-white">
                        <FileText className="w-5 h-5" strokeWidth={2} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-semibold truncate text-zinc-900">
                            {form.title}
                          </h3>
                          <Badge
                            variant={hasApproval ? 'success' : 'neutral'}
                            size="sm"
                            icon={hasApproval ? CheckCircle : undefined}
                          >
                            {hasApproval ? 'Requer Aprovação' : 'Sem Aprovação'}
                          </Badge>
                        </div>
                        <p className="text-sm text-japhub-gray-medium mt-0.5 line-clamp-1">
                          {form.description || 'Sem descrição'}
                          {approvalInfo}
                        </p>
                      </div>
                    </div>

                    <div className="flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        icon={Settings}
                        onClick={() => handleConfigureApproval(form)}
                      >
                        <span className="hidden sm:inline">Configurar</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DashboardLayout>

      {selectedForm && (
        <ApprovalConfigModal
          formId={selectedForm.id}
          formTitle={selectedForm.title}
          isOpen={showModal}
          onClose={handleCloseModal}
          onSave={handleSaveApproval}
        />
      )}

      <ErrorToast error={errorToast} onDismiss={dismissError} />
    </PageTransition>
  );
};

export default FormApprovals;
