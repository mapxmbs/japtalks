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
import { LoadingSpinner } from '@japhub/shared';
import { LiquidityPolicyModal } from '../components/governance/LiquidityPolicyModal';
import { icons } from '../config/icons';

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
        return 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-dark/20';
      default:
        return 'bg-gray-100 text-japhub-gray-dark border-gray-200';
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
        return 'bg-gray-100 text-japhub-gray-dark';
    }
  };

  if (isLoading && activeTab === 'overview') {
    return (
      <div className="min-h-full bg-japhub-gray-light flex flex-col items-center justify-center py-24">
        <LoadingSpinner size="lg" color="gray" />
        <p className="text-sm font-medium text-japhub-gray-dark mt-3">Carregando governança financeira...</p>
      </div>
    );
  }

  const tabsConfig = [
    { id: 'overview', label: 'Visão Geral', icon: BarChart3 },
    { id: 'alerts', label: 'Alertas', icon: AlertTriangle },
    { id: 'audit', label: 'Auditoria', icon: FileText },
    { id: 'policies', label: 'Políticas', icon: Settings },
    { id: 'requests', label: 'Solicitações', icon: Clock },
  ] as const;

  return (
    <div className="min-h-full bg-japhub-gray-light overflow-x-hidden">
      <div className="max-w-7xl mx-auto w-full min-w-0">
        <section className="mb-3">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden bg-japhub-gray-dark/10">
              <img src={icons.aro2} alt="" className="w-6 h-6 object-contain" aria-hidden />
            </div>
            <div>
              <h1 className="text-xl font-bold text-japhub-black">Governança Financeira</h1>
              <p className="text-sm text-japhub-gray-medium mt-0.5">Gerencie orçamentos, alertas, políticas e auditoria</p>
            </div>
          </div>
        </section>

        <nav className="border-b border-gray-200 mb-4 -mx-px">
          <div className="flex gap-1 overflow-x-auto">
            {tabsConfig.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 py-3 px-4 rounded-t-xl border-b-2 font-medium text-sm whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 ${
                    isActive ? 'border-japhub-gray-dark text-japhub-black bg-white' : 'border-transparent text-japhub-gray-medium hover:text-japhub-black hover:bg-white/70'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={2} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="mt-4">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-warning-100 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="h-4 w-4 text-warning-600" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">Alertas Ativos</p>
                  <p className="text-xl font-bold text-japhub-black tabular-nums">{alerts.filter((a) => !a.isResolved).length}</p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-japhub-gray-light flex items-center justify-center flex-shrink-0">
                  <Clock className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">Solicitações Pendentes</p>
                  <p className="text-xl font-bold text-japhub-black tabular-nums">{requests.filter((r) => r.status === 'PENDING').length}</p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-success-100 flex items-center justify-center flex-shrink-0">
                  <Settings className="h-4 w-4 text-success-600" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">Políticas Ativas</p>
                  <p className="text-xl font-bold text-japhub-black tabular-nums">{policies.filter((p) => p.isActive).length}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'alerts' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-base font-semibold text-japhub-black">Alertas de Orçamento</h2>
              <button
                type="button"
                onClick={handleCheckAlerts}
                className="rounded-xl bg-japhub-gray-dark px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
                disabled={isLoading}
              >
                Verificar Alertas
              </button>
            </div>
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <LoadingSpinner size="lg" color="gray" />
                <p className="text-sm text-japhub-gray-medium mt-2">Carregando alertas...</p>
              </div>
            ) : alerts.length === 0 ? (
              <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-8 text-center">
                <div className="w-12 h-12 rounded-xl bg-success-100 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="h-6 w-6 text-success-600" strokeWidth={2} />
                </div>
                <p className="text-sm text-japhub-gray-medium">Nenhum alerta ativo</p>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert) => (
                  <div key={alert.id} className={`rounded-xl border-l-4 border-current bg-white shadow-sm p-4 ${getSeverityColor(alert.severity)}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-lg text-xs font-semibold ${getSeverityColor(alert.severity)}`}>{alert.severity.toUpperCase()}</span>
                          <span className="text-xs text-japhub-gray-medium">{alert.alertType.replace('_', ' ')}</span>
                        </div>
                        <p className="text-sm font-medium text-japhub-black">{alert.message}</p>
                        {(alert.costCenter || alert.department) && (
                          <p className="text-xs text-japhub-gray-medium mt-1">
                            {alert.costCenter && `Centro: ${alert.costCenter.code}`}
                            {alert.costCenter && alert.department && ' · '}
                            {alert.department && `Depto: ${alert.department.name}`}
                          </p>
                        )}
                      </div>
                      {!alert.isResolved && (
                        <button type="button" onClick={() => handleResolveAlert(alert.id)} className="rounded-xl bg-success-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-success-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-success-500 focus-visible:ring-offset-2 flex-shrink-0">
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
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-japhub-black">Logs de Auditoria</h2>
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <LoadingSpinner size="lg" color="gray" />
                <p className="text-sm text-japhub-gray-medium mt-2">Carregando logs...</p>
              </div>
            ) : auditLogs.length === 0 ? (
              <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-8 text-center">
                <div className="w-12 h-12 rounded-xl bg-japhub-gray-light flex items-center justify-center mx-auto mb-4">
                  <FileText className="h-6 w-6 text-japhub-gray-dark" strokeWidth={2} />
                </div>
                <p className="text-sm text-japhub-gray-medium">Nenhum log de auditoria encontrado</p>
              </div>
            ) : (
              <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden min-w-0">
                <table className="w-full table-fixed divide-y divide-gray-200">
                  <thead className="bg-japhub-gray-light">
                    <tr>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">Data</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">Usuário</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">Ação</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">Recurso</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">Justificativa</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50">
                        <td className="px-3 py-2.5 text-sm text-japhub-gray-medium">{new Date(log.createdAt).toLocaleString('pt-BR')}</td>
                        <td className="px-3 py-2.5 text-sm text-japhub-black truncate">{log.user.name}</td>
                        <td className="px-3 py-2.5 text-sm text-japhub-black truncate">{log.action.replace(/_/g, ' ')}</td>
                        <td className="px-3 py-2.5 text-sm text-japhub-gray-medium truncate">{log.resourceType}</td>
                        <td className="px-3 py-2.5 text-sm text-japhub-gray-medium truncate">{log.justification || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'policies' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-base font-semibold text-japhub-black">Políticas de Liquidez</h2>
              <button
                type="button"
                className="rounded-xl bg-japhub-gray-dark px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-90 flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
                onClick={() => { setSelectedPolicy(null); setIsPolicyModalOpen(true); }}
              >
                <Settings className="h-4 w-4" strokeWidth={2} />
                <span>Nova Política</span>
              </button>
            </div>
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <LoadingSpinner size="lg" color="gray" />
                <p className="text-sm text-japhub-gray-medium mt-2">Carregando políticas...</p>
              </div>
            ) : policies.length === 0 ? (
              <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-8 text-center">
                <div className="w-12 h-12 rounded-xl bg-japhub-gray-light flex items-center justify-center mx-auto mb-4">
                  <Settings className="h-6 w-6 text-japhub-gray-dark" strokeWidth={2} />
                </div>
                <p className="text-sm text-japhub-gray-medium mb-4">Nenhuma política configurada</p>
                <button type="button" className="rounded-xl bg-japhub-gray-dark px-4 py-2 text-sm font-semibold text-white hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2" onClick={() => { setSelectedPolicy(null); setIsPolicyModalOpen(true); }}>
                  Criar Primeira Política
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {policies.map((policy) => (
                  <div key={policy.id} className="rounded-xl border border-gray-200 bg-white shadow-sm p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <h3 className="text-base font-semibold text-japhub-black">{policy.name}</h3>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${policy.isActive ? 'bg-success-100 text-success-800' : 'bg-gray-100 text-japhub-gray-dark'}`}>{policy.isActive ? 'Ativa' : 'Inativa'}</span>
                        </div>
                        {policy.description && <p className="text-sm text-japhub-gray-medium mb-2">{policy.description}</p>}
                        <div className="grid grid-cols-2 gap-4 mt-3">
                          {policy.minCashReserve && (
                            <div>
                              <p className="text-xs text-japhub-gray-medium">Reserva Mínima</p>
                              <p className="text-sm font-semibold text-japhub-black">R$ {Number(policy.minCashReserve).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                            </div>
                          )}
                          {policy.maxPaymentDelay && (
                            <div>
                              <p className="text-xs text-japhub-gray-medium">Atraso Máximo</p>
                              <p className="text-sm font-semibold text-japhub-black">{policy.maxPaymentDelay} dias</p>
                            </div>
                          )}
                        </div>
                        {(policy.priorityRules || policy.autoApprovalRules) && (
                          <p className="text-xs text-japhub-gray-medium mt-3 pt-3 border-t border-gray-200">
                            {policy.priorityRules && '✓ Regras de prioridade'}
                            {policy.priorityRules && policy.autoApprovalRules && ' · '}
                            {policy.autoApprovalRules && '✓ Aprovação automática'}
                          </p>
                        )}
                      </div>
                      <button type="button" onClick={() => { setSelectedPolicy(policy); setIsPolicyModalOpen(true); }} className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-japhub-gray-dark hover:bg-japhub-gray-light flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 flex-shrink-0" title="Editar política">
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
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-japhub-black">Solicitações de Governança</h2>
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <LoadingSpinner size="lg" color="gray" />
                <p className="text-sm text-japhub-gray-medium mt-2">Carregando solicitações...</p>
              </div>
            ) : requests.length === 0 ? (
              <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-8 text-center">
                <div className="w-12 h-12 rounded-xl bg-japhub-gray-light flex items-center justify-center mx-auto mb-4">
                  <Clock className="h-6 w-6 text-japhub-gray-dark" strokeWidth={2} />
                </div>
                <p className="text-sm text-japhub-gray-medium">Nenhuma solicitação pendente</p>
              </div>
            ) : (
              <div className="space-y-3">
                {requests.map((request) => (
                  <div key={request.id} className="rounded-xl border border-gray-200 bg-white shadow-sm p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-lg text-xs font-semibold ${getStatusColor(request.status)}`}>{request.status}</span>
                          <span className="text-sm text-japhub-gray-medium">{request.requestType.replace(/_/g, ' ')}</span>
                        </div>
                        <p className="text-sm text-japhub-black mb-1">Solicitado por: {request.requester.name}</p>
                        {request.justification && <p className="text-sm text-japhub-gray-medium">{request.justification}</p>}
                        <p className="text-xs text-japhub-gray-medium mt-2">{new Date(request.createdAt).toLocaleString('pt-BR')}</p>
                      </div>
                      {request.status === 'PENDING' && (
                        <div className="flex gap-2 flex-shrink-0">
                          <button type="button" onClick={() => toast('Aprovação será implementada em breve', { icon: 'ℹ️' })} className="rounded-xl bg-success-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-success-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-success-500 focus-visible:ring-offset-2">Aprovar</button>
                          <button type="button" onClick={() => toast('Rejeição será implementada em breve', { icon: 'ℹ️' })} className="rounded-xl bg-error-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-error-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-error-500 focus-visible:ring-offset-2">Rejeitar</button>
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
    </div>
  );
};

