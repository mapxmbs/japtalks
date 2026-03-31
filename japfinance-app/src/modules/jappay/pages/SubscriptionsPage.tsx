import { useCallback, useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CreditCard,
  Plus,
  Edit,
  Trash2,
  Calendar,
  DollarSign,
  Package,
  X,
  ArrowUpDown,
  CheckCircle2,
  XCircle,
  Building2,
  Eye,
  Bell,
  Repeat,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { subscriptionApi, GroupedSubscription, Card, Subscription } from '../../../services/subscriptionApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import { playNotificationSound } from '../../../utils/notificationSound';
import { Button } from '../../../components/ui/Button';
import { MetricCard } from '../../../components/ui/MetricCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { PaymentRequestCardSkeleton } from '../../../components/requests/PaymentRequestCardSkeleton';
import { SubscriptionFormModal } from '../../../components/subscriptions/SubscriptionFormModal';
import { CardFormModal } from '../../../components/subscriptions/CardFormModal';
import { SubscriptionDetailsModal } from '../../../components/subscriptions/SubscriptionDetailsModal';
import { FilterTab } from '../../../components/ui/FilterTabs';
import clsx from 'clsx';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import {
  jappayMetricGrid4,
  jappayMetricCardClass,
  jappaySelect,
  jappayCardStack,
  jappayIconTile,
  jappayListBlock,
  jappaySecondaryBar,
  jappayPayListGroupRoot,
  jappaySurfaceCardHeader,
  jappaySurfaceBodyPadding,
  jappayNestedListRow,
} from '../jappayUi';
import { JappayPageScaffold } from '../JappayPageScaffold';

type StatusFilter = 'all' | 'active' | 'canceled';

const STATUS_TABS: FilterTab[] = [
  { id: 'all', label: 'Todas' },
  { id: 'active', label: 'Ativas', variant: 'success' },
  { id: 'canceled', label: 'Canceladas', variant: 'danger' },
];

type SortOption = 'name' | 'amount' | 'dueDay' | 'card';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'name', label: 'Nome do Serviço' },
  { value: 'amount', label: 'Valor' },
  { value: 'dueDay', label: 'Dia Vencimento' },
  { value: 'card', label: 'Cartão' },
];

export const SubscriptionsPage = () => {
  const [allGroupedSubscriptions, setAllGroupedSubscriptions] = useState<GroupedSubscription[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [showCardModal, setShowCardModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [selectedCardForSubscription, setSelectedCardForSubscription] = useState<string | null>(null);
  const [viewingSubscriptionId, setViewingSubscriptionId] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  // Abrir modal de detalhes quando vier da notificação (URL ?subscriptionId=...)
  useEffect(() => {
    const id = searchParams.get('subscriptionId');
    if (id) {
      setViewingSubscriptionId(id);
      setShowDetailsModal(true);
    }
  }, [searchParams]);

  // Filtros e busca
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [cardFilter, setCardFilter] = useState<string>('all');
  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('card');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [hasPlayedDueSoonSound, setHasPlayedDueSoonSound] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      // Processar renovações automáticas (POST dedicado; GET permanece idempotente)
      try {
        await subscriptionApi.processRenewals();
      } catch {
        // Não bloquear listagem se o processamento falhar
      }
      const [groupedData, cardsData] = await Promise.all([
        subscriptionApi.listSubscriptions(true, true) as Promise<GroupedSubscription[]>, // Incluir canceladas
        subscriptionApi.listCards(true), // Incluir inativos
      ]);
      setAllGroupedSubscriptions(groupedData);
      setCards(cardsData);
    } catch (error: any) {
      console.error(error);
      toast.error('Não foi possível carregar as assinaturas.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Tocar som quando houver assinaturas prestes a vencer (próximos 3 dias)
  useEffect(() => {
    if (hasPlayedDueSoonSound || allGroupedSubscriptions.length === 0) {
      return;
    }

    const today = new Date();
    const currentDay = today.getDate();
    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();

    const isDueSoon = (dueDay: number | null | undefined) => {
      if (!dueDay || dueDay < 1 || dueDay > 31) return false;
      let diff: number;
      if (dueDay >= currentDay) {
        diff = dueDay - currentDay;
      } else {
        diff = (daysInMonth - currentDay) + dueDay;
      }
      return diff >= 0 && diff <= 3; // hoje até 3 dias à frente
    };

    const hasAnyDueSoon = allGroupedSubscriptions.some(group =>
      group.subscriptions.some(sub =>
        sub.status === 'ACTIVE' && isDueSoon(sub.dueDay)
      ),
    );

    if (hasAnyDueSoon) {
      playNotificationSound();
      toast('Você tem assinatura(s) vencendo. Acesse Ver detalhes para renovar ou cancelar.', {
        icon: <Bell className="h-5 w-5 text-zinc-600" aria-hidden />,
        duration: 6000,
      });
      setHasPlayedDueSoonSound(true);
    }
  }, [allGroupedSubscriptions, hasPlayedDueSoonSound]);

  // Filtrar e ordenar dados
  const filteredAndSortedData = useMemo(() => {
    let filtered = [...allGroupedSubscriptions];

    // Filtrar por status
    if (statusFilter === 'active') {
      filtered = filtered.map(group => ({
        ...group,
        subscriptions: group.subscriptions.filter(s => s.status === 'ACTIVE'),
      })).filter(group => group.subscriptions.length > 0);
    } else if (statusFilter === 'canceled') {
      filtered = filtered.map(group => ({
        ...group,
        subscriptions: group.subscriptions.filter(s => s.status === 'CANCELED'),
      })).filter(group => group.subscriptions.length > 0);
    }

    // Filtrar por cartão
    if (cardFilter !== 'all') {
      filtered = filtered.filter(group => group.card.id === cardFilter);
    }

    // Filtrar por setor
    if (sectorFilter !== 'all') {
      filtered = filtered.map(group => ({
        ...group,
        subscriptions: group.subscriptions.filter(s => s.sector === sectorFilter),
      })).filter(group => group.subscriptions.length > 0);
    }

    // Filtrar por busca
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.map(group => ({
        ...group,
        subscriptions: group.subscriptions.filter(s =>
          s.serviceName.toLowerCase().includes(searchLower) ||
          s.sector?.toLowerCase().includes(searchLower) ||
          group.card.name.toLowerCase().includes(searchLower)
        ),
      })).filter(group => group.subscriptions.length > 0);
    }

    // Recalcular totais após filtros (apenas assinaturas ativas)
    filtered = filtered.map(group => ({
      ...group,
      total: group.subscriptions
        .filter(s => s.status === 'ACTIVE') // Apenas assinaturas ativas
        .reduce((sum, s) => sum + Number(s.amount), 0),
    }));

    // Ordenar
    filtered = filtered.map(group => ({
      ...group,
      subscriptions: [...group.subscriptions].sort((a, b) => {
        let comparison = 0;
        switch (sortBy) {
          case 'name':
            comparison = a.serviceName.localeCompare(b.serviceName);
            break;
          case 'amount':
            comparison = Number(a.amount) - Number(b.amount);
            break;
          case 'dueDay':
            comparison = a.dueDay - b.dueDay;
            break;
          case 'card':
            comparison = group.card.name.localeCompare(group.card.name);
            break;
        }
        return sortOrder === 'asc' ? comparison : -comparison;
      }),
    }));

    // Ordenar grupos por cartão se necessário
    if (sortBy === 'card') {
      filtered.sort((a, b) => {
        const comparison = a.card.name.localeCompare(b.card.name);
        return sortOrder === 'asc' ? comparison : -comparison;
      });
    }

    return filtered;
  }, [allGroupedSubscriptions, statusFilter, cardFilter, sectorFilter, searchTerm, sortBy, sortOrder]);

  // Setores que aparecem nas assinaturas que o usuário pode ver (restringe o dropdown ao que ele tem acesso)
  const visibleSectors = useMemo(() => {
    const sectors = new Set<string>();
    allGroupedSubscriptions.forEach((group) => {
      group.subscriptions.forEach((sub) => {
        if (sub.sector) sectors.add(sub.sector);
      });
    });
    return Array.from(sectors).sort((a, b) => a.localeCompare(b));
  }, [allGroupedSubscriptions]);

  // Estatísticas
  const stats = useMemo(() => {
    const allSubs = allGroupedSubscriptions.flatMap(g => g.subscriptions);
    const active = allSubs.filter(s => s.status === 'ACTIVE');
    const canceled = allSubs.filter(s => s.status === 'CANCELED');
    const totalMonthly = active.reduce((sum, s) => sum + Number(s.amount), 0);
    const totalYearly = totalMonthly * 12;

    return {
      total: allSubs.length,
      active: active.length,
      canceled: canceled.length,
      totalMonthly,
      totalYearly,
    };
  }, [allGroupedSubscriptions]);

  const handleCreateSubscription = () => {
    setEditingSubscription(null);
    setSelectedCardForSubscription(cardFilter !== 'all' ? cardFilter : null);
    setShowSubscriptionModal(true);
  };

  const handleEditSubscription = (subscription: Subscription) => {
    setEditingSubscription(subscription);
    setSelectedCardForSubscription(null);
    setShowSubscriptionModal(true);
  };

  const handleViewDetails = (subscription: Subscription) => {
    setViewingSubscriptionId(subscription.id);
    setShowDetailsModal(true);
  };

  const handleDeleteSubscription = async (subscription: Subscription) => {
    if (!confirm(`Tem certeza que deseja cancelar a assinatura "${subscription.serviceName}"?`)) {
      return;
    }

    try {
      await subscriptionApi.deleteSubscription(subscription.id);
      toast.success('Assinatura cancelada com sucesso!');
      fetchData();
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Erro ao cancelar assinatura.');
    }
  };

  const handleCreateCard = () => {
    setEditingCard(null);
    setShowCardModal(true);
  };

  const handleEditCard = (card: Card) => {
    setEditingCard(card);
    setShowCardModal(true);
  };

  /** Handler para excluir cartão (conectar ao botão do card quando desejar). */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- reservado para UI de exclusão de cartão
  const handleDeleteCard = async (card: Card) => {
    if (!confirm(`Tem certeza que deseja deletar o cartão "${card.name}"?`)) {
      return;
    }

    try {
      await subscriptionApi.deleteCard(card.id);
      toast.success('Cartão deletado com sucesso!');
      fetchData();
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Erro ao deletar cartão.');
    }
  };

  const handleSubscriptionSaved = () => {
    setShowSubscriptionModal(false);
    setEditingSubscription(null);
    setSelectedCardForSubscription(null);
    fetchData();
  };

  const handleCardSaved = () => {
    setShowCardModal(false);
    setEditingCard(null);
    fetchData();
  };

  const handleSort = (option: SortOption) => {
    if (sortBy === option) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(option);
      setSortOrder('asc');
    }
  };

  const activeCards = cards.filter(c => c.isActive);
  const hasActiveFilters = statusFilter !== 'all' || cardFilter !== 'all' || sectorFilter !== 'all' || searchTerm.trim() !== '';

  if (isLoading) {
    return (
      <JappayPageScaffold toolbar={<PageToolbar filters={[]} activeFilter="" onFilterChange={() => {}} />}>
        <PaymentRequestCardSkeleton count={4} />
      </JappayPageScaffold>
    );
  }

  return (
    <>
      <JappayPageScaffold
        toolbar={
          <PageToolbar
            filters={STATUS_TABS.map((tab) => ({
              id: tab.id,
              label: tab.label,
              badge: tab.id === 'all' ? stats.total : tab.id === 'active' ? stats.active : stats.canceled,
            }))}
            activeFilter={statusFilter}
            onFilterChange={(id) => setStatusFilter(id as StatusFilter)}
            onSearchChange={setSearchTerm}
            searchValue={searchTerm}
            searchPlaceholder="Buscar por nome do serviço ou cartão..."
            rightActions={
              <div className="flex min-w-0 flex-wrap items-center justify-end gap-1">
                <Button variant="outline" size="sm" onClick={handleCreateCard} className="flex shrink-0 items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  Novo Cartão
                </Button>
                <Button size="sm" onClick={handleCreateSubscription} className="flex shrink-0 items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Nova Assinatura
                </Button>
                <select
                  value={cardFilter}
                  onChange={(e) => setCardFilter(e.target.value)}
                  className={clsx(jappaySelect, 'appearance-none')}
                >
                  <option value="all">Cartões</option>
                  {activeCards.map((card) => (
                    <option key={card.id} value={card.id}>
                      {card.name} (**** {card.lastDigits})
                    </option>
                  ))}
                </select>
                <select
                  value={sectorFilter}
                  onChange={(e) => setSectorFilter(e.target.value)}
                  className={clsx(jappaySelect, 'appearance-none')}
                >
                  <option value="all">Setores</option>
                  {visibleSectors.map((sector) => (
                    <option key={sector} value={sector}>
                      {sector}
                    </option>
                  ))}
                </select>
              </div>
            }
          />
        }
        metrics={
          <section className={jappayMetricGrid4}>
            <MetricCard
              layout="compact"
              className={jappayMetricCardClass}
              title="Total Mensal"
              value={formatCurrencyBRL(stats.totalMonthly)}
              caption="Soma das assinaturas ativas"
              icon={Wallet}
            />
            <MetricCard
              layout="compact"
              className={jappayMetricCardClass}
              title="Total Anual"
              value={formatCurrencyBRL(stats.totalYearly)}
              caption="Projeção anual"
              icon={Calendar}
            />
            <MetricCard
              layout="compact"
              className={jappayMetricCardClass}
              title="Assinaturas Ativas"
              value={`${stats.active}`}
              caption="Recorrências vigentes"
              icon={Repeat}
            />
            <MetricCard
              layout="compact"
              className={jappayMetricCardClass}
              title="Total de Assinaturas"
              value={`${stats.total}`}
              caption="Ativas + canceladas"
              icon={Package}
            />
          </section>
        }
        secondaryBar={
          <div className={jappaySecondaryBar}>
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => handleSort(e.target.value as SortOption)}
                className={clsx(jappaySelect, 'appearance-none pr-8')}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} {sortBy === opt.value && (sortOrder === 'asc' ? '↑' : '↓')}
                  </option>
                ))}
              </select>
              <ArrowUpDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-japhub-gray-medium" />
            </div>
            {hasActiveFilters && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setStatusFilter('all');
                  setCardFilter('all');
                  setSectorFilter('all');
                  setSearchTerm('');
                }}
                className="flex items-center gap-1"
              >
                <X className="h-4 w-4" />
                Limpar
              </Button>
            )}
          </div>
        }
      >
      {filteredAndSortedData.length === 0 ? (
        <EmptyState
          icon={Package}
          title={hasActiveFilters ? 'Nenhuma assinatura encontrada' : 'Nenhuma assinatura cadastrada'}
          description={
            hasActiveFilters
              ? 'Tente ajustar os filtros ou criar uma nova assinatura.'
              : 'Comece criando um cartão e depois adicione suas assinaturas recorrentes.'
          }
          action={
            hasActiveFilters
              ? {
                  label: 'Limpar Filtros',
                  onClick: () => {
                    setStatusFilter('all');
                    setCardFilter('all');
                    setSectorFilter('all');
                    setSearchTerm('');
                  },
                }
              : { label: 'Criar Assinatura', onClick: handleCreateSubscription }
          }
        />
      ) : (
        <div className={jappayListBlock}>
          <div className={jappayCardStack}>
          {filteredAndSortedData.map((group) => (
            <div key={group.card.id} className={jappayPayListGroupRoot}>
              <div
                className={clsx(
                  jappaySurfaceCardHeader,
                  'flex items-center justify-between gap-2 px-3 py-2.5',
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className={jappayIconTile}>
                    <CreditCard className="h-4 w-4" strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-sans text-sm font-semibold leading-snug text-japhub-gray-dark">
                      {group.card.name}
                    </h3>
                    <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5 text-japhub-gray-medium')}>
                      **** {group.card.lastDigits}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <p className={clsx(DesignTokens.typography.bodySmall, '!text-sm', 'text-japhub-gray-medium')}>
                      Total Mensal
                    </p>
                    <p className="font-sans text-base font-semibold tabular-nums text-japhub-gray-dark">
                      {formatCurrencyBRL(Number(group.total))}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEditCard(cards.find(c => c.id === group.card.id)!)}
                    className="text-japhub-gray-medium hover:text-japhub-text"
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className={jappaySurfaceBodyPadding}>
                {group.subscriptions.length === 0 ? (
                  <div className={clsx('py-6 text-center', DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>
                    <Package className="mx-auto mb-2 h-8 w-8 opacity-40" />
                    <p>Nenhuma assinatura neste cartão</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {group.subscriptions.map((subscription) => (
                      <div
                        key={subscription.id}
                        className={clsx(
                          'flex items-center justify-between',
                          jappayNestedListRow,
                          subscription.status === 'ACTIVE'
                            ? 'border-japhub-gray-medium/25 bg-japhub-gray-light/40'
                            : 'border-red-200/90 bg-red-50/80 opacity-75 hover:border-red-300/80',
                        )}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div
                            className={clsx(
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                              subscription.status === 'ACTIVE'
                                ? 'border-japhub-gray-medium/20 bg-white'
                                : 'border-red-200 bg-red-100',
                            )}
                          >
                            {subscription.status === 'ACTIVE' ? (
                              <CheckCircle2 className="h-4 w-4 text-success-600" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-600" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="truncate font-sans text-sm font-semibold leading-snug text-japhub-gray-dark">
                                {subscription.serviceName}
                              </h4>
                              {subscription.status === 'ACTIVE' ? (
                                <span className="shrink-0 rounded-full bg-success-100 px-2 py-0.5 text-sm font-medium text-success-800">
                                  Ativa
                                </span>
                              ) : (
                                <span className="shrink-0 rounded-full bg-red-100 px-2 py-0.5 text-sm font-medium text-red-800">
                                  Cancelada
                                </span>
                              )}
                            </div>
                            <div
                              className={clsx(
                                'mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 leading-tight text-japhub-gray-medium',
                                DesignTokens.typography.bodySmall,
                              )}
                            >
                              <span className="inline-flex items-center gap-1">
                                <Building2 className="h-3 w-3 flex-shrink-0 text-japhub-gray-medium/70" />
                                {subscription.sector}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3 flex-shrink-0 text-japhub-gray-medium/70" />
                                Dia {subscription.dueDay}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <DollarSign className="h-3 w-3 flex-shrink-0 text-japhub-gray-medium/70" />
                                {formatCurrencyBRL(subscription.amount)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {subscription.status === 'ACTIVE' && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleViewDetails(subscription)}
                                className="text-japhub-gray-medium hover:text-japhub-gray-dark"
                                title="Ver detalhes"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditSubscription(subscription)}
                                className="text-japhub-gray-medium hover:text-japhub-gray-dark"
                                title="Editar"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteSubscription(subscription)}
                            className="text-japhub-gray-medium hover:text-red-600"
                            title="Cancelar assinatura"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          </div>
        </div>
      )}
      </JappayPageScaffold>

      {/* Modais */}
      {showSubscriptionModal && (
        <SubscriptionFormModal
          subscription={editingSubscription}
          cards={cards}
          selectedCardId={selectedCardForSubscription}
          onClose={() => {
            setShowSubscriptionModal(false);
            setEditingSubscription(null);
            setSelectedCardForSubscription(null);
          }}
          onSaved={handleSubscriptionSaved}
        />
      )}

      {showCardModal && (
        <CardFormModal
          card={editingCard}
          onClose={() => {
            setShowCardModal(false);
            setEditingCard(null);
          }}
          onSaved={handleCardSaved}
        />
      )}

      {showDetailsModal && viewingSubscriptionId && (
        <SubscriptionDetailsModal
          subscriptionId={viewingSubscriptionId}
          onClose={() => {
            setShowDetailsModal(false);
            setViewingSubscriptionId(null);
            // Limpar subscriptionId da URL ao fechar o modal
            const next = new URLSearchParams(searchParams);
            next.delete('subscriptionId');
            setSearchParams(next, { replace: true });
          }}
          onUpdated={fetchData}
        />
      )}
    </>
  );
};
