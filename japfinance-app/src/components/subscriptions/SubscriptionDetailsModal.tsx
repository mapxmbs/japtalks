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
  /** Chamado após renovação rápida ou cancelamento para a lista atualizar */
  onUpdated?: () => void;
}

export const SubscriptionDetailsModal = ({
  subscriptionId,
  onClose,
  onUpdated,
}: SubscriptionDetailsModalProps) => {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [cancelLoading, setCancelLoading] = useState(false);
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

  const handleCancelSubscription = async () => {
    if (!subscription) return;
    const ok = window.confirm('Tem certeza que deseja cancelar esta assinatura? Ela será encerrada e não poderá ser renovada por aqui.');
    if (!ok) return;
    setCancelLoading(true);
    try {
      await subscriptionApi.deleteSubscription(subscriptionId);
      toast.success('Assinatura cancelada.');
      onUpdated?.();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Erro ao cancelar.');
    } finally {
      setCancelLoading(false);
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

  // Gráfico de cotação usa apenas histórico registrado (início da assinatura + renovações); não consome API ao abrir detalhes
  const exchangeRateData = subscription?.exchangeRateHistory || [];
  const hasExchangeRateHistory = exchangeRateData.length > 0;

  const exchangeRateChartData = useMemo(() => {
    return exchangeRateData
      .map((rate) => ({
        date: format(parseISO(rate.date), 'dd/MM/yyyy', { locale: ptBR }),
        dateISO: rate.date,
        cotacao: Number(rate.exchangeRate),
        source: rate.source || 'Manual',
      }))
      .sort((a, b) => new Date(a.dateISO).getTime() - new Date(b.dateISO).getTime());
  }, [exchangeRateData]);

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
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-info-600"></div>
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
          <div className="bg-japhub-gray-light p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Package className="w-4 h-4 text-neutral-600" />
              <span className="text-sm font-medium text-neutral-600">Serviço</span>
            </div>
            <p className="text-lg font-semibold text-japhub-text">{subscription.serviceName}</p>
          </div>

          <div className="bg-japhub-gray-light p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Building2 className="w-4 h-4 text-neutral-600" />
              <span className="text-sm font-medium text-neutral-600">Setor</span>
            </div>
            <p className="text-lg font-semibold text-japhub-text">{subscription.sector}</p>
          </div>

          <div className="bg-japhub-gray-light p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="w-4 h-4 text-neutral-600" />
              <span className="text-sm font-medium text-neutral-600">Valor Mensal (BRL)</span>
            </div>
            <p className="text-lg font-semibold text-japhub-text">{formatCurrencyBRL(subscription.amount)}</p>
          </div>

          {subscription.amountUSD && (
            <div className="bg-japhub-gray-light p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Globe className="w-4 h-4 text-neutral-600" />
                <span className="text-sm font-medium text-neutral-600">Valor Mensal (USD)</span>
              </div>
              <p className="text-lg font-semibold text-japhub-text">
                ${Number(subscription.amountUSD).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          )}

          {subscription.exchangeRate && (
            <div className="bg-japhub-gray-light p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-neutral-600" />
                <span className="text-sm font-medium text-neutral-600">Cotação USD/BRL</span>
              </div>
              <p className="text-lg font-semibold text-japhub-text">
                {Number(subscription.exchangeRate).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}
              </p>
            </div>
          )}

          <div className="bg-japhub-gray-light p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4 text-neutral-600" />
              <span className="text-sm font-medium text-neutral-600">Dia de Vencimento</span>
            </div>
            <p className="text-lg font-semibold text-japhub-text">Dia {subscription.dueDay}</p>
          </div>

          <div className="bg-japhub-gray-light p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              {subscription.status === 'ACTIVE' ? (
                <CheckCircle2 className="w-4 h-4 text-success-600" />
              ) : (
                <XCircle className="w-4 h-4 text-error-600" />
              )}
              <span className="text-sm font-medium text-neutral-600">Status</span>
            </div>
            <p className={`text-lg font-semibold ${subscription.status === 'ACTIVE' ? 'text-success-600' : 'text-error-600'}`}>
              {subscription.status === 'ACTIVE' ? 'Ativa' : 'Cancelada'}
            </p>
          </div>
        </div>

        {/* Informações Adicionais */}
        <div className="border-t pt-4 space-y-3">
          {subscription.user && (
            <div className="flex items-start gap-3">
              <User className="w-5 h-5 text-neutral-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-neutral-600">Criado por</p>
                <p className="text-sm text-japhub-text">{subscription.user.name}</p>
                <p className="text-xs text-neutral-500">{subscription.user.email}</p>
              </div>
            </div>
          )}

          {subscription.responsibleName && (
            <div className="flex items-start gap-3">
              <User className="w-5 h-5 text-neutral-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-neutral-600">Responsável pela Assinatura</p>
                <p className="text-sm text-japhub-text">{subscription.responsibleName}</p>
              </div>
            </div>
          )}

          {subscription.startDate && (
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-neutral-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-neutral-600">Data de Início</p>
                <p className="text-sm text-japhub-text">{formatDate(subscription.startDate)}</p>
              </div>
            </div>
          )}

          {subscription.endDate && (
            <div className="flex items-start gap-3">
              <XCircle className="w-5 h-5 text-neutral-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-neutral-600">Data Final</p>
                <p className="text-sm text-japhub-text">{formatDate(subscription.endDate)}</p>
              </div>
            </div>
          )}

          {subscription.canceledAt && (
            <div className="flex items-start gap-3">
              <XCircle className="w-5 h-5 text-error-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-neutral-600">Cancelada em</p>
                <p className="text-sm text-japhub-text">{formatDateTime(subscription.canceledAt)}</p>
              </div>
            </div>
          )}

          {subscription.purpose && (
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-neutral-400 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-neutral-600 mb-1">Propósito</p>
                <p className="text-sm text-japhub-text whitespace-pre-wrap">{subscription.purpose}</p>
              </div>
            </div>
          )}

          {subscription.card && (
            <div className="flex items-start gap-3">
              <CreditCard className="w-5 h-5 text-neutral-400 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-neutral-600">Cartão</p>
                <p className="text-sm text-japhub-text">{subscription.card.name} (**** {subscription.card.lastDigits})</p>
              </div>
            </div>
          )}

          {subscription.creationProof && (
            <div className="flex items-start gap-3">
              <FileCheck className="w-5 h-5 text-neutral-400 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-neutral-600 mb-1">Comprovante de criação</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm text-japhub-text">{subscription.creationProof.originalName}</span>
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
          <h3 className="text-lg font-semibold text-japhub-text mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-success-600" />
            Renovações e Comprovantes
          </h3>

          {/* Cancelar assinatura (renovação é automática na data de vencimento) */}
          {subscription.status === 'ACTIVE' && (
            <div className="mb-4 p-4 bg-japhub-gray-light border border-neutral-200 rounded-lg flex flex-wrap items-center gap-3">
              <span className="text-sm font-medium text-neutral-700">Não deseja mais renovar?</span>
              <Button
                type="button"
                variant="outline"
                onClick={handleCancelSubscription}
                disabled={cancelLoading}
                className="border-error-300 text-error-700 hover:bg-error-50"
              >
                {cancelLoading ? 'Cancelando...' : 'Não renovar (cancelar assinatura)'}
              </Button>
            </div>
          )}

          {subscription.renewals && subscription.renewals.length > 0 && (
            <>
              {/* Gráfico de Barras para Renovações */}
              {renewalsChartData.length > 0 && (
                <div className="mb-4 bg-japhub-gray-light p-4 rounded-lg">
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
                        fill="var(--color-success-500, #10b981)"
                        name="Valor Pago (BRL)"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              
              {/* Lista de Renovações com comprovantes */}
              <div className="space-y-3 max-h-[420px] overflow-y-auto">
                <p className="text-sm font-medium text-neutral-600">Comprovantes passados (por renovação)</p>
                {subscription.renewals.map((renewal: SubscriptionRenewal) => (
                  <div key={renewal.id} className="bg-japhub-gray-light p-3 rounded-lg border border-neutral-200">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-japhub-text">
                          {formatDate(renewal.renewalDate)}
                        </p>
                        <p className="text-sm text-neutral-600">
                          {formatCurrencyBRL(renewal.amount)}
                          {renewal.amountUSD && (
                            <span className="ml-2">
                              (${Number(renewal.amountUSD).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                            </span>
                          )}
                        </p>
                        {renewal.exchangeRate && (
                          <p className="text-xs text-neutral-500">
                            Cotação: {Number(renewal.exchangeRate).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}
                          </p>
                        )}
                      </div>
                    </div>
                    {/* Comprovantes desta renovação */}
                    <div className="mt-3 pt-3 border-t border-neutral-200">
                      {renewal.files && renewal.files.length > 0 ? (
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-neutral-500 flex items-center gap-1">
                            <FileCheck className="w-3.5 h-3.5" />
                            Comprovante(s)
                          </p>
                          <ul className="space-y-1">
                            {renewal.files.map((file) => (
                              <li key={file.id} className="flex items-center gap-2 text-sm">
                                <span className="text-neutral-700 truncate flex-1">{file.originalName}</span>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadReceipt(file.id, file.originalName)}
                                  disabled={downloadingFileId === file.id || deletingFileId === file.id}
                                  className="inline-flex items-center gap-1 text-success-600 hover:text-success-800 font-medium disabled:opacity-50"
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
                                  className="inline-flex items-center gap-1 text-error-600 hover:text-error-800 font-medium disabled:opacity-50"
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
                              className="inline-flex items-center gap-1 text-sm text-success-600 hover:text-success-800 font-medium disabled:opacity-50"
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
                            className="inline-flex items-center gap-1.5 text-sm text-success-600 hover:text-success-800 font-medium disabled:opacity-50"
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
            <h3 className="text-lg font-semibold text-japhub-text mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-info-600" />
              Cotação do Dólar (histórico registrado)
            </h3>
            <div className="bg-japhub-gray-light p-4 rounded-lg">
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
                        stroke="var(--color-info-600, #2563eb)"
                        strokeWidth={2}
                        dot={{ fill: 'var(--color-info-600, #2563eb)', r: 4 }}
                        activeDot={{ r: 6 }}
                        name="Cotação USD/BRL"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
              
              {/* Lista de valores (histórico registrado) */}
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {exchangeRateData.map((rate) => (
                  <div key={rate.id} className="flex items-center justify-between py-2 border-b border-neutral-200 last:border-0 bg-white px-3 rounded">
                    <div>
                      <p className="text-sm font-medium text-japhub-text">{formatDate(rate.date)}</p>
                      {rate.source && (
                        <p className="text-xs text-neutral-500">Fonte: {rate.source}</p>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-japhub-text">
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
