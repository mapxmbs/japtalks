import { useEffect, useState } from 'react';
import { X, Package, Calendar, DollarSign, CreditCard, Building2, FileText, Globe, RefreshCw, Paperclip } from 'lucide-react';
import toast from 'react-hot-toast';
import { subscriptionApi, Subscription, Card, CreateSubscriptionInput, UpdateSubscriptionInput, ALLOWED_SECTORS } from '../../services/subscriptionApi';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';
import { CurrencyInput } from '../ui/CurrencyInput';

interface SubscriptionFormModalProps {
  subscription?: Subscription | null;
  cards: Card[];
  selectedCardId?: string | null;
  onClose: () => void;
  onSaved: () => void;
}

export const SubscriptionFormModal = ({
  subscription,
  cards,
  selectedCardId,
  onClose,
  onSaved,
}: SubscriptionFormModalProps) => {
  const [serviceName, setServiceName] = useState('');
  const [amount, setAmount] = useState<number | undefined>(undefined);
  const [amountUSD, setAmountUSD] = useState<number | undefined>(undefined);
  const [exchangeRate, setExchangeRate] = useState<number | undefined>(undefined);
  const [startDate, setStartDate] = useState('');
  const [purpose, setPurpose] = useState('');
  const [dueDay, setDueDay] = useState('');
  const [cardId, setCardId] = useState('');
  const [sector, setSector] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUSD, setIsUSD] = useState(false);
  const [exchangeRateLoading, setExchangeRateLoading] = useState(false);
  const [exchangeRateFetchedAt, setExchangeRateFetchedAt] = useState<string | null>(null);
  const [comprovanteFile, setComprovanteFile] = useState<File | null>(null);

  useEffect(() => {
    if (subscription) {
      setServiceName(subscription.serviceName);
      setAmount(Number(subscription.amount));
      setAmountUSD(subscription.amountUSD ? Number(subscription.amountUSD) : undefined);
      setExchangeRate(subscription.exchangeRate ? Number(subscription.exchangeRate) : undefined);
      setStartDate(subscription.startDate ? subscription.startDate.split('T')[0] : '');
      setPurpose(subscription.purpose || '');
      setDueDay(subscription.dueDay.toString());
      setCardId(subscription.cardId);
      setSector(subscription.sector || 'Financeiro');
      setIsUSD(!!subscription.amountUSD);
    } else if (selectedCardId) {
      setCardId(selectedCardId);
      setSector('Financeiro'); // Valor padrão
      setStartDate(new Date().toISOString().split('T')[0]); // Data de hoje como padrão
    } else if (cards.length > 0) {
      setCardId(cards[0].id);
      setSector('Financeiro'); // Valor padrão
      setStartDate(new Date().toISOString().split('T')[0]); // Data de hoje como padrão
    }
  }, [subscription, selectedCardId, cards]);

  // Buscar cotação do dólar quando marcar como USD (uma vez)
  const fetchExchangeRate = async () => {
    if (!isUSD) return;
    try {
      setExchangeRateLoading(true);
      const data = await subscriptionApi.getExchangeRate();
      setExchangeRate(data.rate);
      setExchangeRateFetchedAt(data.date);
      if (amountUSD !== undefined && amountUSD > 0 && amount === undefined) {
        setAmount(Number((amountUSD * data.rate).toFixed(2)));
      }
    } catch (e) {
      console.error(e);
      toast.error('Não foi possível buscar a cotação do dólar. Preencha manualmente.');
    } finally {
      setExchangeRateLoading(false);
    }
  };

  useEffect(() => {
    if (isUSD && !exchangeRate && !exchangeRateLoading) {
      fetchExchangeRate();
    }
  }, [isUSD]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!serviceName.trim()) {
      toast.error('Nome do serviço é obrigatório');
      return;
    }

    if (isUSD) {
      if (amountUSD === undefined || amountUSD <= 0) {
        toast.error('Valor em dólar deve ser maior que zero');
        return;
      }
      if (!exchangeRate || exchangeRate <= 0) {
        toast.error('Informe a cotação do dólar');
        return;
      }
    } else {
      if (amount === undefined || amount <= 0) {
        toast.error('Valor mensal deve ser maior que zero');
        return;
      }
    }

    if (!dueDay || parseInt(dueDay) < 1 || parseInt(dueDay) > 31) {
      toast.error('Dia do vencimento deve estar entre 1 e 31');
      return;
    }

    if (!cardId) {
      toast.error('Selecione um cartão');
      return;
    }

    if (!sector || !ALLOWED_SECTORS.includes(sector as any)) {
      toast.error('Selecione um setor válido');
      return;
    }

    try {
      setIsSubmitting(true);

      const amountBRL = isUSD && amountUSD != null && exchangeRate ? Number((amountUSD * exchangeRate).toFixed(2)) : amount!;
      const baseData = {
        serviceName: serviceName.trim(),
        amount: amountBRL,
        dueDay: parseInt(dueDay),
        cardId,
        sector,
      };

      if (subscription) {
        // Converter startDate de formato HTML (YYYY-MM-DD) para ISO datetime se fornecido
        let formattedStartDate: string | null = null;
        if (startDate) {
          const dateObj = new Date(startDate);
          if (!isNaN(dateObj.getTime())) {
            formattedStartDate = dateObj.toISOString();
          }
        }

        const data: UpdateSubscriptionInput = {
          ...baseData,
          amountUSD: isUSD && amountUSD != null ? amountUSD : null,
          exchangeRate: isUSD && exchangeRate ? exchangeRate : null,
          startDate: formattedStartDate,
          purpose: purpose.trim() || null,
        };
        await subscriptionApi.updateSubscription(subscription.id, data);
        toast.success('Assinatura atualizada com sucesso!');
      } else {
        // Converter startDate de formato HTML (YYYY-MM-DD) para ISO datetime se fornecido
        let formattedStartDate: string | undefined = undefined;
        if (startDate) {
          const dateObj = new Date(startDate);
          if (!isNaN(dateObj.getTime())) {
            formattedStartDate = dateObj.toISOString();
          }
        }

        if (comprovanteFile) {
          const formData = new FormData();
          formData.append('serviceName', serviceName.trim());
          formData.append('amount', String(amountBRL));
          formData.append('dueDay', dueDay);
          formData.append('cardId', cardId);
          formData.append('sector', sector);
          if (isUSD && amountUSD != null) formData.append('amountUSD', String(amountUSD));
          if (isUSD && exchangeRate != null) formData.append('exchangeRate', String(exchangeRate));
          if (formattedStartDate) formData.append('startDate', formattedStartDate);
          if (purpose.trim()) formData.append('purpose', purpose.trim());
          formData.append('comprovante', comprovanteFile);
          await subscriptionApi.createSubscription(formData);
        } else {
          const data: CreateSubscriptionInput = {
            ...baseData,
            amountUSD: isUSD && amountUSD != null ? amountUSD : undefined,
            exchangeRate: isUSD && exchangeRate ? exchangeRate : undefined,
            startDate: formattedStartDate,
            purpose: purpose.trim() || undefined,
          };
          await subscriptionApi.createSubscription(data);
        }
        toast.success('Assinatura criada com sucesso!');
      }

      onSaved();
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Erro ao salvar assinatura.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeCards = cards.filter(card => card.isActive);

  return (
    <OverlayModal
      isOpen={true}
      onClose={onClose}
      title={subscription ? 'Editar Assinatura' : 'Nova Assinatura'}
      description="Preencha os dados da assinatura recorrente"
      size="md"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="subscription-form"
            disabled={isSubmitting || activeCards.length === 0}
            isLoading={isSubmitting}
          >
            {subscription ? 'Atualizar' : 'Criar'}
          </Button>
        </>
      }
    >
      <form id="subscription-form" onSubmit={handleSubmit} className="space-y-4">
          {/* Nome do Serviço */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-2">
              <Package className="w-4 h-4 inline mr-1" />
              Nome do Serviço
            </label>
            <input
              type="text"
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              placeholder="Ex: Cursor AI, Spotify, Netflix"
              className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus:border-transparent"
              required
            />
          </div>

          {/* Checkbox para assinatura em dólar (define se mostra Valor Mensal ou Valor em Dólar) */}
          <div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isUSD}
                onChange={(e) => {
                  setIsUSD(e.target.checked);
                  if (!e.target.checked) {
                    setAmountUSD(undefined);
                    setExchangeRate(undefined);
                  } else {
                    setAmount(undefined);
                  }
                }}
                className="w-4 h-4 text-blue-600 border-zinc-300 rounded focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
              />
              <Globe className="w-4 h-4 text-zinc-600" />
              <span className="text-sm font-medium text-zinc-700">Assinatura em dólar ou empresa estrangeira</span>
            </label>
          </div>

          {/* Valor Mensal (apenas quando NÃO for em dólar) */}
          {!isUSD && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-2">
                <DollarSign className="w-4 h-4 inline mr-1" />
                Valor Mensal
              </label>
              <CurrencyInput
                value={amount}
                onChange={setAmount}
                placeholder="0,00"
                className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus:border-transparent"
                required={!isUSD}
                min={0.01}
              />
              <p className="text-xs text-zinc-500 mt-1">
                Valor mensal da assinatura em reais
              </p>
            </div>
          )}

          {/* Valor em Dólar + Cotação (apenas quando for assinatura em dólar) */}
          {isUSD && (
            <>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  <DollarSign className="w-4 h-4 inline mr-1" />
                  Valor em Dólar (USD)
                </label>
                <CurrencyInput
                  value={amountUSD}
                  onChange={setAmountUSD}
                  placeholder="0,00"
                  className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus:border-transparent"
                  min={0.01}
                />
                <p className="text-xs text-zinc-500 mt-1">
                  Valor mensal da assinatura em dólares
                </p>
              </div>

              {/* Cotação do Dólar (tempo real via DolarApi) */}
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">
                  <DollarSign className="w-4 h-4 inline mr-1" />
                  Cotação do Dólar (USD → BRL)
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.0001"
                    min="0"
                    value={exchangeRate || ''}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value);
                      setExchangeRate(isNaN(value) ? undefined : value);
                    }}
                    placeholder="Ex: 5.2345"
                    className="flex-1 px-4 py-2 border border-zinc-300 rounded-lg focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus:border-transparent"
                  />
                  <button
                    type="button"
                    onClick={fetchExchangeRate}
                    disabled={exchangeRateLoading}
                    className="px-3 py-2 rounded-lg border border-zinc-300 bg-zinc-50 hover:bg-zinc-100 disabled:opacity-50 flex items-center gap-1 text-sm"
                    title="Atualizar cotação em tempo real"
                  >
                    <RefreshCw className={`w-4 h-4 ${exchangeRateLoading ? 'animate-spin' : ''}`} />
                    {exchangeRateLoading ? '...' : 'Atualizar'}
                  </button>
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  {exchangeRateFetchedAt
                    ? `Cotação em tempo real (atualizada em ${new Date(exchangeRateFetchedAt).toLocaleString('pt-BR')}). Você pode editar manualmente.`
                    : 'Cotação do dólar (preenchida automaticamente ou atualize).'}
                </p>
              </div>
            </>
          )}

          {/* Data de Início */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-2">
              <Calendar className="w-4 h-4 inline mr-1" />
              Data de Início
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus:border-transparent"
            />
            <p className="text-xs text-zinc-500 mt-1">
              Data em que a assinatura foi iniciada
            </p>
          </div>

          {/* Propósito */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-2">
              <FileText className="w-4 h-4 inline mr-1" />
              Propósito da Assinatura
            </label>
            <textarea
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Descreva o propósito e uso desta assinatura..."
              rows={3}
              className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus:border-transparent resize-none"
            />
            <p className="text-xs text-zinc-500 mt-1">
              Detalhe o propósito e como esta assinatura será utilizada
            </p>
          </div>

          {/* Dia do Vencimento */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-2">
              <Calendar className="w-4 h-4 inline mr-1" />
              Dia do Vencimento
            </label>
            <input
              type="number"
              min="1"
              max="31"
              value={dueDay}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '').slice(0, 2);
                if (value === '' || (parseInt(value) >= 1 && parseInt(value) <= 31)) {
                  setDueDay(value);
                }
              }}
              placeholder="1-31"
              className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus:border-transparent"
              required
            />
            <p className="text-xs text-zinc-500 mt-1">
              Dia do mês em que a cobrança é feita (1 a 31)
            </p>
          </div>

          {/* Setor */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-2">
              <Building2 className="w-4 h-4 inline mr-1" />
              Setor
            </label>
            <select
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus:border-transparent"
              required
            >
              <option value="">Selecione um setor</option>
              {ALLOWED_SECTORS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <p className="text-xs text-zinc-500 mt-1">
              Setor responsável por esta assinatura
            </p>
          </div>

          {/* Comprovante (apenas na criação) */}
          {!subscription && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-2">
                <Paperclip className="w-4 h-4 inline mr-1" />
                Comprovante (opcional)
              </label>
              <input
                type="file"
                accept=".pdf,image/*,.doc,.docx,.xls,.xlsx"
                onChange={(e) => setComprovanteFile(e.target.files?.[0] ?? null)}
                className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus:border-transparent text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              <p className="text-xs text-zinc-500 mt-1">
                PDF, imagem ou documento (máx. 10 MB). Comprovante da assinatura/contrato.
              </p>
              {comprovanteFile && (
                <p className="text-xs text-green-600 mt-1">
                  Arquivo selecionado: {comprovanteFile.name}
                </p>
              )}
            </div>
          )}

          {/* Cartão */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-2">
              <CreditCard className="w-4 h-4 inline mr-1" />
              Cartão
            </label>
            {activeCards.length === 0 ? (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  Nenhum cartão ativo. Crie um cartão primeiro.
                </p>
              </div>
            ) : (
              <select
                value={cardId}
                onChange={(e) => setCardId(e.target.value)}
                className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus:border-transparent"
                required
              >
                <option value="">Selecione um cartão</option>
                {activeCards.map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.name} (**** {card.lastDigits})
                  </option>
                ))}
              </select>
            )}
          </div>

      </form>
    </OverlayModal>
  );
};
