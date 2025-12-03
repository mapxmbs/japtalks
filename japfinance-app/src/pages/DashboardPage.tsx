import { Link } from 'react-router-dom';
import { Wallet, Building2, TrendingUp, AlertTriangle, ArrowRight, PlusCircle, FileText } from 'lucide-react';
import { MetricCard } from '../components/ui/MetricCard';
import { Button } from '../components/ui/Button';
import { japFinanceApi } from '../services/japFinanceApi';
import { useEffect, useState, useMemo } from 'react';
import { DashboardMetrics, PaymentRequest } from '../services/types';
import { formatCurrencyBRL } from '../utils/transformers';
import toast from 'react-hot-toast';
import { useModulePermissions } from '../contexts/ModulePermissionContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { PENDING_STATUSES, COMPLETED_STATUSES, REQUEST_LIMITS } from '../utils/constants';

export const DashboardPage = () => {
  const { canViewAllRequests, canCreateRequests, canApprove, canExecutePayments, isLoading: isLoadingPermissions } = useModulePermissions();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [myRequests, setMyRequests] = useState<PaymentRequest[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);

  // Memoizar cálculos de permissões para evitar re-renders desnecessários
  const canViewAll = useMemo(() => {
    return isLoadingPermissions ? false : canViewAllRequests();
  }, [isLoadingPermissions, canViewAllRequests]);

  const isRequesterOnly = useMemo(() => {
    return !isLoadingPermissions && canCreateRequests() && !canViewAll;
  }, [isLoadingPermissions, canCreateRequests, canViewAll]);

  // Memoizar métricas do usuário ANTES de qualquer return condicional
  // Isso garante que o hook seja sempre chamado na mesma ordem
  const userMetrics = useMemo(() => {
    if (!isRequesterOnly) return null;

    const pendingCount = myRequests.filter((r) => 
      PENDING_STATUSES.includes(r.status as any)
    ).length;

    const totalAmount = myRequests.reduce((sum, r) => sum + (r.amount || 0), 0);

    return { pendingCount, totalAmount };
  }, [isRequesterOnly, myRequests]);

  // Memoizar approvedCount ANTES de qualquer return condicional
  const approvedCount = useMemo(() => {
    if (!metrics?.totalsByStatus) return 0;
    return metrics.totalsByStatus
      .filter((item) => COMPLETED_STATUSES.includes(item.status as any))
      .reduce((acc, curr) => acc + curr.count, 0);
  }, [metrics?.totalsByStatus]);

  useEffect(() => {
    // Aguardar permissões carregarem antes de decidir o que carregar
    if (isLoadingPermissions) {
      return;
    }

    const fetchMetrics = async () => {
      try {
        setIsLoading(true);
        // Se for apenas solicitante, não carregar métricas gerais
        if (isRequesterOnly) {
          setMetrics({
            totalRequests: 0,
            amounts: { gross: 0, net: 0 },
            totalsByStatus: [],
            totalsByType: [],
            overdueCount: 0,
            dueSoonCount: 0,
          });
          setIsLoading(false);
          return;
        }
        const data = await japFinanceApi.getDashboardMetrics();
        setMetrics(data);
      } catch (error: any) {
        console.error('[DashboardPage] Erro ao carregar métricas:', error);
        // Não mostrar erro se for 403 (sem permissão) ou 500 (erro do servidor)
        // Apenas logar e continuar sem métricas
        if (error?.response?.status !== 403 && error?.response?.status !== 500) {
          toast.error('Não foi possível carregar as métricas.');
        }
        // Definir métricas vazias para não quebrar a UI
        setMetrics({
          totalRequests: 0,
          amounts: { gross: 0, net: 0 },
          totalsByStatus: [],
          totalsByType: [],
          overdueCount: 0,
          dueSoonCount: 0,
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchMetrics();
  }, [isRequesterOnly, isLoadingPermissions]);

  // Carregar solicitações do usuário se for apenas solicitante
  useEffect(() => {
    // Aguardar permissões carregarem
    if (isLoadingPermissions) {
      return;
    }

    if (isRequesterOnly && canCreateRequests()) {
      const fetchMyRequests = async () => {
        try {
          setIsLoadingRequests(true);
          const response = await japFinanceApi.listRequests({
            page: 1,
            limit: REQUEST_LIMITS.DASHBOARD_REQUESTS,
            status: PENDING_STATUSES as any,
          });
          setMyRequests(response.data || []);
        } catch (error: any) {
          console.error('[DashboardPage] Erro ao carregar minhas solicitações:', error);
        } finally {
          setIsLoadingRequests(false);
        }
      };
      fetchMyRequests();
    }
  }, [isRequesterOnly, isLoadingPermissions, canCreateRequests]);

  // Aguardar permissões carregarem antes de renderizar
  if (isLoadingPermissions) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="glass-card animate-pulse bg-white/60 p-6"
            style={{
              backgroundImage:
                'linear-gradient(110deg, rgba(255,255,255,0) 0%, rgba(242, 238, 233, 0.7) 40%, rgba(255,255,255,0) 60%)',
              backgroundSize: '200% 100%',
            }}
          />
        ))}
      </div>
    );
  }

  // Dashboard simplificado para usuários que só podem criar solicitações
  if (isRequesterOnly) {
    const { pendingCount, totalAmount } = userMetrics || { pendingCount: 0, totalAmount: 0 };

    return (
      <div className="space-y-12">
        {/* Seção de Métricas do Usuário */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="mb-2 font-sans text-3xl font-bold text-japhub-black">Minhas Solicitações</h2>
              <p className="text-sm text-japhub-gray-medium">Acompanhe o status das suas solicitações de pagamento</p>
            </div>
            <Link to="/jappay/requests">
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Nova Solicitação
              </Button>
            </Link>
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <MetricCard
              title="Solicitações pendentes"
              value={pendingCount.toString()}
              caption="Aguardando aprovação ou processamento."
              icon={FileText}
              variant="warning"
            />
            <MetricCard
              title="Valor total pendente"
              value={formatCurrencyBRL(totalAmount)}
              caption="Somatório das suas solicitações em andamento."
              icon={TrendingUp}
              variant="info"
            />
            <MetricCard
              title="Total de solicitações"
              value={myRequests.length.toString()}
              caption="Todas as suas solicitações recentes."
              icon={Wallet}
              variant="neutral"
            />
          </div>
        </section>

        {/* Seção de Solicitações Recentes */}
        <section className="space-y-6">
          <div>
            <h2 className="mb-2 font-sans text-2xl font-semibold text-japhub-black">Solicitações Recentes</h2>
            <p className="text-sm text-japhub-gray-medium">Suas solicitações mais recentes em andamento</p>
          </div>
          {isLoadingRequests ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="glass-card animate-pulse bg-white/60 p-6 h-24 rounded-2xl" />
              ))}
            </div>
          ) : myRequests.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <FileText className="mx-auto h-16 w-16 text-japhub-gray-medium mb-6 opacity-50" />
              <h3 className="mb-2 font-sans text-lg font-semibold text-japhub-black">Nenhuma solicitação encontrada</h3>
              <p className="mb-6 text-sm text-japhub-gray-medium">Você ainda não possui solicitações cadastradas.</p>
              <Link to="/jappay/requests">
                <Button>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Criar Primeira Solicitação
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {myRequests.slice(0, REQUEST_LIMITS.DASHBOARD_REQUESTS).map((request) => (
                <Link
                  key={request.id}
                  to={`/jappay/requests`}
                  className="glass-card block p-6 transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <p className="mb-1 font-semibold text-lg text-japhub-black">{request.expenseType}</p>
                      <p className="text-sm text-japhub-gray-medium">
                        {request.costCenter} • {formatCurrencyBRL(request.amount || 0)}
                      </p>
                    </div>
                    <StatusBadge value={request.status} />
                  </div>
                </Link>
              ))}
              {myRequests.length > REQUEST_LIMITS.DASHBOARD_REQUESTS && (
                <Link 
                  to="/jappay/requests" 
                  className="block text-center text-sm font-medium text-japhub-gray-medium transition-colors hover:text-japhub-black"
                >
                  Ver todas as solicitações →
                </Link>
              )}
            </div>
          )}
        </section>
      </div>
    );
  }

  if (isLoading || !metrics) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="glass-card animate-pulse bg-white/60 p-6"
            style={{
              backgroundImage:
                'linear-gradient(110deg, rgba(255,255,255,0) 0%, rgba(242, 238, 233, 0.7) 40%, rgba(255,255,255,0) 60%)',
              backgroundSize: '200% 100%',
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* Seção de Métricas Principais - Agrupadas por categoria */}
      <section className="space-y-8">
        <div>
          <h2 className="mb-2 font-sans text-3xl font-bold text-japhub-black">Visão Geral</h2>
          <p className="text-sm text-japhub-gray-medium">Indicadores principais do sistema de pagamentos</p>
        </div>
        
        {/* Métricas de Volume e Valor */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-japhub-gray-medium">Volume e Valores</h3>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Solicitações totais"
              value={metrics.totalRequests.toString()}
              caption="Fluxo completo desde a solicitação ao pagamento."
              icon={Wallet}
              variant="neutral"
            />
            <MetricCard
              title="Valor bruto programado"
              value={formatCurrencyBRL(metrics.amounts.gross)}
              caption="Somatório das requisições em aprovação e pagamento."
              icon={TrendingUp}
              variant="info"
            />
            <MetricCard
              title="Pagamentos concluídos"
              value={approvedCount.toString()}
              caption="Solicitações finalizadas com comprovante."
              icon={Wallet}
              variant="success"
            />
            <MetricCard
              title="Alertas críticos"
              value={`${metrics.overdueCount}`}
              caption="Solicitações fora do SLA ou sem disponibilidade."
              icon={AlertTriangle}
              variant="danger"
            />
          </div>
        </div>
      </section>

      {/* Seção de Módulos - Melhorada com divisores visuais */}
      <section className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="mb-2 font-sans text-3xl font-bold text-japhub-black">Módulos Disponíveis</h2>
            <p className="text-sm text-japhub-gray-medium">Acesse os módulos do sistema financeiro</p>
          </div>
        </div>
        
        <div className="space-y-6">
          {/* Divisor visual */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-neutral-200"></div>
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-4 text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                Módulos do Sistema
              </span>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Link to="/jappay" className="group block transition-transform duration-300 hover:scale-[1.02]">
              <div className="glass-card h-full p-8 transition-all duration-300 hover:shadow-2xl hover:border-info-300 relative overflow-hidden">
                {/* Decoração de fundo sutil */}
                <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-japhub-gray-dark/10 blur-2xl"></div>
                
                <div className="relative flex items-start gap-6">
                  <div className="flex-shrink-0 rounded-2xl bg-japhub-gray-dark p-5 text-white shadow-lg transition-transform duration-300 group-hover:scale-110">
                    <Wallet className="h-8 w-8" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-sans text-2xl font-semibold text-japhub-black">JAPPay</h3>
                      <span className="rounded-full border border-info-200 bg-info-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-info-700">
                        Pagamentos
                      </span>
                    </div>
                    <p className="mb-6 text-sm leading-relaxed text-japhub-gray-medium">
                      Módulo de pagamentos - Solicitações, validação orçamentária, compliance e programação de pagamentos.
                    </p>
                    <Button variant="secondary" size="sm" className="group/btn">
                      Acessar módulo
                      <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-1" />
                    </Button>
                  </div>
                </div>
              </div>
            </Link>

            <Link to="/cost-centers" className="group block transition-transform duration-300 hover:scale-[1.02]">
              <div className="glass-card h-full p-8 transition-all duration-300 hover:shadow-2xl hover:border-info-300 relative overflow-hidden">
                {/* Decoração de fundo sutil */}
                <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-info-500/10 blur-2xl"></div>
                
                <div className="relative flex items-start gap-6">
                  <div className="flex-shrink-0 rounded-2xl bg-info-500 p-5 text-white shadow-lg transition-transform duration-300 group-hover:scale-110">
                    <Building2 className="h-8 w-8" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-sans text-2xl font-semibold text-japhub-black">Centro de Custo</h3>
                      <span className="rounded-full border border-info-200 bg-info-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-info-700">
                        Gestão
                      </span>
                    </div>
                    <p className="mb-6 text-sm leading-relaxed text-japhub-gray-medium">
                      Área de centro de custo por gestor - Visão do gestor por departamento, saldos e orçamentos.
                    </p>
                    <Button variant="secondary" size="sm" className="group/btn">
                      Acessar módulo
                      <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-1" />
                    </Button>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
