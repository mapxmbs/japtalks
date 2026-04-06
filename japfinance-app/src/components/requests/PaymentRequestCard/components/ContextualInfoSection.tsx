import { memo, useMemo } from 'react';
import clsx from 'clsx';
import { PaymentRequest } from '../../../../services/types';
import { compliancePanel } from '../../../../modules/jappay/complianceUi';
import { 
  ShieldCheck, 
  CreditCard, 
  CheckCircle2, 
  AlertCircle,
  Clock
} from 'lucide-react';
import { formatCurrencyBRL, getDueDateLabel, formatDateLocal } from '../../../../utils/transformers';

export type ViewContext = 'compliance' | 'scheduling' | 'payable' | 'paid';

interface ContextualInfoSectionProps {
  request: PaymentRequest;
  viewContext?: ViewContext;
}

export const ContextualInfoSection = memo(({ request, viewContext }: ContextualInfoSectionProps) => {
  if (!viewContext) return null;

  // Compliance Context
  if (viewContext === 'compliance') {
    const lastCompliance = request.complianceReviews?.[0];
    const attachmentsCount = request.attachments?.length || 0;
    const hasBasicInfo = request.supplierName || request.supplierCnpj || request.physicalPersonName || request.cpf || request.documentNumber || 
                         request.expenseType || request.itemCategory || request.paymentMethod;
    
    return (
      <div
        className={clsx('mt-3 space-y-3 border-t border-japhub-gray-medium/20 pt-3', compliancePanel)}
      >
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-japhub-gray-light ring-1 ring-japhub-gray-medium/15">
            <ShieldCheck className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
          </span>
          <span className="text-sm font-semibold uppercase tracking-wide text-japhub-gray-dark">
            Informações para compliance
          </span>
        </div>
        
        {/* Informações básicas - sempre exibidas quando disponíveis */}
        {hasBasicInfo && (
          <div className="grid grid-cols-1 gap-2 text-sm leading-snug md:grid-cols-2">
            {request.supplierName && (
              <div>
                <span className="text-japhub-gray-medium">Fornecedor: </span>
                <span className="font-medium text-japhub-text">{request.supplierName}</span>
              </div>
            )}
            
            {request.supplierCnpj && (
              <div>
                <span className="text-japhub-gray-medium">CNPJ: </span>
                <span className="font-medium text-japhub-text">{request.supplierCnpj}</span>
              </div>
            )}

            {!request.supplierName && request.physicalPersonName && (
              <div>
                <span className="text-japhub-gray-medium">Pessoa Física: </span>
                <span className="font-medium text-japhub-text">{request.physicalPersonName}</span>
              </div>
            )}
            
            {!request.supplierCnpj && request.cpf && (
              <div>
                <span className="text-japhub-gray-medium">CPF: </span>
                <span className="font-medium text-japhub-text">{request.cpf}</span>
              </div>
            )}
            
            {request.documentNumber && (
              <div>
                <span className="text-japhub-gray-medium">Documento: </span>
                <span className="font-medium text-japhub-text">{request.documentNumber}</span>
              </div>
            )}
            
            {(request.expenseType || request.itemCategory) && (
              <div>
                <span className="text-japhub-gray-medium">Tipo de Despesa: </span>
                <span className="font-medium text-japhub-text">
                  {request.expenseType || request.itemCategory || '—'}
                </span>
              </div>
            )}
            
            {request.paymentMethod && (
              <div>
                <span className="text-japhub-gray-medium">Método de Pagamento: </span>
                <span className="font-medium text-japhub-text">
                  {request.paymentMethod === 'PIX' ? 'PIX' :
                   request.paymentMethod === 'BOLETO' ? 'BOLETO' :
                   request.paymentMethod === 'TED' ? 'TED' :
                   request.paymentMethod === 'TRANSFER' ? 'TRANSFERÊNCIA' :
                   request.paymentMethod === 'TEF' ? 'TEF' :
                   request.paymentMethod === 'CARD' ? 'CARTÃO' :
                   request.paymentMethod === 'ENCONTRO_DE_CONTAS' ? 'ENCONTRO DE CONTAS' :
                   request.paymentMethod === 'ARQUIVO_BANCARIO' ? 'ARQUIVO BANCÁRIO' :
                   request.paymentMethod === 'DINHEIRO' ? 'DINHEIRO' :
                   request.paymentMethod === 'DINHEIRO_LOGISTICA' ? 'DINHEIRO LOGÍSTICA' :
                   request.paymentMethod}
                </span>
              </div>
            )}
            
            {request.bankName && (
              <div>
                <span className="text-japhub-gray-medium">Banco: </span>
                <span className="font-medium text-japhub-text">{request.bankName}</span>
              </div>
            )}
            
            {(request.agency || request.account) && (
              <div>
                <span className="text-japhub-gray-medium">Agência/Conta: </span>
                <span className="font-medium text-japhub-text">
                  {request.agency && request.account ? `${request.agency} / ${request.account}` :
                   request.agency || request.account || '—'}
                </span>
              </div>
            )}
            
            {request.pixKey && (
              <div>
                <span className="text-japhub-gray-medium">Chave PIX: </span>
                <span className="font-medium text-japhub-text">{request.pixKey}</span>
              </div>
            )}
            
            {attachmentsCount > 0 && (
              <div>
                <span className="text-japhub-gray-medium">Anexos: </span>
                <span className="font-medium text-japhub-text">{attachmentsCount} arquivo(s)</span>
              </div>
            )}
            
            {lastCompliance && (
              <div>
                <span className="text-japhub-gray-medium">Última revisão: </span>
                <span className={`font-medium ${
                  lastCompliance.status === 'APPROVED' ? 'text-success-600' :
                  lastCompliance.status === 'REJECTED' ? 'text-error-600' :
                  'text-warning-600'
                }`}>
                  {lastCompliance.status === 'APPROVED' ? 'Aprovado' :
                   lastCompliance.status === 'REJECTED' ? 'Rejeitado' :
                   'Pendente'}
                </span>
              </div>
            )}
          </div>
        )}
        
        {/* Mensagem quando não há informações básicas */}
        {!hasBasicInfo && !lastCompliance && attachmentsCount === 0 && (
          <div className="text-sm text-japhub-gray-medium italic">
            Nenhuma informação adicional disponível para esta solicitação.
          </div>
        )}
        
        {/* Checklist de compliance - apenas quando há revisão */}
        {lastCompliance && (
          <div className="mt-2 pt-2 border-t border-japhub-gray-light">
            <div className="text-sm text-japhub-gray-medium mb-1 font-medium">Checklist de Compliance:</div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-1.5 text-sm">
              {lastCompliance.invoiceValid && (
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3 text-success-600" />
                  <span className="text-success-700">NF Válida</span>
                </div>
              )}
              {lastCompliance.cnpjValid && (
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3 text-success-600" />
                  <span className="text-success-700">CNPJ Regular</span>
                </div>
              )}
              {lastCompliance.contractAttached && (
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3 text-success-600" />
                  <span className="text-success-700">Contrato</span>
                </div>
              )}
              {lastCompliance.documentsComplete && (
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3 text-success-600" />
                  <span className="text-success-700">Docs Completos</span>
                </div>
              )}
              {lastCompliance.policyCompliant && (
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3 text-success-600" />
                  <span className="text-success-700">Políticas</span>
                </div>
              )}
              {lastCompliance.bankDataVerified && (
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3 w-3 text-success-600" />
                  <span className="text-success-700">Dados Bancários</span>
                </div>
              )}
            </div>
            {!lastCompliance.invoiceValid && !lastCompliance.cnpjValid && 
             !lastCompliance.contractAttached && !lastCompliance.documentsComplete && 
             !lastCompliance.policyCompliant && !lastCompliance.bankDataVerified && (
              <div className="text-sm text-japhub-gray-medium italic mt-1">
                Nenhum item do checklist foi marcado ainda.
              </div>
            )}
          </div>
        )}
        
        {/* Notas de compliance */}
        {request.complianceNotes && (
          <div className="mt-2 pt-2 border-t border-japhub-gray-light">
            <div className="text-sm text-japhub-gray-medium mb-1 font-medium">Notas:</div>
            <p className="text-sm text-japhub-text">{request.complianceNotes}</p>
          </div>
        )}
        
        {/* Notas da última revisão (se diferente de complianceNotes) */}
        {lastCompliance?.notes && lastCompliance.notes !== request.complianceNotes && (
          <div className="mt-2 pt-2 border-t border-japhub-gray-light">
            <div className="text-sm text-japhub-gray-medium mb-1 font-medium">Observações da Revisão:</div>
            <p className="text-sm text-japhub-text">{lastCompliance.notes}</p>
          </div>
        )}
      </div>
    );
  }

  // Scheduling Context
  if (viewContext === 'scheduling') {
    const nextSchedule = request.schedules?.find(s => s.status === 'SCHEDULED' || s.status === 'PENDING');
    const hasInstallments = request.installments && request.installments.length > 0;
    const unpaidInstallments = hasInstallments 
      ? request.installments!.filter(i => !i.paidAt)
      : [];
    
    return (
      <div className="mt-3 space-y-3 border-t border-japhub-gray-medium/15 pt-3 rounded-xl bg-info-50/75 p-4 ring-1 ring-info-200/35">
        <div className="mb-1 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/80 ring-1 ring-info-200/40">
            <CreditCard className="h-4 w-4 text-info-600" />
          </span>
          <span className="text-sm font-semibold uppercase tracking-wide text-japhub-gray-dark">
            Informações para Programação
          </span>
        </div>
        
        <div className="grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
          {request.dueDate && (
            <div>
              <span className="text-japhub-gray-medium">{getDueDateLabel(request.paymentMethod || null)}: </span>
              <span className="font-medium text-japhub-text">
                {formatDateLocal(request.dueDate)}
              </span>
            </div>
          )}
          
          {request.paymentMethod && (
            <div>
              <span className="text-japhub-gray-medium">Método: </span>
              <span className="font-medium text-japhub-text">
                {request.paymentMethod}
              </span>
            </div>
          )}
          
          {hasInstallments && (
            <div>
              <span className="text-japhub-gray-medium">Parcelas: </span>
              <span className="font-medium text-japhub-text">
                {unpaidInstallments.length} pendente(s) de {request.installments!.length} total
              </span>
            </div>
          )}
          
          {nextSchedule && (
            <div>
              <span className="text-japhub-gray-medium">Programado: </span>
              <span className="font-medium text-japhub-text">
                {formatDateLocal(nextSchedule.scheduledDate)}
              </span>
            </div>
          )}
        </div>
        
        {(request.bankName || request.account || request.agency || request.pixKey) && (
          <div className="mt-2 pt-2 border-t border-japhub-gray-light">
            <div className="text-sm text-japhub-gray-medium mb-1 font-medium">Dados Bancários:</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-sm">
              {request.bankName && (
                <div>
                  <span className="text-japhub-gray-medium">Banco: </span>
                  <span className="font-medium text-japhub-text">{request.bankName}</span>
                </div>
              )}
              {request.agency && (
                <div>
                  <span className="text-japhub-gray-medium">Agência: </span>
                  <span className="font-medium text-japhub-text">{request.agency}</span>
                </div>
              )}
              {request.account && (
                <div>
                  <span className="text-japhub-gray-medium">Conta: </span>
                  <span className="font-medium text-japhub-text">{request.account}</span>
                </div>
              )}
              {request.pixKey && (
                <div>
                  <span className="text-japhub-gray-medium">Chave PIX: </span>
                  <span className="font-medium text-japhub-text truncate">{request.pixKey}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Payable Context
  if (viewContext === 'payable') {
    // Buscar schedule: primeiro tenta SCHEDULED, depois PENDING, depois qualquer schedule
    const scheduledSchedule = request.schedules?.find(s => 
      s.status === 'SCHEDULED' || s.status === 'PENDING'
    ) || request.schedules?.[0] || null;
    
    const hasInstallments = request.installments && request.installments.length > 0;
    const unpaidInstallments = hasInstallments 
      ? request.installments!.filter(i => !i.paidAt)
      : [];
    const nextInstallment = unpaidInstallments.length > 0 
      ? unpaidInstallments.sort((a, b) => {
          const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
          const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
          return dateA - dateB;
        })[0]
      : null;
    
    // Determinar qual parcela será paga (se houver schedule com installmentId)
    const installmentToPay = scheduledSchedule?.installmentId && request.installments
      ? request.installments.find(i => i.id === scheduledSchedule.installmentId)
      : nextInstallment;
    
    // Valor a pagar
    const amountToPay = installmentToPay 
      ? installmentToPay.amount 
      : (request.amount || request.grossAmount);
    
    // Data programada: usar do schedule encontrado, senão tentar buscar de qualquer schedule disponível
    // Nota: schedules podem não estar disponíveis na listagem, apenas quando busca request individual
    const scheduledDate = scheduledSchedule?.scheduledDate 
      || request.schedules?.find(s => s.scheduledDate)?.scheduledDate
      || null;
    
    // Método de pagamento: usar do schedule encontrado, senão do request
    // Se o request está SCHEDULED, deve ter paymentMethod definido
    const paymentMethod = scheduledSchedule?.paymentMethod 
      || request.schedules?.find(s => s.paymentMethod)?.paymentMethod
      || request.paymentMethod 
      || null;
    
    // Verificar se data programada é diferente da data de vencimento
    const isScheduledDateDifferent = scheduledDate && installmentToPay?.dueDate && (() => {
      const scheduledDateOnly = scheduledDate.split('T')[0];
      const dueDateOnly = installmentToPay.dueDate.split('T')[0];
      return scheduledDateOnly !== dueDateOnly;
    })();
    
    return (
      <div className="mt-3 space-y-3 border-t border-japhub-gray-medium/15 pt-3 rounded-xl bg-warning-50/75 p-4 ring-1 ring-warning-200/40">
        <div className="mb-1 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/80 ring-1 ring-warning-200/40">
            <Clock className="h-4 w-4 text-warning-600" />
          </span>
          <span className="text-sm font-semibold uppercase tracking-wide text-japhub-gray-dark">
            Informações para Pagamento
          </span>
        </div>
        
        {/* Informações Principais */}
        <div className="grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
          {scheduledDate && (
            <div>
              <span className="text-japhub-gray-medium">Data programada: </span>
              <span className="font-medium text-japhub-text">
                {formatDateLocal(scheduledDate)}
              </span>
            </div>
          )}
          
          {paymentMethod && (
            <div>
              <span className="text-japhub-gray-medium">Método: </span>
              <span className="font-medium text-japhub-text">
                {paymentMethod}
              </span>
            </div>
          )}
          
          <div>
            <span className="text-japhub-gray-medium">Valor a pagar: </span>
            <span className="font-medium text-japhub-text text-warning-700 font-semibold">
              {formatCurrencyBRL(amountToPay)}
            </span>
          </div>
          
          {hasInstallments && installmentToPay && (
            <div>
              <span className="text-japhub-gray-medium">Parcela: </span>
              <span className="font-medium text-japhub-text">
                {installmentToPay.isDownPayment ? 'Entrada' : `${installmentToPay.installmentNumber}ª`}
                {installmentToPay.dueDate && isScheduledDateDifferent && (
                  <span className="text-japhub-gray-medium/70 ml-1">
                    (vencimento: {formatDateLocal(installmentToPay.dueDate)})
                  </span>
                )}
              </span>
            </div>
          )}
          
          {hasInstallments && (
            <div>
              <span className="text-japhub-gray-medium">Parcelas pendentes: </span>
              <span className="font-medium text-japhub-text">
                {unpaidInstallments.length} de {request.installments!.length}
              </span>
            </div>
          )}
        </div>
        
        {/* Dados do Fornecedor / Pessoa Física */}
        {(request.supplierName || request.supplierCnpj || request.physicalPersonName || request.cpf) && (
          <div className="mt-2 pt-2 border-t border-japhub-gray-light">
            <div className="text-sm font-semibold text-japhub-gray-medium mb-1.5">
              {request.physicalPersonName && !request.supplierName ? 'Pessoa Física:' : 'Fornecedor:'}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
              {request.supplierName && (
                <div>
                  <span className="text-japhub-gray-medium">Nome: </span>
                  <span className="font-medium text-japhub-text">{request.supplierName}</span>
                </div>
              )}
              {request.supplierCnpj && (
                <div>
                  <span className="text-japhub-gray-medium">CNPJ: </span>
                  <span className="font-medium text-japhub-text">{request.supplierCnpj}</span>
                </div>
              )}
              {!request.supplierName && request.physicalPersonName && (
                <div>
                  <span className="text-japhub-gray-medium">Nome: </span>
                  <span className="font-medium text-japhub-text">{request.physicalPersonName}</span>
                </div>
              )}
              {!request.supplierCnpj && request.cpf && (
                <div>
                  <span className="text-japhub-gray-medium">CPF: </span>
                  <span className="font-medium text-japhub-text">{request.cpf}</span>
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* Dados Bancários */}
        {(request.bankName || request.agency || request.account || request.pixKey || request.beneficiaryName) && (
          <div className="mt-2 pt-2 border-t border-japhub-gray-light">
            <div className="text-sm font-semibold text-japhub-gray-medium mb-1.5">Dados Bancários:</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
              {request.bankName && (
                <div>
                  <span className="text-japhub-gray-medium">Banco: </span>
                  <span className="font-medium text-japhub-text">{request.bankName}</span>
                </div>
              )}
              {request.agency && (
                <div>
                  <span className="text-japhub-gray-medium">Agência: </span>
                  <span className="font-medium text-japhub-text">{request.agency}</span>
                </div>
              )}
              {request.account && (
                <div>
                  <span className="text-japhub-gray-medium">Conta: </span>
                  <span className="font-medium text-japhub-text">{request.account}</span>
                </div>
              )}
              {request.pixKey && (
                <div>
                  <span className="text-japhub-gray-medium">Chave PIX: </span>
                  <span className="font-medium text-japhub-text break-all">{request.pixKey}</span>
                </div>
              )}
              {request.beneficiaryName && (
                <div>
                  <span className="text-japhub-gray-medium">Beneficiário: </span>
                  <span className="font-medium text-japhub-text">{request.beneficiaryName}</span>
                </div>
              )}
            </div>
          </div>
        )}
        
      </div>
    );
  }

  // Paid Context
  if (viewContext === 'paid') {
    const paidSchedule = request.schedules?.find(s => s.status === 'PAID');
    const hasInstallments = request.installments && request.installments.length > 0;
    const paidInstallments = hasInstallments 
      ? request.installments!.filter(i => i.paidAt)
      : [];
    const allPaid = hasInstallments 
      ? paidInstallments.length === request.installments!.length
      : request.status === 'PAID' || request.status === 'CLOSED';

    const hasAnyPayment = paidInstallments.length > 0 || !!paidSchedule || request.status === 'PAID' || request.status === 'CLOSED';

    const totalPaidAmount = useMemo(() => {
      if (hasInstallments && paidInstallments.length > 0) {
        return paidInstallments.reduce((sum, inst) => sum + (inst.paidAmount ?? inst.amount), 0);
      }
      if (paidSchedule?.paidAmount != null) {
        return paidSchedule.paidAmount;
      }
      if (request.status === 'PAID' || request.status === 'CLOSED') {
        return request.amount || request.grossAmount;
      }
      return 0;
    }, [hasInstallments, paidInstallments, paidSchedule, request.amount, request.grossAmount, request.status]);
    
    const receiptsCount = useMemo(() => {
      if (hasInstallments && paidInstallments.length > 0) {
        return paidInstallments.reduce((count, installment) => {
          const schedule = request.schedules?.find(s => (s as any).installmentId === installment.id);
          if (schedule?.attachments) {
            return count + schedule.attachments.length;
          }
          return count;
        }, 0);
      }
      return paidSchedule?.attachments?.length || request.attachments?.length || 0;
    }, [hasInstallments, paidInstallments, request.schedules, paidSchedule, request.attachments]);

    if (!hasAnyPayment) {
      return null;
    }
    
    return (
      <div className="mt-3 space-y-3 border-t border-japhub-gray-medium/15 pt-3 rounded-xl bg-success-50/70 p-4 ring-1 ring-success-200/40">
        <div className="mb-1 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/80 ring-1 ring-success-200/40">
            <CheckCircle2 className="h-4 w-4 text-success-600" />
          </span>
          <span className="text-sm font-semibold uppercase tracking-wide text-japhub-gray-dark">
            Informações de Pagamento
          </span>
        </div>
        
        <div className="grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
          {paidSchedule?.executedDate && (
            <div>
              <span className="text-japhub-gray-medium">Data de pagamento: </span>
              <span className="font-medium text-japhub-text">
                {formatDateLocal(paidSchedule.executedDate)}
              </span>
            </div>
          )}
          
          {totalPaidAmount > 0 && (
            <div>
              <span className="text-japhub-gray-medium">Valor pago: </span>
              <span className="font-medium text-success-700">
                {formatCurrencyBRL(totalPaidAmount)}
              </span>
            </div>
          )}
          
          {hasInstallments && (
            <div>
              <span className="text-japhub-gray-medium">Parcelas pagas: </span>
              <span className="font-medium text-japhub-text">
                {paidInstallments.length} de {request.installments!.length}
              </span>
            </div>
          )}
          
          <div>
            <span className="text-japhub-gray-medium">Comprovantes: </span>
            <span className="font-medium text-japhub-text">
              {receiptsCount} arquivo(s)
            </span>
          </div>
        </div>
        
        {hasInstallments && !allPaid && (
          <div className="mt-2 pt-2 border-t border-japhub-gray-light">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 text-warning-600" />
              <span className="text-sm text-warning-700 font-medium">
                Pagamento parcial: {paidInstallments.length} de {request.installments!.length} parcelas pagas
              </span>
            </div>
          </div>
        )}
        
        {allPaid && (
          <div className="mt-2 pt-2 border-t border-japhub-gray-light">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-success-600" />
              <span className="text-sm text-success-700 font-medium">
                Pagamento 100% concluído
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}, (prevProps, nextProps) => {
  return (
    prevProps.request.id === nextProps.request.id &&
    prevProps.viewContext === nextProps.viewContext
  );
});

ContextualInfoSection.displayName = 'ContextualInfoSection';

