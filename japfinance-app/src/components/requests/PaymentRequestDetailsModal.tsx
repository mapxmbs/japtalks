import { useEffect, useState } from 'react';
import { X, Calendar, User, Building2, FileText, Download, Clock, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { PaymentRequest } from '../../services/types';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { formatCurrencyBRL } from '../../utils/transformers';
import { filesApi } from '../../services/japFinanceApi';
import toast from 'react-hot-toast';
import { getBudgetStatusStyle, getComplianceStatusStyle } from '../../utils/status';

interface PaymentRequestDetailsModalProps {
  request: PaymentRequest | null;
  isOpen: boolean;
  onClose: () => void;
}

export const PaymentRequestDetailsModal = ({ request, isOpen, onClose }: PaymentRequestDetailsModalProps) => {
  const [attachments, setAttachments] = useState<any[]>([]);
  const [loadingAttachments, setLoadingAttachments] = useState(false);

  useEffect(() => {
    if (request && isOpen) {
      loadAttachments();
    }
  }, [request?.id, isOpen]);

  const loadAttachments = async () => {
    if (!request) return;
    try {
      setLoadingAttachments(true);
      const files = await filesApi.getFilesByPaymentRequest(request.id);
      setAttachments(files);
    } catch (error) {
      console.error('Erro ao carregar anexos:', error);
    } finally {
      setLoadingAttachments(false);
    }
  };

  const handleDownload = async (fileId: string, filename: string) => {
    try {
      const blob = await filesApi.downloadFile(fileId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Arquivo baixado com sucesso');
    } catch (error) {
      toast.error('Erro ao baixar arquivo');
    }
  };

  if (!request) return null;

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <OverlayModal isOpen={isOpen} onClose={onClose} title="Detalhes da Solicitação" size="xl">
      <div className="space-y-6">
        {/* Header com Status */}
        <div className="flex items-start justify-between border-b border-neutral-200 pb-4">
          <div>
            <h2 className="font-sans text-2xl font-semibold text-japhub-black">{request.expenseType}</h2>
            <p className="mt-1 text-sm text-japhub-gray-medium">{request.description || 'Sem descrição'}</p>
          </div>
          <StatusBadge value={request.status} />
        </div>

        {/* Informações Principais */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-japhub-gray-medium" />
              <span className="text-japhub-gray-medium">Solicitante:</span>
              <span className="font-medium text-japhub-black">{request.requester?.name ?? 'N/A'}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Building2 className="h-4 w-4 text-japhub-gray-medium" />
              <span className="text-japhub-gray-medium">Centro de custo:</span>
              <span className="font-medium text-japhub-black">{request.costCenter}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-japhub-gray-medium" />
              <span className="text-japhub-gray-medium">Data limite:</span>
              <span className="font-medium text-japhub-black">
                {new Date(request.dueDate).toLocaleDateString('pt-BR')}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-japhub-gray-medium">Valor:</span>
              <span className="font-semibold text-lg text-japhub-black">
                {formatCurrencyBRL(request.amount ?? request.grossAmount)}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {request.supplierName && (
              <div className="text-sm">
                <span className="text-japhub-gray-medium">Fornecedor:</span>
                <span className="ml-2 font-medium text-japhub-black">{request.supplierName}</span>
              </div>
            )}
            {request.supplierCnpj && (
              <div className="text-sm">
                <span className="text-japhub-gray-medium">CNPJ:</span>
                <span className="ml-2 font-medium text-japhub-black">{request.supplierCnpj}</span>
              </div>
            )}
            {request.documentNumber && (
              <div className="text-sm">
                <span className="text-japhub-gray-medium">Documento:</span>
                <span className="ml-2 font-medium text-japhub-black">{request.documentNumber}</span>
              </div>
            )}
            {request.schedules && request.schedules.length > 0 && (
              <div className="text-sm">
                <span className="text-japhub-gray-medium">Programado para:</span>
                <span className="ml-2 font-medium text-japhub-black">
                  {new Date(request.schedules[0].scheduledDate).toLocaleDateString('pt-BR')}
                </span>
              </div>
            )}
            {request.department && (
              <div className="text-sm">
                <span className="text-japhub-gray-medium">Departamento:</span>
                <span className="ml-2 font-medium text-japhub-black">{request.department.name}</span>
              </div>
            )}
            {request.item && (
              <div className="text-sm">
                <span className="text-japhub-gray-medium">Item:</span>
                <span className="ml-2 font-medium text-japhub-black">{request.item}</span>
                {request.itemCode && (
                  <span className="ml-2 text-japhub-gray-medium">({request.itemCode})</span>
                )}
              </div>
            )}
            {request.itemCategory && (
              <div className="text-sm">
                <span className="text-japhub-gray-medium">Categoria:</span>
                <span className="ml-2 font-medium text-japhub-black">{request.itemCategory}</span>
              </div>
            )}
            {request.itemCompany && (
              <div className="text-sm">
                <span className="text-japhub-gray-medium">Empresa:</span>
                <span className="ml-2 font-medium text-japhub-black">{request.itemCompany}</span>
              </div>
            )}
            {request.expenseUnit && (
              <div className="text-sm">
                <span className="text-japhub-gray-medium">Unidade da Despesa:</span>
                <span className="ml-2 font-medium text-japhub-black">
                  {request.expenseUnit.name} {request.expenseUnit.code && `(${request.expenseUnit.code})`}
                </span>
              </div>
            )}
            {request.paymentMethod && (
              <div className="text-sm">
                <span className="text-japhub-gray-medium">Forma de Pagamento:</span>
                <span className="ml-2 font-medium text-japhub-black">
                  {request.paymentMethod === 'PIX' && 'PIX'}
                  {request.paymentMethod === 'BOLETO' && 'BOLETO'}
                  {request.paymentMethod === 'CARD' && 'CARTÃO'}
                  {request.paymentMethod === 'TED' && 'TED'}
                  {request.paymentMethod === 'TRANSFER' && 'TRANSFERÊNCIA'}
                  {request.paymentMethod === 'TEF' && 'TEF'}
                </span>
              </div>
            )}
            {request.isUnaccountedExpense && (
              <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-yellow-600" />
                  <span className="text-sm font-medium text-yellow-800">Despesa não contabilizada</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Parcelas */}
        {request.installments && request.installments.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-semibold text-japhub-black flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Parcelas ({request.installments.length})
            </h3>
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Parcela
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Valor
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Vencimento
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Tipo
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {request.installments.map((inst, idx) => {
                    const dueDate = new Date(inst.dueDate);
                    const isOverdue = dueDate < new Date() && inst.amount > 0;
                    return (
                      <tr key={idx} className={isOverdue ? 'bg-red-50' : ''}>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {inst.installmentNumber === 0 ? 'Entrada' : `${inst.installmentNumber}ª`}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-900">
                          {formatCurrencyBRL(inst.amount)}
                        </td>
                        <td className={`px-4 py-2 text-sm ${isOverdue ? 'text-red-600 font-medium' : 'text-gray-900'}`}>
                          {dueDate.toLocaleDateString('pt-BR')}
                          {isOverdue && <span className="ml-2 text-xs">(Vencida)</span>}
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-500">
                          {inst.isDownPayment ? 'Entrada' : 'Parcela'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-gray-50">
                  <tr>
                    <td colSpan={2} className="px-4 py-2 text-sm font-medium text-gray-900">
                      Total
                    </td>
                    <td className="px-4 py-2 text-sm font-medium text-gray-900">
                      {formatCurrencyBRL(request.installments.reduce((sum, inst) => sum + inst.amount, 0))}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Anexos */}
        {loadingAttachments ? (
          <div className="text-sm text-japhub-gray-medium">Carregando anexos...</div>
        ) : attachments.length > 0 ? (
          <div className="space-y-2">
            <h3 className="font-semibold text-japhub-black flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Anexos ({attachments.length})
            </h3>
            <div className="grid gap-2">
              {attachments.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white p-3"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <FileText className="h-5 w-5 text-japhub-gray-medium shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-japhub-black truncate">{file.originalName}</p>
                      <p className="text-xs text-japhub-gray-medium">
                        {(file.size / 1024).toFixed(2)} KB • {new Date(file.createdAt).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownload(file.id, file.originalName)}
                  >
                    <Download className="h-4 w-4 mr-1" />
                    Baixar
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Histórico de Validação Orçamentária */}
        {request.budgetChecks && request.budgetChecks.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-semibold text-japhub-black flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Validações Orçamentárias
            </h3>
            <div className="space-y-3">
              {request.budgetChecks.map((check, index) => {
                const style = getBudgetStatusStyle(check.status);
                return (
                  <div key={index} className="rounded-xl border border-neutral-200 bg-white p-4">
                    <div className="flex items-start justify-between mb-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${style.className}`}>
                        {style.label}
                      </span>
                      <span className="text-xs text-japhub-gray-medium">
                        {formatDate(check.checkedAt)}
                      </span>
                    </div>
                    <div className="grid gap-2 text-sm mt-3">
                      <div className="flex justify-between">
                        <span className="text-japhub-gray-medium">Saldo disponível:</span>
                        <span className="font-medium text-japhub-black">
                          {formatCurrencyBRL(check.availableBudget)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-japhub-gray-medium">Valor solicitado:</span>
                        <span className="font-medium text-japhub-black">
                          {formatCurrencyBRL(check.requestedAmount)}
                        </span>
                      </div>
                      {check.notes && (
                        <p className="text-sm text-japhub-gray-medium mt-2">{check.notes}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Histórico de Compliance */}
        {request.complianceReviews && request.complianceReviews.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-semibold text-japhub-black flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Revisões de Compliance
            </h3>
            <div className="space-y-3">
              {request.complianceReviews.map((review, index) => {
                const style = getComplianceStatusStyle(review.status);
                return (
                  <div key={index} className="rounded-xl border border-neutral-200 bg-white p-4">
                    <div className="flex items-start justify-between mb-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${style.className}`}>
                        {style.label}
                      </span>
                      <span className="text-xs text-japhub-gray-medium">
                        {review.reviewedAt ? formatDate(review.reviewedAt) : 'Pendente'}
                      </span>
                    </div>
                    {review.notes && (
                      <p className="text-sm text-japhub-gray-medium mt-2">{review.notes}</p>
                    )}
                    <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                      <div className="flex items-center gap-1">
                        {review.invoiceValid ? (
                          <CheckCircle2 className="h-3 w-3 text-success-600" />
                        ) : (
                          <XCircle className="h-3 w-3 text-error-600" />
                        )}
                        <span>NF válida</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {review.cnpjValid ? (
                          <CheckCircle2 className="h-3 w-3 text-success-600" />
                        ) : (
                          <XCircle className="h-3 w-3 text-error-600" />
                        )}
                        <span>CNPJ válido</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {review.contractAttached ? (
                          <CheckCircle2 className="h-3 w-3 text-success-600" />
                        ) : (
                          <XCircle className="h-3 w-3 text-error-600" />
                        )}
                        <span>Contrato anexado</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {review.documentsComplete ? (
                          <CheckCircle2 className="h-3 w-3 text-success-600" />
                        ) : (
                          <XCircle className="h-3 w-3 text-error-600" />
                        )}
                        <span>Documentos completos</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Histórico de Status */}
        {request.statusHistory && request.statusHistory.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-semibold text-japhub-black flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Histórico de Status
            </h3>
            <div className="space-y-2">
              {request.statusHistory.map((history, index) => (
                <div key={index} className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-white p-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {history.fromStatus && (
                        <>
                          <StatusBadge value={history.fromStatus} />
                          <span className="text-japhub-gray-medium">→</span>
                        </>
                      )}
                      <StatusBadge value={history.toStatus} />
                    </div>
                    {history.notes && (
                      <p className="text-sm text-japhub-gray-medium mt-1">{history.notes}</p>
                    )}
                    <div className="flex items-center gap-2 mt-2 text-xs text-japhub-gray-medium">
                      <User className="h-3 w-3" />
                      <span>{history.user?.name ?? 'Sistema'}</span>
                      <span>•</span>
                      <span>{formatDate(history.createdAt)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </OverlayModal>
  );
};

