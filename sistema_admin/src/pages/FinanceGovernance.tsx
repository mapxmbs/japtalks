import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  FileText, 
  Settings, 
  CheckCircle,
  Clock,
  BarChart3,
  Edit
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { API_BASE_URL, getAuthHeaders } from '../utils/apiConfig';
import clsx from 'clsx';
import { DesignTokens, LoadingSpinner, PageToolbar } from '@japhub/shared';
import { LiquidityPolicyModal } from '../components/governance/LiquidityPolicyModal';

interface BudgetAlert {
  id: string;
  costCenterId?: string;
  departmentId?: string;
  alertType: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  isResolved: boolean;
  createdAt: string;
  costCenter?: {
    id: string;
    code: string;
    description?: string;
  };
  department?: {
    id: string;
    name: string;
  };
}

interface AuditLog {
  id: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  justification?: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

interface LiquidityPolicy {
  id: string;
  name: string;
  description?: string;
  minCashReserve?: number | string;
  maxPaymentDelay?: number;
  priorityRules?: any;
  autoApprovalRules?: any;
  isActive: boolean;
  createdAt: string;
}

interface GovernanceRequest {
  id: string;
  requestType: string;
  resourceType: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  justification?: string;
  createdAt: string;
  requester: {
    id: string;
    name: string;
    email: string;
  };
}

export const FinanceGovernance: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'alerts' | 'audit' | 'policies' | 'requests'>('overview');
  const [alerts, setAlerts] = useState<BudgetAlert[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [policies, setPolicies] = useState<LiquidityPolicy[]>([]);
  const [requests, setRequests] = useState<GovernanceRequest[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState<LiquidityPolicy | null>(null);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      
      if (activeTab === 'alerts') {
        const response = await axios.get(`${API_BASE_URL}/governance/alerts?isResolved=false&limit=50`, {
          headers: getAuthHeaders(),
        });
        if (response.data.success) {
          setAlerts(response.data.data);
        }
      } else if (activeTab === 'audit') {
        const response = await axios.get(`${API_BASE_URL}/governance/audit?limit=50`, {
          headers: getAuthHeaders(),
        });
        if (response.data.success) {
          setAuditLogs(response.data.data);
        }
      } else if (activeTab === 'policies') {
        const response = await axios.get(`${API_BASE_URL}/governance/liquidity-policies`, {
          headers: getAuthHeaders(),
        });
        if (response.data.success) {
          setPolicies(response.data.data);
        }
      } else if (activeTab === 'requests') {
        const response = await axios.get(`${API_BASE_URL}/governance/requests?status=PENDING&limit=50`, {
          headers: getAuthHeaders(),
        });
        if (response.data.success) {
          setRequests(response.data.data);
        }
      }
    } catch (error: any) {
      console.error('Erro ao carregar dados:', error);
      toast.error(error?.response?.data?.message || 'Erro ao carregar dados');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResolveAlert = async (alertId: string) => {
    try {
      await axios.patch(`${API_BASE_URL}/governance/alerts/${alertId}/resolve`, {}, {
        headers: getAuthHeaders(),
      });
      toast.success('Alerta resolvido com sucesso');
      loadData();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Erro ao resolver alerta');
    }
  };

  const handleCheckAlerts = async () => {
    try {
      setIsLoading(true);
      await axios.post(`${API_BASE_URL}/governance/alerts/check`, {}, {
        headers: getAuthHeaders(),
      });
      toast.success('Verificação de alertas concluída');
      loadData();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Erro ao verificar alertas');
    } finally {
      setIsLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-error-100 text-error-800 border-error-200';
      case 'warning':
        return 'bg-warning-100 text-warning-800 border-warning-200';
      case 'info':
        return 'bg-japhub-gray-light text-japhub-text border-japhub-gray-dark/20';
      default:
        return 'bg-zinc-100 text-japhub-text border-zinc-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-success-100 text-success-800';
      case 'REJECTED':
        return 'bg-error-100 text-error-800';
      case 'PENDING':
        return 'bg-warning-100 text-warning-800';
      default:
        return 'bg-zinc-100 text-japhub-text';
    }
  };

  if (isLoading && activeTab === 'overview') {
    return (
      <div className="flex flex-1 items-center justify-center min-h-[60vh]">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0')}>
      <PageToolbar
        filters={[
          { id: 'overview', label: 'Visão Geral', icon: BarChart3 as any },
          { id: 'alerts', label: 'Alertas', icon: AlertTriangle as any },
          { id: 'audit', label: 'Auditoria', icon: FileText as any },
          { id: 'policies', label: 'Políticas', icon: Settings as any },
          { id: 'requests', label: 'Solicitações', icon: Clock as any },
        ]}
        activeFilter={activeTab}
        onFilterChange={(id) => setActiveTab(id as any)}
      />

      <div className="mt-4">
        {activeTab === 'overview' && (
          <div className={clsx('grid grid-cols-1 md:grid-cols-3', DesignTokens.spacing.gap)}>
            <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingSmall)}>
              <div className={clsx('flex items-center', DesignTokens.spacing.gap)}>
                <div className={clsx('w-9 h-9 bg-warning-100 flex items-center justify-center flex-shrink-0', DesignTokens.border.radiusSmall)}>
                  <AlertTriangle className="h-4 w-4 text-warning-600" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className={clsx(DesignTokens.typography.cardSubtitle, DesignTokens.japhub.text.secondary)}>Alertas Ativos</p>
                  <p className={clsx(DesignTokens.typography.valueSmall, DesignTokens.japhub.text.primary, 'tabular-nums')}>{alerts.filter((a) => !a.isResolved).length}</p>
                </div>
              </div>
            </div>
            <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingSmall)}>
              <div className={clsx('flex items-center', DesignTokens.spacing.gap)}>
                <div className={clsx('w-9 h-9 flex items-center justify-center flex-shrink-0', DesignTokens.japhub.bg.dark, DesignTokens.border.radiusSmall)}>
                  <Clock className="h-4 w-4 text-white" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className={clsx(DesignTokens.typography.cardSubtitle, DesignTokens.japhub.text.secondary)}>Solicitações Pendentes</p>
                  <p className={clsx(DesignTokens.typography.valueSmall, DesignTokens.japhub.text.primary, 'tabular-nums')}>{requests.filter((r) => r.status === 'PENDING').length}</p>
                </div>
              </div>
            </div>
            <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingSmall)}>
              <div className={clsx('flex items-center', DesignTokens.spacing.gap)}>
                <div className={clsx('w-9 h-9 bg-success-100 flex items-center justify-center flex-shrink-0', DesignTokens.border.radiusSmall)}>
                  <Settings className="h-4 w-4 text-success-600" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className={clsx(DesignTokens.typography.cardSubtitle, DesignTokens.japhub.text.secondary)}>Políticas Ativas</p>
                  <p className={clsx(DesignTokens.typography.valueSmall, DesignTokens.japhub.text.primary, 'tabular-nums')}>{policies.filter((p) => p.isActive).length}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'alerts' && (
          <div className={DesignTokens.spacing.section}>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className={clsx(DesignTokens.typography.sectionTitle, '!text-japhub-black')}>Alertas de Orçamento</h2>
              <button
                type="button"
                onClick={handleCheckAlerts}
                className={clsx(DesignTokens.japhub.button.primary, 'disabled:opacity-50')}
                disabled={isLoading}
              >
                Verificar Alertas
              </button>
            </div>
            {isLoading ? (
              <div className="flex flex-1 items-center justify-center min-h-[60vh]">
                <LoadingSpinner />
              </div>
            ) : alerts.length === 0 ? (
              <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-8 text-center')}>
                <div className={clsx('w-12 h-12 bg-success-100 flex items-center justify-center mx-auto mb-4', DesignTokens.border.radius)}>
                  <CheckCircle className="h-6 w-6 text-success-600" strokeWidth={2} />
                </div>
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>Nenhum alerta ativo</p>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert) => (
                  <div key={alert.id} className={clsx(DesignTokens.japhub.card.base, DesignTokens.card.paddingSmall, 'border-l-4 border-current', getSeverityColor(alert.severity))}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className={clsx('px-2 py-0.5 text-sm font-semibold', DesignTokens.border.radiusSmall, getSeverityColor(alert.severity))}>{alert.severity.toUpperCase()}</span>
                          <span className="text-sm text-japhub-gray-medium">{alert.alertType.replace('_', ' ')}</span>
                        </div>
                        <p className={DesignTokens.typography.label}>{alert.message}</p>
                        {(alert.costCenter || alert.department) && (
                          <p className="text-sm text-japhub-gray-medium mt-1">
                            {alert.costCenter && `Centro: ${alert.costCenter.code}`}
                            {alert.costCenter && alert.department && ' · '}
                            {alert.department && `Depto: ${alert.department.name}`}
                          </p>
                        )}
                      </div>
                      {!alert.isResolved && (
                        <button type="button" onClick={() => handleResolveAlert(alert.id)} className={clsx(DesignTokens.border.radius, 'bg-success-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-success-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 flex-shrink-0')}>
                          Resolver
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'audit' && (
          <div className={DesignTokens.spacing.section}>
            <h2 className={clsx(DesignTokens.typography.sectionTitle, '!text-japhub-black')}>Logs de Auditoria</h2>
            {isLoading ? (
              <div className="flex flex-1 items-center justify-center min-h-[60vh]">
                <LoadingSpinner />
              </div>
            ) : auditLogs.length === 0 ? (
              <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-8 text-center')}>
                <div className={clsx('w-12 h-12 bg-japhub-gray-dark flex items-center justify-center mx-auto mb-4', DesignTokens.border.radius)}>
                  <FileText className="h-6 w-6 text-white" strokeWidth={2} />
                </div>
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>Nenhum log de auditoria encontrado</p>
              </div>
            ) : (
              <div className={clsx(DesignTokens.japhub.card.base, 'overflow-hidden min-w-0')}>
                <table className="w-full table-fixed divide-y divide-zinc-200">
                  <thead className="bg-japhub-gray-dark border-b-2 border-japhub-gray-dark">
                    <tr>
                      <th className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Data</th>
                      <th className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Usuário</th>
                      <th className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Ação</th>
                      <th className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Recurso</th>
                      <th className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Justificativa</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-zinc-200">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className={clsx('hover:bg-japhub-gray-light/50', DesignTokens.animation.transition)}>
                        <td className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium px-3 py-2.5')}>{new Date(log.createdAt).toLocaleString('pt-BR')}</td>
                        <td className={clsx(DesignTokens.typography.label, 'px-3 py-2.5 truncate')}>{log.user.name}</td>
                        <td className={clsx(DesignTokens.typography.label, 'px-3 py-2.5 truncate')}>{log.action.replace(/_/g, ' ')}</td>
                        <td className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium px-3 py-2.5 truncate')}>{log.resourceType}</td>
                        <td className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium px-3 py-2.5 truncate')}>{log.justification || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'policies' && (
          <div className={DesignTokens.spacing.section}>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className={clsx(DesignTokens.typography.sectionTitle, '!text-japhub-black')}>Políticas de Liquidez</h2>
              <button
                type="button"
                className={DesignTokens.japhub.button.primary}
                onClick={() => { setSelectedPolicy(null); setIsPolicyModalOpen(true); }}
              >
                <Settings className="h-4 w-4" strokeWidth={2} />
                <span>Nova Política</span>
              </button>
            </div>
            {isLoading ? (
              <div className="flex flex-1 items-center justify-center min-h-[60vh]">
                <LoadingSpinner />
              </div>
            ) : policies.length === 0 ? (
              <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-8 text-center')}>
                <div className={clsx('w-12 h-12 bg-japhub-gray-dark flex items-center justify-center mx-auto mb-4', DesignTokens.border.radius)}>
                  <Settings className="h-6 w-6 text-white" strokeWidth={2} />
                </div>
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-4')}>Nenhuma política configurada</p>
                <button type="button" className={DesignTokens.japhub.button.primary} onClick={() => { setSelectedPolicy(null); setIsPolicyModalOpen(true); }}>
                  Criar Primeira Política
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {policies.map((policy) => (
                  <div key={policy.id} className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingSmall)}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <h3 className={clsx(DesignTokens.typography.sectionTitle, '!text-base')}>{policy.name}</h3>
                          <span className={clsx('px-2 py-0.5 text-sm font-medium', DesignTokens.border.radiusSmall, policy.isActive ? 'bg-success-100 text-success-800' : 'bg-zinc-100 text-japhub-text')}>{policy.isActive ? 'Ativa' : 'Inativa'}</span>
                        </div>
                        {policy.description && <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-2')}>{policy.description}</p>}
                        <div className="grid grid-cols-2 gap-4 mt-3">
                          {policy.minCashReserve && (
                            <div>
                              <p className={DesignTokens.japhub.card.sectionLabel}>Reserva Mínima</p>
                              <p className={clsx(DesignTokens.typography.label, '!font-semibold')}>R$ {Number(policy.minCashReserve).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                            </div>
                          )}
                          {policy.maxPaymentDelay && (
                            <div>
                              <p className={DesignTokens.japhub.card.sectionLabel}>Atraso Máximo</p>
                              <p className={clsx(DesignTokens.typography.label, '!font-semibold')}>{policy.maxPaymentDelay} dias</p>
                            </div>
                          )}
                        </div>
                        {(policy.priorityRules || policy.autoApprovalRules) && (
                          <p className="text-sm text-japhub-gray-medium mt-3 pt-3 border-t border-zinc-200">
                            {policy.priorityRules && '✓ Regras de prioridade'}
                            {policy.priorityRules && policy.autoApprovalRules && ' · '}
                            {policy.autoApprovalRules && '✓ Aprovação automática'}
                          </p>
                        )}
                      </div>
                      <button type="button" onClick={() => { setSelectedPolicy(policy); setIsPolicyModalOpen(true); }} className={clsx(DesignTokens.japhub.button.secondary, 'flex-shrink-0')} title="Editar política">
                        <Edit className="h-4 w-4" strokeWidth={2} />
                        <span>Editar</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'requests' && (
          <div className={DesignTokens.spacing.section}>
            <h2 className={clsx(DesignTokens.typography.sectionTitle, '!text-japhub-black')}>Solicitações de Governança</h2>
            {isLoading ? (
              <div className="flex flex-1 items-center justify-center min-h-[60vh]">
                <LoadingSpinner />
              </div>
            ) : requests.length === 0 ? (
              <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-8 text-center')}>
                <div className={clsx('w-12 h-12 bg-japhub-gray-dark flex items-center justify-center mx-auto mb-4', DesignTokens.border.radius)}>
                  <Clock className="h-6 w-6 text-white" strokeWidth={2} />
                </div>
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>Nenhuma solicitação pendente</p>
              </div>
            ) : (
              <div className="space-y-3">
                {requests.map((request) => (
                  <div key={request.id} className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingSmall)}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className={clsx('px-2 py-0.5 text-sm font-semibold', DesignTokens.border.radiusSmall, getStatusColor(request.status))}>{request.status}</span>
                          <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>{request.requestType.replace(/_/g, ' ')}</span>
                        </div>
                        <p className={clsx(DesignTokens.typography.label, 'mb-1')}>Solicitado por: {request.requester.name}</p>
                        {request.justification && <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>{request.justification}</p>}
                        <p className="text-sm text-japhub-gray-medium mt-2">{new Date(request.createdAt).toLocaleString('pt-BR')}</p>
                      </div>
                      {request.status === 'PENDING' && (
                        <div className="flex gap-2 flex-shrink-0">
                          <button type="button" onClick={() => toast('Aprovação será implementada em breve', { icon: 'ℹ️' })} className={clsx(DesignTokens.border.radius, 'bg-success-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-success-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1')}>Aprovar</button>
                          <button type="button" onClick={() => toast('Rejeição será implementada em breve', { icon: 'ℹ️' })} className={DesignTokens.button.danger}>Rejeitar</button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <LiquidityPolicyModal
        isOpen={isPolicyModalOpen}
        onClose={() => {
          setIsPolicyModalOpen(false);
          setSelectedPolicy(null);
        }}
        policy={selectedPolicy}
        onSuccess={() => {
          loadData();
        }}
      />
    </div>
  );
};
