/**
 * Página para gerenciar configurações de aprovação dos formulários
 * Permite administradores configurarem quais formulários precisam de aprovação
 * e quais usuários podem aprovar
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { usePermissions } from '../contexts/PermissionContext';
import { Sidebar } from '../components/dashboard/Sidebar';
import { LoadingSpinner, ErrorToast, useErrorToast } from '@japhub/shared';
import ApprovalConfigModal from '../components/ApprovalConfigModal';

interface Form {
  id: string;
  title: string;
  description: string;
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
  const filteredForms = forms.filter(form => {
    // Filtro de busca
    const matchesSearch = 
      form.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      form.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (!matchesSearch) return false;

    // Filtro de status
    if (filterStatus === 'with') {
      return form.approvalWorkflow?.requiresApproval === true;
    }
    if (filterStatus === 'without') {
      return !form.approvalWorkflow?.requiresApproval;
    }
    
    return true; // 'all'
  });

  if (loading) {
    return <LoadingSpinner />
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="flex">
          <Sidebar user={user} />
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center max-w-md">
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                <p className="font-bold">Erro ao carregar página</p>
                <p className="text-sm mt-2">{error}</p>
              </div>
              <button
                onClick={loadForms}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Tentar Novamente
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        <Sidebar user={user} />
        
        <div className="flex-1">
          {/* Header */}
          <div className="border-b bg-white border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-2xl flex items-center justify-center shadow-lg bg-gray-800">
                  <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">
                    Workflows de Formulários
                  </h1>
                  <p className="text-sm mt-1 text-gray-600">
                    Configure quais formulários precisam de aprovação e defina os aprovadores
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Search and Filters */}
            <div className="mb-6 space-y-4">
              {/* Search Bar */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Buscar formulários por título ou descrição..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg text-sm transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center transition-colors hover:opacity-70 text-gray-400"
                  >
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              {/* Filter Tabs */}
              <div className="flex space-x-1 p-1 rounded-xl border bg-white border-gray-200">
                <button
                  onClick={() => setFilterStatus('all')}
                  className={`flex-1 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                    filterStatus === 'all' ? 'shadow-sm bg-gray-800 text-white' : 'hover:bg-gray-50 text-gray-600'
                  }`}
                >
                  Todos ({forms.length})
                </button>
                <button
                  onClick={() => setFilterStatus('with')}
                  className={`flex-1 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                    filterStatus === 'with' ? 'shadow-sm bg-green-600 text-white' : 'hover:bg-gray-50 text-gray-600'
                  }`}
                >
                  Com Aprovação ({forms.filter(f => f.approvalWorkflow?.requiresApproval).length})
                </button>
                <button
                  onClick={() => setFilterStatus('without')}
                  className={`flex-1 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                    filterStatus === 'without' ? 'shadow-sm bg-gray-800 text-white' : 'hover:bg-gray-50 text-gray-600'
                  }`}
                >
                  Sem Aprovação ({forms.filter(f => !f.approvalWorkflow?.requiresApproval).length})
                </button>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="rounded-lg shadow-md p-6 border bg-white border-gray-200">
                <div className="flex items-center">
                  <div className="flex-shrink-0 rounded-lg p-3 shadow-md bg-gray-800">
                    <svg className="h-7 w-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total de Formulários</p>
                    <p className="text-3xl font-bold text-gray-900">{forms.length}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg shadow-md p-6 border bg-white border-gray-200">
                <div className="flex items-center">
                  <div className="flex-shrink-0 rounded-lg p-3 shadow-md bg-green-600">
                    <svg className="h-7 w-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Com Aprovação</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {forms.filter(f => f.approvalWorkflow?.requiresApproval).length}
                    </p>
                    <div className="mt-1 w-24 rounded-full h-1.5 bg-gray-200">
                      <div 
                        className="h-1.5 rounded-full transition-all bg-green-600" 
                        style={{ 
                          width: `${(forms.filter(f => f.approvalWorkflow?.requiresApproval).length / forms.length) * 100}%`
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg shadow-md p-6 border bg-white border-gray-200">
                <div className="flex items-center">
                  <div className="flex-shrink-0 rounded-lg p-3 shadow-md bg-red-600">
                    <svg className="h-7 w-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Sem Aprovação</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {forms.filter(f => !f.approvalWorkflow?.requiresApproval).length}
                    </p>
                    <div className="mt-1 w-24 rounded-full h-1.5 bg-gray-200">
                      <div 
                        className="h-1.5 rounded-full transition-all bg-red-600" 
                        style={{ 
                          width: `${(forms.filter(f => !f.approvalWorkflow?.requiresApproval).length / forms.length) * 100}%`
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Results Count */}
            {searchTerm && (
              <div className="mb-4 text-sm text-gray-600">
                {filteredForms.length === 0 ? (
                  <span className="text-red-600">Nenhum resultado encontrado para "{searchTerm}"</span>
                ) : (
                  <span>
                    Mostrando <strong>{filteredForms.length}</strong> de <strong>{forms.length}</strong> formulários
                  </span>
                )}
              </div>
            )}

            {/* Lista de Formulários - Cards */}
            {filteredForms.length === 0 ? (
              <div className="rounded-lg shadow-lg border overflow-hidden bg-white border-gray-200">
                <div className="px-8 py-16">
                  <div className="text-center">
                    <div className="relative mx-auto w-24 h-24 mb-6">
                      <div className="absolute inset-0 rounded-full bg-gray-100"></div>
                      <div className="absolute inset-2 rounded-full bg-gray-300"></div>
                      <div className="absolute inset-4 rounded-full flex items-center justify-center shadow-lg bg-white">
                        <svg className="h-8 w-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                    </div>
                    <h3 className="text-2xl font-bold mb-3 text-gray-900">
                      Nenhum formulário encontrado
                    </h3>
                    <p className="mb-8 max-w-md mx-auto text-gray-600">
                      {searchTerm 
                        ? 'Tente outro termo de busca'
                        : 'Não há formulários nesta categoria'
                      }
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {filteredForms.map((form) => (
                  <div 
                    key={form.id}
                    className="rounded-lg shadow-md hover:shadow-lg transition-all duration-200 border overflow-hidden bg-white border-gray-200"
                  >
                    <div className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          {/* Header com ícone */}
                          <div className="flex items-center gap-3 mb-3">
                            <div className="flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center shadow-md"
                                 style={{ backgroundColor: form.approvalWorkflow?.requiresApproval ? '#059669' : '#374151' }}>
                              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="text-lg font-semibold truncate text-gray-900">
                                {form.title}
                              </h3>
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-white mt-1"
                                    style={{ backgroundColor: form.approvalWorkflow?.requiresApproval ? '#059669' : '#6B7280' }}>
                                {form.approvalWorkflow?.requiresApproval ? (
                                  <>
                                    <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                    </svg>
                                    Requer Aprovação
                                  </>
                                ) : (
                                  'Sem Aprovação'
                                )}
                              </span>
                            </div>
                          </div>

                          {/* Descrição */}
                          <p className="text-sm mb-3 line-clamp-2 text-gray-600">
                            {form.description || 'Sem descrição'}
                          </p>

                          {/* Detalhes de Aprovação */}
                          {form.approvalWorkflow?.requiresApproval ? (
                            <div className="flex items-center gap-4 text-sm">
                              <div className="flex items-center gap-2 px-3 py-1.5 rounded-md text-white bg-green-600">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span className="font-medium">
                                  {form.approvalWorkflow.approvalType === 'single' && 'Simples'}
                                  {form.approvalWorkflow.approvalType === 'multiple' && 'Múltipla'}
                                  {form.approvalWorkflow.approvalType === 'sequential' && 'Sequencial'}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 px-3 py-1.5 rounded-md text-white bg-blue-600">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                <span className="font-medium">{form.approvalWorkflow.approvers.length} aprovador(es)</span>
                              </div>
                            </div>
                          ) : (
                            <div className="text-sm italic text-gray-500">
                              Aprovação não configurada
                            </div>
                          )}
                        </div>

                        {/* Botão de Configurar */}
                        <div className="ml-6 flex-shrink-0">
                          <button
                            onClick={() => handleConfigureApproval(form)}
                            className="inline-flex items-center px-5 py-3 rounded-lg shadow-sm text-sm font-semibold transition-all duration-200 hover:opacity-90 border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                          >
                            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            Configurar
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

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
      {errorToast && (
        <ErrorToast
          message={errorToast.message}
          onDismiss={dismissError}
        />
      )}
    </div>
  );
};

export default FormApprovals;
