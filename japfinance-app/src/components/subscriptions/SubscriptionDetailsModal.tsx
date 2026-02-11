import { useEffect, useState, useMemo, useRef } from 'react';
import { X, Package, Calendar, DollarSign, CreditCard, Building2, User, FileText, Globe, TrendingUp, Clock, CheckCircle2, XCircle, PlusCircle, FileCheck, Download, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { subscriptionApi, Subscription, SubscriptionRenewal } from '../../services/subscriptionApi';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';
import { formatCurrencyBRL } from '../../utils/transformers';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface SubscriptionDetailsModalProps {
  subscriptionId: string;
  onClose: () => void;
}

export const SubscriptionDetailsModal = ({
  subscriptionId,
  onClose,
}: SubscriptionDetailsModalProps) => {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [liveRate, setLiveRate] = useState<{ rate: number; date: string; source: string } | null>(null);
  const [liveRateLoading, setLiveRateLoading] = useState(false);
  const [renewalSubmitting, setRenewalSubmitting] = useState(false);
  const [uploadingReceiptRenewalId, setUploadingReceiptRenewalId] = useState<string | null>(null);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [deletingFileId, setDeletingFileId] = useState<string | null>(null);
  const receiptInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const loadDetails = async () => {
    try {
      setIsLoading(true);
      const details = await subscriptionApi.getSubscriptionDetails(subscriptionId);
      setSubscription(details);
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.message || 'Erro ao carregar detalhes da assinatura.');
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [subscriptionId, onClose]);

  const handleRegisterRenewal = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const renewalDate = formData.get('renewalDate') as string;
    const amount = formData.get('amount') as string;
    if (!renewalDate || !amount) {
      toast.error('Preencha data e valor da renovação.');
      return;
    }
    const fd = new FormData();
    fd.append('renewalDate', renewalDate);
    fd.append('amount', amount);
    const amountUSD = formData.get('amountUSD') as string;
    const exchangeRate = formData.get('exchangeRate') as string;
    if (amountUSD?.trim()) fd.append('amountUSD', amountUSD.trim());
    if (exchangeRate?.trim()) fd.append('exchangeRate', exchangeRate.trim());
    const receipt = formData.get('receipt') as File | null;
    if (receipt && receipt.size > 0) fd.append('receipt', receipt);
    setRenewalSubmitting(true);
    try {
      await subscriptionApi.recordRenewal(subscriptionId, fd);
      toast.success('Renovação registrada com sucesso.');
      form.reset();
      await loadDetails();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Erro ao registrar renovação.');
    } finally {
      setRenewalSubmitting(false);
    }
  };

  const handleUploadReceipt = async (renewalId: string, file: File | null) => {
    if (!file || file.size === 0) {
      toast.error('Selecione um arquivo.');
      return;
    }
    setUploadingReceiptRenewalId(renewalId);
    try {
      await subscriptionApi.uploadRenewalReceipt(renewalId, file);
      toast.success('Comprovante anexado.');
      if (receiptInputRefs.current[renewalId]) receiptInputRefs.current[renewalId]!.value = '';
      await loadDetails();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Erro ao anexar comprovante.');
    } finally {
      setUploadingReceiptRenewalId(null);
    }
  };

  const handleDownloadReceipt = async (fileId: string, originalName: string) => {
    if (downloadingFileId) return;
    setDownloadingFileId(fileId);
    try {
      const blob = await subscriptionApi.downloadFile(fileId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = originalName || 'comprovante';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      toast.error(err.message || 'Erro ao baixar arquivo.');
    } finally {
      setDownloadingFileId(null);
    }
  };

  const handleDeleteReceipt = async (fileId: string, originalName: string) => {
    if (deletingFileId) return;
    if (!window.confirm(`Excluir o comprovante "${originalName}"?\n\nEsta ação não pode ser desfeita.`)) return;
    setDeletingFileId(fileId);
    try {
      await subscriptionApi.deleteFile(fileId);
      toast.success('Comprovante excluído.');
      await loadDetails();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Erro ao excluir comprovante.');
    } finally {
      setDeletingFileId(null);
    }
  };

  // Cotação em tempo real (DolarApi via backend) para assinaturas em dólar
  useEffect(() => {
    if (!subscription?.amountUSD && !subscription?.exchangeRate) return;
    let cancelled = false;
    const load = async () => {
      setLiveRateLoading(true);
      try {
        const data = await subscriptionApi.getExchangeRate();
        if (!cancelled) setLiveRate({ rate: data.rate, date: data.date, source: data.source });
      } catch {
        if (!cancelled) setLiveRate(null);
      } finally {
        if (!cancelled) setLiveRateLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [subscription?.id, subscription?.amountUSD, subscription?.exchangeRate]);

  // Preparar dados para gráfico de cotação (histórico + ponto em tempo real)
  const exchangeRateData = subscription?.exchangeRateHistory || [];
  const hasExchangeRateHistory = exchangeRateData.length > 0;

  const exchangeRateChartData = useMemo(() => {
    const base: { date: string; dateISO: string; cotacao: number; source: string }[] = exchangeRateData
      .map((rate) => ({
        date: format(parseISO(rate.date), 'dd/MM/yyyy', { locale: ptBR }),
        dateISO: rate.date,
        cotacao: Number(rate.exchangeRate),
        source: rate.source || 'Manual',
      }))
      .sort((a, b) => new Date(a.dateISO).getTime() - new Date(b.dateISO).getTime());

    if (liveRate) {
      const now = new Date().toISOString();
      base.push({
        date: 'Hoje (tempo real)',
        dateISO: now,
        cotacao: liveRate.rate,
        source: liveRate.source === 'dolarapi' ? 'DolarApi' : liveRate.source,
      });
      base.sort((a, b) => new Date(a.dateISO).getTime() - new Date(b.dateISO).getTime());
    }
    return base;
  }, [exchangeRateData, liveRate]);

  const showExchangeRateChart = exchangeRateChartData.length > 0;

  // Dados formatados para gráfico de renovações
  const renewalsChartData = useMemo(() => {
    if (!subscription?.renewals || subscription.renewals.length === 0) return [];
    
    return subscription.renewals
      .map((renewal) => ({
        date: format(parseISO(renewal.renewalDate), 'dd/MM/yyyy', { locale: ptBR }),
        dateISO: renewal.renewalDate,
        valorBRL: Number(renewal.amount),
        valorUSD: renewal.amountUSD ? Number(renewal.amountUSD) : null,
        cotacao: renewal.exchangeRate ? Number(renewal.exchangeRate) : null,
      }))
      .sort((a, b) => new Date(a.dateISO).getTime() - new Date(b.dateISO).getTime());
  }, [subscription?.renewals]);

  if (isLoading) {
    return (
      <OverlayModal
        isOpen={true}
        onClose={onClose}
        title="Detalhes da Assinatura"
        size="lg"
        footer={
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
        }
      >
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </OverlayModal>
    );
  }

  if (!subscription) {
    return null;
  }

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const formatDateTime = (dateString: string | null | undefined) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <OverlayModal
      isOpen={true}
      onClose={onClose}
      title="Detalhes da Assinatura"
      size="lg"
      footer={
        <Button variant="outline" onClick={onClose}>
          Fechar
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Informações Principais */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Package className="w-4 h-4 text-gray-600" />
              <span className="text-sm font-medium text-gray-600">Serviço</span>
            </div>
            <p className="text-lg font-semibold text-gray-900">{subscription.serviceName}</p>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Building2 className="w-4 h-4 text-gray-600" />
              <span className="text-sm font-medium text-gray-600">Setor</span>
            </div>
            <p className="text-lg font-semibold text-gray-900">{subscription.sector}</p>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="w-4 h-4 text-gray-600" />
              <span className="text-sm font-medium text-gray-600">Valor Mensal (BRL)</span>
            </div>
            <p className="text-lg font-semibold text-gray-900">{formatCurrencyBRL(subscription.amount)}</p>
          </div>

          {subscription.amountUSD && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Globe className="w-4 h-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-600">Valor Mensal (USD)</span>
              </div>
              <p className="text-lg font-semibold text-gray-900">
                ${Number(subscription.amountUSD).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          )}

          {subscription.exchangeRate && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-600">Cotação USD/BRL</span>
              </div>
              <p className="text-lg font-semibold text-gray-900">
                {Number(subscription.exchangeRate).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}
              </p>
            </div>
          )}

          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4 text-gray-600" />
              <span className="text-sm font-medium text-gray-600">Dia de Vencimento</span>
            </div>
            <p className="text-lg font-semibold text-gray-900">Dia {subscription.dueDay}</p>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              {subscription.status === 'ACTIVE' ? (
                <CheckCircle2 className="w-4 h-4 text-green-600" />
              ) : (
                <XCircle className="w-4 h-4 text-red-600" />
              )}
              <span className="text-sm font-medium text-gray-600">Status</span>
            </div>
            <p className={`text-lg font-semibold ${subscription.status === 'ACTIVE' ? 'text-green-600' : 'text-red-600'}`}>
              {subscription.status === 'ACTIVE' ? 'Ativa' : 'Cancelada'}
            </p>
          </div>
        </div>

        {/* Informações Adicionais */}
        <div className="border-t pt-4 space-y-3">
          {subscription.user && (
            <div className="flex items-start gap-3">
              <User className="w-5 h-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-600">Criado por</p>
                <p className="text-sm text-gray-900">{subscription.user.name}</p>
                <p className="text-xs text-gray-500">{subscription.user.email}</p>
              </div>
            </div>
          )}

          {subscription.responsibleName && (
            <div className="flex items-start gap-3">
              <User className="w-5 h-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-600">Responsável pela Assinatura</p>
                <p className="text-sm text-gray-900">{subscription.responsibleName}</p>
              </div>
            </div>
          )}

          {subscription.startDate && (
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-600">Data de Início</p>
                <p className="text-sm text-gray-900">{formatDate(subscription.startDate)}</p>
              </div>
            </div>
          )}

          {subscription.endDate && (
            <div className="flex items-start gap-3">
              <XCircle className="w-5 h-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-600">Data Final</p>
                <p className="text-sm text-gray-900">{formatDate(subscription.endDate)}</p>
              </div>
            </div>
          )}

          {subscription.canceledAt && (
            <div className="flex items-start gap-3">
              <XCircle className="w-5 h-5 text-red-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-600">Cancelada em</p>
                <p className="text-sm text-gray-900">{formatDateTime(subscription.canceledAt)}</p>
              </div>
            </div>
          )}

          {subscription.purpose && (
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-gray-400 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-600 mb-1">Propósito</p>
                <p className="text-sm text-gray-900 whitespace-pre-wrap">{subscription.purpose}</p>
              </div>
            </div>
          )}

          {subscription.card && (
            <div className="flex items-start gap-3">
              <CreditCard className="w-5 h-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-600">Cartão</p>
                <p className="text-sm text-gray-900">{subscription.card.name} (**** {subscription.card.lastDigits})</p>
              </div>
            </div>
          )}

          {subscription.creationProof && (
            <div className="flex items-start gap-3">
              <FileCheck className="w-5 h-5 text-gray-400 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-600 mb-1">Comprovante de criação</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm text-gray-900">{subscription.creationProof.originalName}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={downloadingFileId === subscription.creationProof.id}
                    onClick={() => handleDownloadReceipt(subscription.creationProof!.id, subscription.creationProof!.originalName)}
                  >
                    {downloadingFileId === subscription.creationProof.id ? (
                      <span className="animate-spin">...</span>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5 mr-1" />
                        Baixar
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Registrar Renovação + Histórico de Renovações */}
        <div className="border-t pt-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-green-600" />
            Renovações e Comprovantes
          </h3>

          {/* Form: Registrar nova renovação (com opcional comprovante) */}
          <form onSubmit={handleRegisterRenewal} className="mb-6 p-4 bg-green-50/50 border border-green-200 rounded-lg space-y-3">
            <p className="text-sm font-medium text-gray-700">Registrar nova renovação</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Data da renovação *</label>
                <input
                  type="date"
                  name="renewalDate"
                  required
                  className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Valor (BRL) *</label>
                <input
                  type="number"
                  name="amount"
                  required
                  step="0.01"
                  min="0"
                  placeholder="0,00"
                  className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Valor (USD)</label>
                <input
                  type="number"
                  name="amountUSD"
                  step="0.01"
                  min="0"
                  placeholder="Opcional"
                  className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Cotação USD/BRL</label>
                <input
                  type="number"
                  name="exchangeRate"
                  step="0.0001"
                  min="0"
                  placeholder="Opcional"
                  className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[180px]">
                <label className="block text-xs font-medium text-gray-500 mb-1">Comprovante de pagamento (opcional)</label>
                <input
                  type="file"
                  name="receipt"
                  accept=".pdf,.jpg,.jpeg,.png,.gif,.webp"
                  className="w-full text-sm text-gray-600 file:mr-2 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-green-100 file:text-green-800"
                />
              </div>
              <Button type="submit" disabled={renewalSubmitting}>
                {renewalSubmitting ? 'Registrando...' : 'Registrar renovação'}
              </Button>
            </div>
          </form>

          {subscription.renewals && subscription.renewals.length > 0 && (
            <>
              {/* Gráfico de Barras para Renovações */}
              {renewalsChartData.length > 0 && (
                <div className="mb-4 bg-gray-50 p-4 rounded-lg">
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={renewalsChartData} margin={{ top: 5, right: 20, left: 10, bottom: 60 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis 
                        dataKey="date" 
                        stroke="#6b7280"
                        style={{ fontSize: '12px' }}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis 
                        stroke="#6b7280"
                        style={{ fontSize: '12px' }}
                        label={{ value: 'Valor (R$)', angle: -90, position: 'insideLeft', style: { fontSize: '12px' } }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgba(255, 255, 255, 0.95)',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px',
                          padding: '8px',
                        }}
                        formatter={(value: number) => formatCurrencyBRL(value)}
                      />
                      <Legend />
                      <Bar 
                        dataKey="valorBRL" 
                        fill="#10b981" 
                        name="Valor Pago (BRL)"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              
              {/* Lista de Renovações com comprovantes */}
              <div className="space-y-3 max-h-[420px] overflow-y-auto">
                <p className="text-sm font-medium text-gray-600">Comprovantes passados (por renovação)</p>
                {subscription.renewals.map((renewal: SubscriptionRenewal) => (
                  <div key={renewal.id} className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {formatDate(renewal.renewalDate)}
                        </p>
                        <p className="text-sm text-gray-600">
                          {formatCurrencyBRL(renewal.amount)}
                          {renewal.amountUSD && (
                            <span className="ml-2">
                              (${Number(renewal.amountUSD).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                            </span>
                          )}
                        </p>
                        {renewal.exchangeRate && (
                          <p className="text-xs text-gray-500">
                            Cotação: {Number(renewal.exchangeRate).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}
                          </p>
                        )}
                      </div>
                    </div>
                    {/* Comprovantes desta renovação */}
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      {renewal.files && renewal.files.length > 0 ? (
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-gray-500 flex items-center gap-1">
                            <FileCheck className="w-3.5 h-3.5" />
                            Comprovante(s)
                          </p>
                          <ul className="space-y-1">
                            {renewal.files.map((file) => (
                              <li key={file.id} className="flex items-center gap-2 text-sm">
                                <span className="text-gray-700 truncate flex-1">{file.originalName}</span>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadReceipt(file.id, file.originalName)}
                                  disabled={downloadingFileId === file.id || deletingFileId === file.id}
                                  className="inline-flex items-center gap-1 text-green-600 hover:text-green-800 font-medium disabled:opacity-50"
                                >
                                  {downloadingFileId === file.id ? (
                                    'Baixando...'
                                  ) : (
                                    <>
                                      <Download className="w-4 h-4" />
                                      Baixar
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteReceipt(file.id, file.originalName)}
                                  disabled={deletingFileId === file.id || downloadingFileId === file.id}
                                  className="inline-flex items-center gap-1 text-red-600 hover:text-red-800 font-medium disabled:opacity-50"
                                  title="Excluir comprovante"
                                >
                                  {deletingFileId === file.id ? (
                                    'Excluindo...'
                                  ) : (
                                    <>
                                      <Trash2 className="w-4 h-4" />
                                      Excluir
                                    </>
                                  )}
                                </button>
                              </li>
                            ))}
                          </ul>
                          <div className="flex items-center gap-2 pt-1">
                            <input
                              type="file"
                              ref={(el) => { receiptInputRefs.current[renewal.id] = el; }}
                              accept=".pdf,.jpg,.jpeg,.png,.gif,.webp"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleUploadReceipt(renewal.id, f);
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => receiptInputRefs.current[renewal.id]?.click()}
                              disabled={uploadingReceiptRenewalId === renewal.id}
                              className="inline-flex items-center gap-1 text-sm text-green-600 hover:text-green-800 font-medium disabled:opacity-50"
                            >
                              <PlusCircle className="w-4 h-4" />
                              {uploadingReceiptRenewalId === renewal.id ? 'Enviando...' : 'Adicionar outro comprovante'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <input
                            type="file"
                            ref={(el) => { receiptInputRefs.current[renewal.id] = el; }}
                            accept=".pdf,.jpg,.jpeg,.png,.gif,.webp"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleUploadReceipt(renewal.id, f);
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => receiptInputRefs.current[renewal.id]?.click()}
                            disabled={uploadingReceiptRenewalId === renewal.id}
                            className="inline-flex items-center gap-1.5 text-sm text-green-600 hover:text-green-800 font-medium disabled:opacity-50"
                          >
                            <PlusCircle className="w-4 h-4" />
                            {uploadingReceiptRenewalId === renewal.id ? 'Enviando...' : 'Adicionar comprovante'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Gráfico de Cotação do Dólar (histórico + tempo real) */}
        {(subscription.amountUSD || subscription.exchangeRate || hasExchangeRateHistory) && (
          <div className="border-t pt-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              Cotação do Dólar (histórico e tempo real)
            </h3>
            {liveRateLoading && !liveRate && (
              <p className="text-sm text-gray-500 mb-2">Carregando cotação em tempo real...</p>
            )}
            {liveRate && !liveRateLoading && (
              <p className="text-sm text-gray-500 mb-2">
                Cotação agora: <strong>{liveRate.rate.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}</strong> BRL (fonte: {liveRate.source === 'dolarapi' ? 'DolarApi' : liveRate.source})
              </p>
            )}
            <div className="bg-gray-50 p-4 rounded-lg">
              {/* Gráfico de Linha */}
              {showExchangeRateChart && (
                <div className="mb-4">
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={exchangeRateChartData} margin={{ top: 5, right: 20, left: 10, bottom: 60 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis 
                        dataKey="date" 
                        stroke="#6b7280"
                        style={{ fontSize: '12px' }}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis 
                        stroke="#6b7280"
                        style={{ fontSize: '12px' }}
                        label={{ value: 'Cotação (BRL)', angle: -90, position: 'insideLeft', style: { fontSize: '12px' } }}
                        domain={['auto', 'auto']}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgba(255, 255, 255, 0.95)',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px',
                          padding: '8px',
                        }}
                        formatter={(value: number) => [
                          Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 }),
                          'Cotação'
                        ]}
                      />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="cotacao" 
                        stroke="#2563eb" 
                        strokeWidth={2}
                        dot={{ fill: '#2563eb', r: 4 }}
                        activeDot={{ r: 6 }}
                        name="Cotação USD/BRL"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
              
              {/* Lista de valores (histórico + tempo real) */}
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {liveRate && (
                  <div className="flex items-center justify-between py-2 border-b border-gray-200 bg-blue-50 px-3 rounded">
                    <div>
                      <p className="text-sm font-medium text-gray-900">Hoje (tempo real)</p>
                      <p className="text-xs text-gray-500">Fonte: {liveRate.source === 'dolarapi' ? 'DolarApi' : liveRate.source}</p>
                    </div>
                    <p className="text-sm font-semibold text-blue-700">
                      {liveRate.rate.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}
                    </p>
                  </div>
                )}
                {exchangeRateData.map((rate) => (
                  <div key={rate.id} className="flex items-center justify-between py-2 border-b border-gray-200 last:border-0 bg-white px-3 rounded">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{formatDate(rate.date)}</p>
                      {rate.source && (
                        <p className="text-xs text-gray-500">Fonte: {rate.source}</p>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-gray-900">
                      {Number(rate.exchangeRate).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </OverlayModal>
  );
};
