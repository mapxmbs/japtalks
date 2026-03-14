import { useCallback, useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CreditCard, Plus, Edit, Trash2, Calendar, DollarSign, Package, X, ArrowUpDown, CheckCircle2, XCircle, Building2, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { subscriptionApi, GroupedSubscription, Card, Subscription } from '../../../services/subscriptionApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import { playNotificationSound } from '../../../utils/notificationSound';
import { Button } from '../../../components/ui/Button';
import { SubscriptionFormModal } from '../../../components/subscriptions/SubscriptionFormModal';
import { CardFormModal } from '../../../components/subscriptions/CardFormModal';
import { SubscriptionDetailsModal } from '../../../components/subscriptions/SubscriptionDetailsModal';
import { SearchBar } from '../../../components/ui/SearchBar';
import { FilterTabs, FilterTab } from '../../../components/ui/FilterTabs';
import clsx from 'clsx';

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
        icon: '🔔',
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
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando assinaturas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-japhub-text">Gestão de Assinaturas</h1>
          <p className="text-gray-600 mt-1">Gerencie suas assinaturas recorrentes por cartão</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleCreateCard}
            className="flex items-center gap-2"
          >
            <CreditCard className="w-4 h-4" />
            Novo Cartão
          </Button>
          <Button
            onClick={handleCreateSubscription}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Nova Assinatura
          </Button>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
          <p className="text-sm text-gray-600 mb-1">Total Mensal</p>
          <p className="text-2xl font-bold text-japhub-text">{formatCurrencyBRL(stats.totalMonthly)}</p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <p className="text-sm text-gray-600 mb-1">Total Anual</p>
          <p className="text-2xl font-bold text-japhub-text">{formatCurrencyBRL(stats.totalYearly)}</p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <p className="text-sm text-gray-600 mb-1">Assinaturas Ativas</p>
          <p className="text-2xl font-bold text-green-600">{stats.active}</p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <p className="text-sm text-gray-600 mb-1">Total de Assinaturas</p>
          <p className="text-2xl font-bold text-japhub-text">{stats.total}</p>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4">
        {/* Tabs de Status */}
        <div>
          <FilterTabs
            tabs={STATUS_TABS.map(tab => ({
              ...tab,
              count: tab.id === 'all' ? stats.total : tab.id === 'active' ? stats.active : stats.canceled,
            }))}
            activeTab={statusFilter}
            onChange={(id) => setStatusFilter(id as StatusFilter)}
          />
        </div>

        {/* Busca e Filtros Adicionais */}
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Buscar por nome do serviço ou cartão..."
              onClear={() => setSearchTerm('')}
            />
          </div>
          <div className="flex items-center gap-2">
            {/* Filtro por Cartão */}
            <select
              value={cardFilter}
              onChange={(e) => setCardFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Todos os Cartões</option>
              {activeCards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.name} (**** {card.lastDigits})
                </option>
              ))}
            </select>

            {/* Filtro por Setor - apenas setores das assinaturas que o usuário pode ver */}
            <select
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Todos os Setores</option>
              {visibleSectors.map((sector) => (
                <option key={sector} value={sector}>
                  {sector}
                </option>
              ))}
            </select>

            {/* Ordenação */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => handleSort(e.target.value as SortOption)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none pr-8"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} {sortBy === opt.value && (sortOrder === 'asc' ? '↑' : '↓')}
                  </option>
                ))}
              </select>
              <ArrowUpDown className="w-4 h-4 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400" />
            </div>

            {/* Botão Limpar Filtros */}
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
                <X className="w-4 h-4" />
                Limpar
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Lista Agrupada por Cartão */}
      {filteredAndSortedData.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-8 sm:p-12 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-neutral-100 mb-6">
            <Package className="h-10 w-10 text-japhub-gray-medium opacity-50" />
          </div>
          <h3 className="mb-2 font-sans text-xl font-semibold text-japhub-text">
            {hasActiveFilters ? "Nenhuma assinatura encontrada" : "Nenhuma assinatura cadastrada"}
          </h3>
          <p className="mb-6 text-sm text-japhub-gray-medium max-w-md mx-auto">
            {hasActiveFilters ? "Tente ajustar os filtros ou criar uma nova assinatura." : "Comece criando um cartão e depois adicione suas assinaturas recorrentes."}
          </p>
          <div className="flex gap-2 justify-center">
            {hasActiveFilters ? (
              <Button variant="outline" onClick={() => {
                setStatusFilter('all');
                setCardFilter('all');
                setSectorFilter('all');
                setSearchTerm('');
              }}>
                Limpar Filtros
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={handleCreateCard}>
                  Criar Cartão
                </Button>
                <Button onClick={handleCreateSubscription}>
                  Criar Assinatura
                </Button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAndSortedData.map((group) => (
            <div
              key={group.card.id}
              className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden"
            >
              {/* Header do Cartão */}
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-100 rounded-lg p-2">
                      <CreditCard className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-japhub-text">{group.card.name}</h3>
                      <p className="text-sm text-gray-600">**** {group.card.lastDigits}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-gray-600">Total Mensal</p>
                      <p className="text-lg font-bold text-japhub-text">
                        {formatCurrencyBRL(Number(group.total))}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditCard(cards.find(c => c.id === group.card.id)!)}
                        className="text-gray-600 hover:text-japhub-text"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Lista de Assinaturas */}
              <div className="p-6">
                {group.subscriptions.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Nenhuma assinatura encontrada neste cartão</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {group.subscriptions.map((subscription) => (
                      <div
                        key={subscription.id}
                        className={clsx(
                          "flex items-center justify-between p-4 rounded-lg border transition-colors",
                          subscription.status === 'ACTIVE'
                            ? "bg-gray-50 border-gray-200 hover:border-blue-300"
                            : "bg-red-50 border-red-200 opacity-75"
                        )}
                      >
                        <div className="flex items-center gap-4 flex-1">
                          <div className={clsx(
                            "rounded-lg p-2 border",
                            subscription.status === 'ACTIVE'
                              ? "bg-white border-gray-200"
                              : "bg-red-100 border-red-200"
                          )}>
                            {subscription.status === 'ACTIVE' ? (
                              <CheckCircle2 className="w-5 h-5 text-green-600" />
                            ) : (
                              <XCircle className="w-5 h-5 text-red-600" />
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium text-japhub-text">{subscription.serviceName}</h4>
                              {subscription.status === 'ACTIVE' ? (
                                <span className="px-2 py-0.5 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                                  Ativa
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                                  Cancelada
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                              <span className="flex items-center gap-1">
                                <Building2 className="w-4 h-4" />
                                {subscription.sector}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                Dia {subscription.dueDay}
                              </span>
                              <span className="flex items-center gap-1">
                                <DollarSign className="w-4 h-4" />
                                {formatCurrencyBRL(subscription.amount)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {subscription.status === 'ACTIVE' && (
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleViewDetails(subscription)}
                                className="text-gray-600 hover:text-blue-600"
                                title="Ver detalhes"
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditSubscription(subscription)}
                                className="text-gray-600 hover:text-blue-600"
                                title="Editar"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                            </div>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteSubscription(subscription)}
                            className="text-gray-600 hover:text-red-600"
                            title="Cancelar assinatura"
                          >
                            <Trash2 className="w-4 h-4" />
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
      )}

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
    </div>
  );
};
