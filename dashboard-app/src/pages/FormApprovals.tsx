/**
 * Página para gerenciar configurações de aprovação dos formulários
 * Permite administradores configurarem quais formulários precisam de aprovação
 * e quais usuários podem aprovar
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { usePermissions } from '../contexts/PermissionContext';
import { ErrorToast, useErrorToast } from '@japhub/shared';
import {
  PageTransition,
  StatsCardSkeletonGrid,
  ListSkeleton,
  StatsCard,
  FilterTabs,
  EmptyState,
  Button,
  Badge,
} from '../components/ui';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { DashboardPageHeader } from '../components/layout/DashboardPageHeader';
import { SearchBar } from '../components/ui/SearchBar';
import ApprovalConfigModal from '../components/ApprovalConfigModal';
import { requiresApproval } from '../utils/approvalHelpers';
import { CheckCircle, FileText, AlertCircle, Settings, Users } from 'lucide-react';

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

// Função auxiliar para garantir que o baseURL sempre termine com /api
const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  
  if (envURL) {
    // Se a variável de ambiente existe, garantir que termine com /api
    return envURL.endsWith('/api') 
      ? envURL 
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  
  // Fallback padrão com /api
  return 'http://localhost:3001/api';
};

const API_BASE_URL = getApiBaseURL();

export const FormApprovals: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { hasPermission } = usePermissions();
  const { error: errorToast, showError, dismissError } = useErrorToast();
  
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedForm, setSelectedForm] = useState<{ id: string; title: string } | null>(null);
  const [showModal, setShowModal] = useState(false);
  
  // Estados para filtros e busca
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'with' | 'without'>('all');

  // Verificar permissões
  useEffect(() => {
    if (isAuthenticated && !hasPermission('manage_approvals')) {
      window.location.href = '/';
    } else if (!isAuthenticated) {
      window.location.href = '/login';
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
      console.log('🔄 Carregando formulários de:', `${API_BASE_URL}/forms`);
      const response = await fetch(`${API_BASE_URL}/forms`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('✅ Formulários carregados:', data);
      
      if (data.success) {
        setForms(data.data || []);
      } else {
        throw new Error(data.message || 'Erro ao carregar formulários');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      console.error('❌ Erro ao carregar formulários:', err);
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
    loadForms(); // Recarregar lista após salvar
  };

  // Filtrar e buscar formulários
  const filteredForms = forms.filter((form) => {
    const search = searchTerm.toLowerCase();
    const matchesSearch =
      form.title.toLowerCase().includes(search) ||
      (form.description || '').toLowerCase().includes(search);
    
    if (!matchesSearch) return false;

    // Filtro de status
    if (filterStatus === 'with') {
      return requiresApproval(form);
    }
    if (filterStatus === 'without') {
      return !requiresApproval(form);
    }
    
    return true; // 'all'
  });

  return (
    <PageTransition>
      <DashboardLayout user={user}>
        <DashboardPageHeader
          title="Sistemas de Aprovação"
          description="Configure quais formulários precisam de aprovação e defina os aprovadores"
        />

          {/* Content */}
          <div className="space-y-6">
            {loading ? (
              <>
                {/* Search and Filters Skeleton */}
                <div className="mb-6 space-y-4">
                  <div className="h-12 bg-gray-200 rounded-lg animate-pulse" />
                  <div className="h-12 bg-gray-200 rounded-lg animate-pulse" />
                </div>

                {/* Stats Skeleton */}
                <StatsCardSkeletonGrid count={3} />

                {/* List Skeleton */}
                <div className="mt-8">
                  <ListSkeleton items={5} />
                </div>
              </>
            ) : error ? (
              <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-center max-w-md">
                  <div className="bg-red-50 border border-red-200 text-red-800 px-5 py-4 rounded-xl mb-5 shadow-sm">
                    <p className="font-bold">Erro ao carregar página</p>
                    <p className="text-sm mt-2">{error}</p>
                  </div>
                  <Button variant="primary" onClick={loadForms}>
                    Tentar Novamente
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-6 space-y-4">
                  <SearchBar
                    value={searchTerm}
                    onChange={setSearchTerm}
                    placeholder="Buscar formulários por título ou descrição..."
                  />

                  <FilterTabs
                    tabs={[
                      { id: 'all', label: 'Todos', count: forms.length },
                      {
                        id: 'with',
                        label: 'Com Aprovação',
                        count: forms.filter((f) => requiresApproval(f)).length,
                        variant: 'success',
                      },
                      {
                        id: 'without',
                        label: 'Sem Aprovação',
                        count: forms.filter((f) => !requiresApproval(f)).length,
                        variant: 'warning',
                      },
                    ]}
                    activeTab={filterStatus}
                    onChange={(tabId) => setFilterStatus(tabId as 'all' | 'with' | 'without')}
                  />
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <StatsCard
                    icon={FileText}
                    label="Total de Formulários"
                    value={forms.length}
                    variant="neutral"
                    index={0}
                  />
                  <StatsCard
                    icon={CheckCircle}
                    label="Com Aprovação"
                    value={forms.filter((f) => requiresApproval(f)).length}
                    variant="success"
                    index={1}
                  />
                  <StatsCard
                    icon={AlertCircle}
                    label="Sem Aprovação"
                    value={forms.filter((f) => !requiresApproval(f)).length}
                    variant="error"
                    index={2}
                  />
                </div>

                {/* Results Count */}
                {searchTerm && (
                  <div className="mb-4 text-sm text-japhub-gray-medium">
                    {filteredForms.length === 0 ? (
                      <span className="text-red-600">Nenhum resultado encontrado para "{searchTerm}"</span>
                    ) : (
                      <span>
                        Mostrando <strong>{filteredForms.length}</strong> de <strong>{forms.length}</strong> formulários
                      </span>
                    )}
                  </div>
                )}

                {/* Lista de Formulários */}
                {filteredForms.length === 0 ? (
                  <EmptyState
                    icon={FileText}
                    title="Nenhum formulário encontrado"
                    description={
                      searchTerm
                        ? 'Tente outro termo de busca'
                        : 'Não há formulários nesta categoria'
                    }
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {filteredForms.map((form) => (
                      <div
                        key={form.id}
                        className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 transition-shadow duration-200 hover:shadow-md"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-3">
                              <div className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center bg-japhub-gray-dark text-white">
                                <FileText className="w-6 h-6" strokeWidth={2} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <h3 className="text-base font-bold truncate text-japhub-black">
                                  {form.title}
                                </h3>
                                <div className="mt-1.5">
                                  <Badge
                                    variant={requiresApproval(form) ? 'success' : 'neutral'}
                                    size="sm"
                                    icon={requiresApproval(form) ? CheckCircle : undefined}
                                  >
                                    {requiresApproval(form) ? 'Requer Aprovação' : 'Sem Aprovação'}
                                  </Badge>
                                </div>
                              </div>
                            </div>

                            <p className="text-sm mb-3 line-clamp-2 text-japhub-gray-medium">
                              {form.description || 'Sem descrição'}
                            </p>

                            {requiresApproval(form) ? (
                              <div className="flex flex-wrap items-center gap-2 text-sm">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-japhub-gray-light border border-gray-200 text-japhub-gray-medium font-medium">
                                  {form.approvalWorkflow?.approvalType === 'single' && 'Simples'}
                                  {form.approvalWorkflow?.approvalType === 'multiple' && 'Múltipla'}
                                  {form.approvalWorkflow?.approvalType === 'sequential' && 'Sequencial'}
                                </span>
                                <span className="inline-flex items-center gap-1.5 text-japhub-gray-medium">
                                  <Users className="w-4 h-4" />
                                  {form.approvalWorkflow?.approvers?.length ?? 0} aprovador(es)
                                </span>
                              </div>
                            ) : (
                              <p className="text-sm italic text-japhub-gray-medium">
                                Aprovação não configurada
                              </p>
                            )}
                          </div>

                          <div className="flex-shrink-0">
                            <Button
                              variant="outline"
                              size="md"
                              icon={Settings}
                              onClick={() => handleConfigureApproval(form)}
                            >
                              Configurar
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
            )}
              </>
            )}
          </div>
      </DashboardLayout>

      {/* Modal de Configuração */}
      {selectedForm && (
        <ApprovalConfigModal
          formId={selectedForm.id}
          formTitle={selectedForm.title}
          isOpen={showModal}
          onClose={handleCloseModal}
          onSave={handleSaveApproval}
        />
      )}

      {/* Error Toast */}
      <ErrorToast error={errorToast} onDismiss={dismissError} />
    </PageTransition>
  );
};

export default FormApprovals;
