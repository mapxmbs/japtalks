import React, { useState, useEffect } from 'react';
import type { ApprovalWorkflowSettings, Approver } from '@japhub/shared';
import {
  getApprovers,
  configureFormApproval,
  getFormApprovalConfig,
  removeFormApproval
} from '../services/approvalService';
import { X, CheckCircle2, Loader2 } from 'lucide-react';
import clsx from 'clsx';

interface ApprovalConfigModalProps {
  formId: string;
  formTitle: string;
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

const inputClass =
  'w-full rounded-xl px-3 py-2.5 border border-zinc-200 bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 text-sm';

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

  useEffect(() => {
    if (isOpen) {
      loadApproversList();
      loadCurrentConfig();
    }
  }, [isOpen, formId]);

  const loadApproversList = async () => {
    setLoadingApprovers(true);
    setError(null);
    try {
      const data = await getApprovers();
      setApprovers(data);
    } catch (err) {
      setError('Erro ao carregar lista de aprovadores');
    } finally {
      setLoadingApprovers(false);
    }
  };

  const loadCurrentConfig = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getFormApprovalConfig(formId);
      setConfig(data.approvalWorkflow);
    } catch (err) {
      // Sem configuração prévia — comportamento normal
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    setError(null);

    try {
      if (config.requiresApproval) {
        if (config.approvers.length === 0) {
          setError('Selecione pelo menos um aprovador');
          setLoading(false);
          return;
        }

        if (config.approvalType === 'multiple') {
          if (!config.minimumApprovals || config.minimumApprovals < 1) {
            setError('Defina o número mínimo de aprovações');
            setLoading(false);
            return;
          }
          if (config.minimumApprovals > config.approvers.length) {
            setError('Número mínimo de aprovações não pode ser maior que o número de aprovadores');
            setLoading(false);
            return;
          }
        }

        await configureFormApproval(formId, config);
      } else {
        await removeFormApproval(formId);
      }

      onSave();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar configuração de aprovação');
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto m-4 main-scroll-clean"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-zinc-900">
                Workflows
              </h2>
              <p className="text-sm text-zinc-500 mt-0.5">{formTitle}</p>
            </div>
            <button
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 transition-colors duration-200"
              disabled={loading}
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-6">
          {/* Loading */}
          {loading && !error && (
            <div className="flex items-center gap-3 rounded-xl bg-zinc-50 border border-zinc-200 px-4 py-3 text-sm text-zinc-700">
              <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" />
              <span>Carregando configurações...</span>
            </div>
          )}

          {/* Erro */}
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          {/* Resumo */}
          {config.requiresApproval && !loading && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
              <h4 className="text-sm font-medium text-emerald-900 mb-2">
                Resumo da Configuração
              </h4>
              <ul className="text-sm text-emerald-700 space-y-1">
                <li>Aprovação: <strong>Ativada</strong></li>
                <li>Tipo: <strong>{config.approvalType === 'single' ? 'Simples' : config.approvalType === 'multiple' ? 'Múltipla' : 'Sequencial'}</strong></li>
                <li>Aprovadores: <strong>{config.approvers.length} selecionado(s)</strong></li>
                {config.approvalType === 'multiple' && config.minimumApprovals && (
                  <li>Mínimo de aprovações: <strong>{config.minimumApprovals}</strong></li>
                )}
              </ul>
            </div>
          )}

          {/* Toggle aprovação */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-zinc-900">
                Requer Aprovação
              </label>
              <p className="text-sm text-zinc-500">
                Submissões deste formulário precisam ser aprovadas
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfig({ ...config, requiresApproval: !config.requiresApproval })}
              className={clsx(
                'relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200',
                config.requiresApproval ? 'bg-japhub-gray-dark' : 'bg-zinc-200',
              )}
            >
              <span
                className={clsx(
                  'inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200',
                  config.requiresApproval ? 'translate-x-6' : 'translate-x-1',
                )}
              />
            </button>
          </div>

          {config.requiresApproval && (
            <>
              {/* Tipo de aprovação */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-900">
                  Tipo de Aprovação
                </label>
                <select
                  value={config.approvalType}
                  onChange={(e) => setConfig({ ...config, approvalType: e.target.value as any })}
                  className={inputClass}
                  disabled={loading}
                >
                  <option value="single">Aprovação Simples (apenas 1 aprovador necessário)</option>
                  <option value="multiple">Múltiplas Aprovações (requer N aprovadores)</option>
                  <option value="sequential">Aprovação Sequencial (ordem específica)</option>
                </select>
                <p className="text-sm text-zinc-500">
                  {config.approvalType === 'single' && 'Qualquer um dos aprovadores pode aprovar'}
                  {config.approvalType === 'multiple' && 'Requer múltiplas aprovações para finalizar'}
                  {config.approvalType === 'sequential' && 'Aprovadores devem aprovar em ordem específica'}
                </p>
              </div>

              {/* Mínimo de aprovações */}
              {config.approvalType === 'multiple' && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-zinc-900">
                    Número Mínimo de Aprovações
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={config.approvers.length || 1}
                    value={config.minimumApprovals || 1}
                    onChange={(e) => setConfig({ ...config, minimumApprovals: parseInt(e.target.value) })}
                    className={inputClass}
                  />
                </div>
              )}

              {/* Seleção de aprovadores */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-900">
                  Aprovadores ({config.approvers.length} selecionado{config.approvers.length !== 1 ? 's' : ''})
                </label>
                {loadingApprovers ? (
                  <div className="text-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-zinc-400 mx-auto mb-2" />
                    <p className="text-sm text-zinc-500">Carregando aprovadores...</p>
                  </div>
                ) : approvers.length === 0 ? (
                  <div className="text-center py-8 bg-amber-50 border border-amber-200 rounded-xl">
                    <p className="text-sm font-medium text-amber-700">Nenhum aprovador disponível</p>
                    <p className="text-sm text-amber-600 mt-1">Verifique se o backend está rodando</p>
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-64 overflow-y-auto main-scroll-clean border border-zinc-200 rounded-xl p-3 bg-zinc-50">
                    {approvers.map((approver) => {
                      const isSelected = config.approvers.includes(approver.id);
                      return (
                        <label
                          key={approver.id}
                          className={clsx(
                            'flex items-center p-3 rounded-xl cursor-pointer transition-colors duration-200',
                            isSelected
                              ? 'bg-zinc-900/5 border border-zinc-300'
                              : 'bg-white border border-transparent hover:bg-zinc-100',
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleApprover(approver.id)}
                            className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                            disabled={loading}
                          />
                          <div className="ml-3 flex-1 min-w-0">
                            <p className="text-sm font-medium text-zinc-900">{approver.name}</p>
                            <p className="text-sm text-zinc-500 truncate">
                              {approver.email} · {approver.department || 'Sem departamento'}
                            </p>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="w-5 h-5 text-zinc-900 flex-shrink-0" />
                          )}
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Configurações adicionais */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-zinc-900">Configurações Adicionais</h3>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.allowSelfApproval}
                    onChange={(e) => setConfig({ ...config, allowSelfApproval: e.target.checked })}
                    className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                  <span className="text-sm text-zinc-900">Permitir auto-aprovação</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.notifyApprovers}
                    onChange={(e) => setConfig({ ...config, notifyApprovers: e.target.checked })}
                    className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                  <span className="text-sm text-zinc-900">Notificar aprovadores</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.notifySubmitter}
                    onChange={(e) => setConfig({ ...config, notifySubmitter: e.target.checked })}
                    className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                  <span className="text-sm text-zinc-900">Notificar submissor após aprovação/rejeição</span>
                </label>
              </div>

              {/* Tempo limite */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-900">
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
                  className={inputClass}
                />
              </div>

              {/* Mensagem */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-900">
                  Mensagem para Aprovadores (opcional)
                </label>
                <textarea
                  value={config.approverMessage || ''}
                  onChange={(e) => setConfig({ ...config, approverMessage: e.target.value })}
                  placeholder="Ex: Por favor, revise esta solicitação com atenção..."
                  rows={3}
                  className={clsx(inputClass, 'min-h-[120px] resize-y')}
                />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-zinc-200 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2.5 text-sm font-medium text-zinc-900 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-50 shadow-sm transition-colors duration-200 disabled:opacity-50 active:scale-[0.98]"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={loading || loadingApprovers}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-japhub-gray-dark rounded-xl hover:bg-japhub-gray-dark/90 shadow-sm transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Salvando...' : 'Salvar Configuração'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ApprovalConfigModal;
