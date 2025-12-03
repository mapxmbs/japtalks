import React, { useState, useEffect } from 'react';
import { 
  Upload, 
  AlertTriangle, 
  FileText, 
  Settings, 
  TrendingUp,
  CheckCircle,
  XCircle,
  Clock,
  DollarSign,
  BarChart3,
  Edit
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { API_BASE_URL, getAuthHeaders } from '../utils/apiConfig';
import { ModernLoading } from '../components/ui/ModernLoading';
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
  const [activeTab, setActiveTab] = useState<'overview' | 'alerts' | 'audit' | 'policies' | 'requests' | 'upload'>('overview');
  const [alerts, setAlerts] = useState<BudgetAlert[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [policies, setPolicies] = useState<LiquidityPolicy[]>([]);
  const [requests, setRequests] = useState<GovernanceRequest[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState<LiquidityPolicy | null>(null);

  useEffect(() => {
    loadData();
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

  const handleFileUpload = async () => {
    if (!uploadFile) {
      toast.error('Selecione um arquivo');
      return;
    }

    // Validar nome do arquivo
    const filename = uploadFile.name;
    if (!filename.match(/^CC\s*-\s*.+\.(xlsx|xls)$/i)) {
      toast.error('Nome do arquivo deve seguir o formato: "CC - Nome do Setor.xlsx" (ex: "CC - Departamento Pessoal.xlsx")');
      return;
    }

    try {
      setIsLoading(true);
      const formData = new FormData();
      formData.append('file', uploadFile);
      
      // Opcional: adicionar ano do orçamento (padrão: ano atual)
      const currentYear = new Date().getFullYear();
      formData.append('budgetYear', currentYear.toString());

      const response = await axios.post(
        `${API_BASE_URL}/cost-centers/upload-spreadsheet`,
        formData,
        {
          headers: {
            ...getAuthHeaders(),
            // Não definir Content-Type - o browser define automaticamente com o boundary correto
          },
        }
      );

      if (response.data.success) {
        const { data } = response.data;
        toast.success(
          `Planilha processada com sucesso! ${data.created} criados, ${data.updated} atualizados.`,
          { duration: 5000 }
        );
        
        if (data.errors && data.errors.length > 0) {
          console.warn('Erros durante o processamento:', data.errors);
          toast.error(`${data.errors.length} erro(s) durante o processamento. Verifique o console.`, {
            duration: 6000,
          });
        }

        // Recarregar dados se estiver nas abas relevantes
        if (activeTab === 'alerts' || activeTab === 'audit') {
          await loadData();
        }

        setUploadFile(null);
      } else {
        throw new Error(response.data.message || 'Erro ao processar planilha');
      }
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error?.message || 'Erro ao fazer upload';
      toast.error(errorMessage);
      console.error('Erro no upload:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'info':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-green-100 text-green-800';
      case 'REJECTED':
        return 'bg-red-100 text-red-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading && activeTab === 'overview') {
    return <ModernLoading text="Carregando governança financeira..." />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Governança Financeira</h1>
          <p className="text-sm text-gray-600 mt-1">
            Gerencie orçamentos, alertas, políticas e auditoria
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', label: 'Visão Geral', icon: BarChart3 },
            { id: 'alerts', label: 'Alertas', icon: AlertTriangle },
            { id: 'audit', label: 'Auditoria', icon: FileText },
            { id: 'policies', label: 'Políticas', icon: Settings },
            { id: 'requests', label: 'Solicitações', icon: Clock },
            { id: 'upload', label: 'Upload', icon: Upload },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`
                  flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm
                  ${activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }
                `}
              >
                <Icon className="h-5 w-5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Alertas Ativos</p>
                  <p className="text-2xl font-bold text-gray-900 mt-2">
                    {alerts.filter(a => !a.isResolved).length}
                  </p>
                </div>
                <AlertTriangle className="h-8 w-8 text-yellow-500" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Solicitações Pendentes</p>
                  <p className="text-2xl font-bold text-gray-900 mt-2">
                    {requests.filter(r => r.status === 'PENDING').length}
                  </p>
                </div>
                <Clock className="h-8 w-8 text-blue-500" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Políticas Ativas</p>
                  <p className="text-2xl font-bold text-gray-900 mt-2">
                    {policies.filter(p => p.isActive).length}
                  </p>
                </div>
                <Settings className="h-8 w-8 text-green-500" />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'alerts' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Alertas de Orçamento</h2>
              <button
                onClick={handleCheckAlerts}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                disabled={isLoading}
              >
                Verificar Alertas
              </button>
            </div>

            {isLoading ? (
              <ModernLoading text="Carregando alertas..." />
            ) : alerts.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <p className="text-gray-600">Nenhum alerta ativo</p>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`bg-white rounded-lg shadow p-4 border-l-4 ${getSeverityColor(alert.severity)}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className={`px-2 py-1 rounded text-xs font-semibold ${getSeverityColor(alert.severity)}`}>
                            {alert.severity.toUpperCase()}
                          </span>
                          <span className="text-xs text-gray-500">
                            {alert.alertType.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-gray-900">{alert.message}</p>
                        {alert.costCenter && (
                          <p className="text-xs text-gray-600 mt-1">
                            Centro: {alert.costCenter.code}
                          </p>
                        )}
                        {alert.department && (
                          <p className="text-xs text-gray-600">
                            Departamento: {alert.department.name}
                          </p>
                        )}
                      </div>
                      {!alert.isResolved && (
                        <button
                          onClick={() => handleResolveAlert(alert.id)}
                          className="ml-4 px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                        >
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
            <h2 className="text-lg font-semibold">Logs de Auditoria</h2>
            {isLoading ? (
              <ModernLoading text="Carregando logs..." />
            ) : auditLogs.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Nenhum log de auditoria encontrado</p>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Data</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Usuário</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ação</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Recurso</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Justificativa</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(log.createdAt).toLocaleString('pt-BR')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {log.user.name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {log.action.replace(/_/g, ' ')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {log.resourceType}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {log.justification || '—'}
                        </td>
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
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Políticas de Liquidez</h2>
              <button
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 flex items-center space-x-2"
                onClick={() => {
                  setSelectedPolicy(null);
                  setIsPolicyModalOpen(true);
                }}
              >
                <Settings className="h-4 w-4" />
                <span>Nova Política</span>
              </button>
            </div>
            {isLoading ? (
              <ModernLoading text="Carregando políticas..." />
            ) : policies.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">Nenhuma política configurada</p>
                <button
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                  onClick={() => {
                    setSelectedPolicy(null);
                    setIsPolicyModalOpen(true);
                  }}
                >
                  Criar Primeira Política
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {policies.map((policy) => (
                  <div key={policy.id} className="bg-white rounded-lg shadow p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">{policy.name}</h3>
                          {policy.isActive && (
                            <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
                              Ativa
                            </span>
                          )}
                          {!policy.isActive && (
                            <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs">
                              Inativa
                            </span>
                          )}
                        </div>
                        {policy.description && (
                          <p className="text-sm text-gray-600 mb-2">{policy.description}</p>
                        )}
                        <div className="grid grid-cols-2 gap-4 mt-4">
                          {policy.minCashReserve && (
                            <div>
                              <p className="text-xs text-gray-500">Reserva Mínima</p>
                              <p className="text-sm font-semibold">
                                R$ {Number(policy.minCashReserve).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                          )}
                          {policy.maxPaymentDelay && (
                            <div>
                              <p className="text-xs text-gray-500">Atraso Máximo</p>
                              <p className="text-sm font-semibold">{policy.maxPaymentDelay} dias</p>
                            </div>
                          )}
                        </div>
                        {(policy.priorityRules || policy.autoApprovalRules) && (
                          <div className="mt-3 pt-3 border-t border-gray-200">
                            <p className="text-xs text-gray-500">
                              {policy.priorityRules && '✓ Regras de prioridade configuradas'}
                              {policy.priorityRules && policy.autoApprovalRules && ' • '}
                              {policy.autoApprovalRules && '✓ Regras de aprovação automática configuradas'}
                            </p>
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          setSelectedPolicy(policy);
                          setIsPolicyModalOpen(true);
                        }}
                        className="ml-4 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center space-x-2"
                        title="Editar política"
                      >
                        <Edit className="h-4 w-4" />
                        <span className="text-sm">Editar</span>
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
            <h2 className="text-lg font-semibold">Solicitações de Governança</h2>
            {isLoading ? (
              <ModernLoading text="Carregando solicitações..." />
            ) : requests.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Nenhuma solicitação pendente</p>
              </div>
            ) : (
              <div className="space-y-3">
                {requests.map((request) => (
                  <div key={request.id} className="bg-white rounded-lg shadow p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(request.status)}`}>
                            {request.status}
                          </span>
                          <span className="text-sm text-gray-600">
                            {request.requestType.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-sm text-gray-900 mb-1">
                          Solicitado por: {request.requester.name}
                        </p>
                        {request.justification && (
                          <p className="text-sm text-gray-600">{request.justification}</p>
                        )}
                        <p className="text-xs text-gray-500 mt-2">
                          {new Date(request.createdAt).toLocaleString('pt-BR')}
                        </p>
                      </div>
                      {request.status === 'PENDING' && (
                        <div className="flex space-x-2 ml-4">
                          <button
                            onClick={() => toast('Aprovação será implementada em breve', { icon: 'ℹ️' })}
                            className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                          >
                            Aprovar
                          </button>
                          <button
                            onClick={() => toast('Rejeição será implementada em breve', { icon: 'ℹ️' })}
                            className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                          >
                            Rejeitar
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'upload' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Upload de Planilha de Centros de Custo</h2>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Selecionar arquivo (CSV ou XLSX)
                  </label>
                  <input
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                  />
                </div>
                <button
                  onClick={handleFileUpload}
                  disabled={!uploadFile || isLoading}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? 'Enviando...' : 'Fazer Upload'}
                </button>
                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800 mb-2">
                    <strong>Formato esperado:</strong>
                  </p>
                  <ul className="text-sm text-blue-800 list-disc list-inside space-y-1">
                    <li><strong>Nome do arquivo:</strong> "CC - Nome do Setor.xlsx" (ex: "CC - Departamento Pessoal.xlsx")</li>
                    <li><strong>Colunas obrigatórias:</strong> Item, Janeiro, Fevereiro, Março, Abril, Maio, Junho, Julho, Agosto, Setembro, Outubro, Novembro, Dezembro, Total Anual</li>
                    <li><strong>Última linha:</strong> Deve conter "Total mensal" (será ignorada no processamento)</li>
                    <li>Cada linha de "Item" será criada como um centro de custo no setor indicado no nome do arquivo</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal de Política de Liquidez */}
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

