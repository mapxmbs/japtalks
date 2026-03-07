/**
 * Modal para configurar aprovações de formulários
 * Permite ativar/desativar aprovação e selecionar aprovadores
 */

import React, { useState, useEffect } from 'react';
import { 
  ApprovalWorkflowSettings, 
  Approver 
} from '@japhub/shared/types/Approval';
import { 
  getApprovers, 
  configureFormApproval, 
  getFormApprovalConfig,
  removeFormApproval 
} from '../services/approvalService';

interface ApprovalConfigModalProps {
  formId: string;
  formTitle: string;
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

const ApprovalConfigModal: React.FC<ApprovalConfigModalProps> = ({
  formId,
  formTitle,
  isOpen,
  onClose,
  onSave,
}) => {
  const [loading, setLoading] = useState(false);
  const [loadingApprovers, setLoadingApprovers] = useState(false);
  const [approvers, setApprovers] = useState<Approver[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [config, setConfig] = useState<ApprovalWorkflowSettings>({
    requiresApproval: false,
    approvers: [],
    approvalType: 'single',
    allowSelfApproval: false,
    notifyApprovers: true,
    notifySubmitter: true,
  });

  // Carregar aprovadores disponíveis
  useEffect(() => {
    if (isOpen) {
      loadApprovers();
      loadCurrentConfig();
    }
  }, [isOpen, formId]);

  const loadApprovers = async () => {
    setLoadingApprovers(true);
    setError(null);
    try {
      console.log('🔄 Carregando aprovadores...');
      const data = await getApprovers();
      console.log('✅ Aprovadores carregados:', data);
      setApprovers(data);
    } catch (err) {
      console.error('❌ Erro ao carregar aprovadores:', err);
      setError('Erro ao carregar lista de aprovadores');
    } finally {
      setLoadingApprovers(false);
    }
  };

  const loadCurrentConfig = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('🔄 Carregando configuração do formulário:', formId);
      const data = await getFormApprovalConfig(formId);
      console.log('✅ Configuração carregada:', data);
      setConfig(data.approvalWorkflow);
    } catch (err) {
      console.error('❌ Erro ao carregar configuração:', err);
      // Não mostrar erro se não houver configuração (é normal)
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    setError(null);

    try {
      console.log('💾 Salvando configuração...', config);

      if (config.requiresApproval) {
        // Validar que pelo menos um aprovador foi selecionado
        if (config.approvers.length === 0) {
          const errorMsg = 'Selecione pelo menos um aprovador';
          setError(errorMsg);
          setLoading(false);
          return;
        }

        // Validar minimumApprovals para tipo 'multiple'
        if (config.approvalType === 'multiple') {
          if (!config.minimumApprovals || config.minimumApprovals < 1) {
            const errorMsg = 'Defina o número mínimo de aprovações';
            setError(errorMsg);
            setLoading(false);
            return;
          }
          if (config.minimumApprovals > config.approvers.length) {
            const errorMsg = 'Número mínimo de aprovações não pode ser maior que o número de aprovadores';
            setError(errorMsg);
            setLoading(false);
            return;
          }
        }

        console.log('📤 Enviando configuração para backend...');
        const result = await configureFormApproval(formId, config);
        console.log('✅ Configuração salva:', result);
      } else {
        // Remover aprovação se foi desativada
        console.log('🗑️ Removendo configuração de aprovação...');
        await removeFormApproval(formId);
        console.log('✅ Configuração removida');
      }

      // Aguardar um pouco para o toast ser visível
      setTimeout(() => {
        onSave();
        onClose();
      }, 500);
    } catch (err: any) {
      console.error('❌ Erro ao salvar configuração:', err);
      const errorMsg = err.message || 'Erro ao salvar configuração de aprovação';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const toggleApprover = (approverId: string) => {
    setConfig((prev) => ({
      ...prev,
      approvers: prev.approvers.includes(approverId)
        ? prev.approvers.filter((id) => id !== approverId)
        : [...prev.approvers, approverId],
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto m-4" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-japhub-black">
                Workflows
              </h2>
              <p className="text-sm text-japhub-gray-medium mt-1">{formTitle}</p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-japhub-gray-medium"
              disabled={loading}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-6">
          {/* Loading State */}
          {loading && !error && (
            <div className="bg-blue-50 border border-gray-200 text-japhub-gray-dark px-4 py-3 rounded flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-700 mr-3"></div>
              <span>Carregando configurações...</span>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {/* Resumo da Configuração Atual */}
          {config.requiresApproval && !loading && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-green-900 mb-2">
                Resumo da Configuração
              </h4>
              <ul className="text-sm text-green-700 space-y-1">
                <li>• Aprovação: <strong>Ativada</strong></li>
                <li>• Tipo: <strong>{config.approvalType === 'single' ? 'Simples' : config.approvalType === 'multiple' ? 'Múltipla' : 'Sequencial'}</strong></li>
                <li>• Aprovadores: <strong>{config.approvers.length} selecionado(s)</strong></li>
                {config.approvalType === 'multiple' && config.minimumApprovals && (
                  <li>• Mínimo de aprovações: <strong>{config.minimumApprovals}</strong></li>
                )}
              </ul>
            </div>
          )}

          {/* Ativar/Desativar Aprovação */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-japhub-gray-dark">
                Requer Aprovação
              </label>
              <p className="text-sm text-japhub-gray-medium">
                Submissões deste formulário precisam ser aprovadas
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfig({ ...config, requiresApproval: !config.requiresApproval })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                config.requiresApproval ? 'bg-japhub-gray-dark' : 'bg-gray-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  config.requiresApproval ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {config.requiresApproval && (
            <>
              {/* Tipo de Aprovação */}
              <div>
                <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                  Tipo de Aprovação
                </label>
                <select
                  value={config.approvalType}
                  onChange={(e) => {
                    console.log('🔄 Tipo de aprovação mudou para:', e.target.value);
                    setConfig({ ...config, approvalType: e.target.value as any });
                  }}
                  className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark"
                  disabled={loading}
                >
                  <option value="single">Aprovação Simples (apenas 1 aprovador necessário)</option>
                  <option value="multiple">Múltiplas Aprovações (requer N aprovadores)</option>
                  <option value="sequential">Aprovação Sequencial (ordem específica)</option>
                </select>
                <p className="mt-1 text-xs text-japhub-gray-medium">
                  {config.approvalType === 'single' && '✓ Qualquer um dos aprovadores pode aprovar'}
                  {config.approvalType === 'multiple' && '✓ Requer múltiplas aprovações para finalizar'}
                  {config.approvalType === 'sequential' && '✓ Aprovadores devem aprovar em ordem específica'}
                </p>
              </div>

              {/* Número Mínimo de Aprovações */}
              {config.approvalType === 'multiple' && (
                <div>
                  <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                    Número Mínimo de Aprovações
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={config.approvers.length || 1}
                    value={config.minimumApprovals || 1}
                    onChange={(e) => setConfig({ ...config, minimumApprovals: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark"
                  />
                </div>
              )}

              {/* Seleção de Aprovadores */}
              <div>
                <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                  Aprovadores ({config.approvers.length} selecionado{config.approvers.length !== 1 ? 's' : ''})
                </label>
                {loadingApprovers ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                    <p className="text-japhub-gray-medium">Carregando aprovadores...</p>
                  </div>
                ) : approvers.length === 0 ? (
                  <div className="text-center py-8 bg-yellow-50 border border-yellow-200 rounded-md">
                    <p className="text-yellow-700">Nenhum aprovador disponível</p>
                    <p className="text-xs text-yellow-600 mt-1">Verifique se o backend está rodando</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto border border-gray-200 rounded-md p-3 bg-japhub-gray-light">
                    {approvers.map((approver) => (
                      <label
                        key={approver.id}
                        className={`flex items-center p-3 rounded-lg cursor-pointer transition-colors ${
                          config.approvers.includes(approver.id) 
                            ? 'bg-blue-50 border-2 border-blue-300' 
                            : 'bg-white border-2 border-transparent hover:bg-japhub-gray-light'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={config.approvers.includes(approver.id)}
                          onChange={() => {
                            console.log('🔄 Toggle aprovador:', approver.id);
                            toggleApprover(approver.id);
                          }}
                          className="h-4 w-4 text-japhub-gray-dark focus:ring-japhub-gray-dark border-gray-200 rounded"
                          disabled={loading}
                        />
                        <div className="ml-3 flex-1">
                          <p className="text-sm font-medium text-japhub-black">{approver.name}</p>
                          <p className="text-xs text-japhub-gray-medium">
                            {approver.email} • {approver.department || 'Sem departamento'}
                          </p>
                        </div>
                        {config.approvers.includes(approver.id) && (
                          <svg className="w-5 h-5 text-japhub-gray-dark" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        )}
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Configurações Adicionais */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-japhub-gray-dark">Configurações Adicionais</h3>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={config.allowSelfApproval}
                    onChange={(e) => setConfig({ ...config, allowSelfApproval: e.target.checked })}
                    className="h-4 w-4 text-japhub-gray-dark focus:ring-japhub-gray-dark border-gray-200 rounded"
                  />
                  <span className="ml-2 text-sm text-japhub-gray-dark">Permitir auto-aprovação</span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={config.notifyApprovers}
                    onChange={(e) => setConfig({ ...config, notifyApprovers: e.target.checked })}
                    className="h-4 w-4 text-japhub-gray-dark focus:ring-japhub-gray-dark border-gray-200 rounded"
                  />
                  <span className="ml-2 text-sm text-japhub-gray-dark">Notificar aprovadores</span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={config.notifySubmitter}
                    onChange={(e) => setConfig({ ...config, notifySubmitter: e.target.checked })}
                    className="h-4 w-4 text-japhub-gray-dark focus:ring-japhub-gray-dark border-gray-200 rounded"
                  />
                  <span className="ml-2 text-sm text-japhub-gray-dark">Notificar submissor após aprovação/rejeição</span>
                </label>
              </div>

              {/* Tempo Limite */}
              <div>
                <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                  Tempo Limite para Aprovação (horas - opcional)
                </label>
                <input
                  type="number"
                  min="0"
                  value={config.approvalTimeoutHours || ''}
                  onChange={(e) => setConfig({ 
                    ...config, 
                    approvalTimeoutHours: e.target.value ? parseInt(e.target.value) : undefined 
                  })}
                  placeholder="Ex: 48"
                  className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark"
                />
              </div>

              {/* Mensagem para Aprovadores */}
              <div>
                <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                  Mensagem para Aprovadores (opcional)
                </label>
                <textarea
                  value={config.approverMessage || ''}
                  onChange={(e) => setConfig({ ...config, approverMessage: e.target.value })}
                  placeholder="Ex: Por favor, revise esta solicitação com atenção..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark"
                />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-japhub-gray-dark bg-white border border-gray-200 rounded-md hover:bg-japhub-gray-light disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={loading || loadingApprovers}
            className="px-4 py-2 text-sm font-medium text-white bg-japhub-gray-dark rounded-md hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            {loading && (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            )}
            {loading ? 'Salvando...' : 'Salvar Configuração'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ApprovalConfigModal;