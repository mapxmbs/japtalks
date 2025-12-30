import { memo, useMemo } from 'react';
import { PaymentRequest } from '../../../../services/types';
import { 
  ShieldCheck, 
  CreditCard, 
  CheckCircle2, 
  AlertCircle,
  Clock
} from 'lucide-react';
import { formatCurrencyBRL, getDueDateLabel } from '../../../../utils/transformers';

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
    const hasBasicInfo = request.supplierName || request.supplierCnpj || request.documentNumber || 
                         request.expenseType || request.itemCategory || request.paymentMethod;
    
    return (
      <div className="mt-3 pt-3 border-t border-neutral-200 bg-neutral-50 rounded-lg p-3 space-y-2">
        <div className="flex items-center gap-2 mb-2">
          <ShieldCheck className="h-4 w-4 text-info-600" />
          <span className="text-xs font-semibold text-japhub-black uppercase tracking-wide">
            Informações para Compliance
          </span>
        </div>
        
        {/* Informações básicas - sempre exibidas quando disponíveis */}
        {hasBasicInfo && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            {request.supplierName && (
              <div>
                <span className="text-neutral-500">Fornecedor: </span>
                <span className="font-medium text-japhub-black">{request.supplierName}</span>
              </div>
            )}
            
            {request.supplierCnpj && (
              <div>
                <span className="text-neutral-500">CNPJ: </span>
                <span className="font-medium text-japhub-black">{request.supplierCnpj}</span>
              </div>
            )}
            
            {request.documentNumber && (
              <div>
                <span className="text-neutral-500">Documento: </span>
                <span className="font-medium text-japhub-black">{request.documentNumber}</span>
              </div>
            )}
            
            {(request.expenseType || request.itemCategory) && (
              <div>
                <span className="text-neutral-500">Tipo de Despesa: </span>
                <span className="font-medium text-japhub-black">
                  {request.expenseType || request.itemCategory || '—'}
                </span>
              </div>
            )}
            
            {request.paymentMethod && (
              <div>
                <span className="text-neutral-500">Método de Pagamento: </span>
                <span className="font-medium text-japhub-black">
                  {request.paymentMethod === 'PIX' ? 'PIX' :
                   request.paymentMethod === 'BOLETO' ? 'Boleto' :
                   request.paymentMethod === 'TED' ? 'TED' :
                   request.paymentMethod === 'TRANSFER' ? 'Transferência' :
                   request.paymentMethod === 'TEF' ? 'TEF' :
                   request.paymentMethod === 'CARD' ? 'Cartão' :
                   request.paymentMethod}
                </span>
              </div>
            )}
            
            {request.bankName && (
              <div>
                <span className="text-neutral-500">Banco: </span>
                <span className="font-medium text-japhub-black">{request.bankName}</span>
              </div>
            )}
            
            {(request.agency || request.account) && (
              <div>
                <span className="text-neutral-500">Agência/Conta: </span>
                <span className="font-medium text-japhub-black">
                  {request.agency && request.account ? `${request.agency} / ${request.account}` :
                   request.agency || request.account || '—'}
                </span>
              </div>
            )}
            
            {request.pixKey && (
              <div>
                <span className="text-neutral-500">Chave PIX: </span>
                <span className="font-medium text-japhub-black">{request.pixKey}</span>
              </div>
            )}
            
            {attachmentsCount > 0 && (
              <div>
                <span className="text-neutral-500">Anexos: </span>
                <span className="font-medium text-japhub-black">{attachmentsCount} arquivo(s)</span>
              </div>
            )}
            
            {lastCompliance && (
              <div>
                <span className="text-neutral-500">Última revisão: </span>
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
          <div className="text-xs text-neutral-500 italic">
            Nenhuma informação adicional disponível para esta solicitação.
          </div>
        )}
        
        {/* Checklist de compliance - apenas quando há revisão */}
        {lastCompliance && (
          <div className="mt-2 pt-2 border-t border-neutral-200">
            <div className="text-xs text-neutral-600 mb-1 font-medium">Checklist de Compliance:</div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-1.5 text-xs">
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
              <div className="text-xs text-neutral-500 italic mt-1">
                Nenhum item do checklist foi marcado ainda.
              </div>
            )}
          </div>
        )}
        
        {/* Notas de compliance */}
        {request.complianceNotes && (
          <div className="mt-2 pt-2 border-t border-neutral-200">
            <div className="text-xs text-neutral-600 mb-1 font-medium">Notas:</div>
            <p className="text-xs text-japhub-black">{request.complianceNotes}</p>
          </div>
        )}
        
        {/* Notas da última revisão (se diferente de complianceNotes) */}
        {lastCompliance?.notes && lastCompliance.notes !== request.complianceNotes && (
          <div className="mt-2 pt-2 border-t border-neutral-200">
            <div className="text-xs text-neutral-600 mb-1 font-medium">Observações da Revisão:</div>
            <p className="text-xs text-japhub-black">{lastCompliance.notes}</p>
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
      <div className="mt-3 pt-3 border-t border-neutral-200 bg-info-50 rounded-lg p-3 space-y-2">
        <div className="flex items-center gap-2 mb-2">
          <CreditCard className="h-4 w-4 text-info-600" />
          <span className="text-xs font-semibold text-japhub-black uppercase tracking-wide">
            Informações para Programação
          </span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
          {request.dueDate && (
            <div>
              <span className="text-neutral-500">{getDueDateLabel(request.paymentMethod || null)}: </span>
              <span className="font-medium text-japhub-black">
                {new Date(request.dueDate).toLocaleDateString('pt-BR')}
              </span>
            </div>
          )}
          
          {request.paymentMethod && (
            <div>
              <span className="text-neutral-500">Método: </span>
              <span className="font-medium text-japhub-black">
                {request.paymentMethod}
              </span>
            </div>
          )}
          
          {hasInstallments && (
            <div>
              <span className="text-neutral-500">Parcelas: </span>
              <span className="font-medium text-japhub-black">
                {unpaidInstallments.length} pendente(s) de {request.installments!.length} total
              </span>
            </div>
          )}
          
          {nextSchedule && (
            <div>
              <span className="text-neutral-500">Programado: </span>
              <span className="font-medium text-japhub-black">
                {new Date(nextSchedule.scheduledDate).toLocaleDateString('pt-BR')}
              </span>
            </div>
          )}
        </div>
        
        {(request.bankName || request.account || request.agency || request.pixKey) && (
          <div className="mt-2 pt-2 border-t border-neutral-200">
            <div className="text-xs text-neutral-600 mb-1 font-medium">Dados Bancários:</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs">
              {request.bankName && (
                <div>
                  <span className="text-neutral-500">Banco: </span>
                  <span className="font-medium text-japhub-black">{request.bankName}</span>
                </div>
              )}
              {request.agency && (
                <div>
                  <span className="text-neutral-500">Agência: </span>
                  <span className="font-medium text-japhub-black">{request.agency}</span>
                </div>
              )}
              {request.account && (
                <div>
                  <span className="text-neutral-500">Conta: </span>
                  <span className="font-medium text-japhub-black">{request.account}</span>
                </div>
              )}
              {request.pixKey && (
                <div>
                  <span className="text-neutral-500">Chave PIX: </span>
                  <span className="font-medium text-japhub-black truncate">{request.pixKey}</span>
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
    const scheduledSchedule = request.schedules?.find(s => 
      s.status === 'SCHEDULED' || s.status === 'PENDING'
    );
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
    
    return (
      <div className="mt-3 pt-3 border-t border-neutral-200 bg-warning-50 rounded-lg p-3 space-y-2">
        <div className="flex items-center gap-2 mb-2">
          <Clock className="h-4 w-4 text-warning-600" />
          <span className="text-xs font-semibold text-japhub-black uppercase tracking-wide">
            Informações para Pagamento
          </span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
          {scheduledSchedule && (
            <div>
              <span className="text-neutral-500">Data programada: </span>
              <span className="font-medium text-japhub-black">
                {new Date(scheduledSchedule.scheduledDate).toLocaleDateString('pt-BR')}
              </span>
            </div>
          )}
          
          {scheduledSchedule && (
            <div>
              <span className="text-neutral-500">Método: </span>
              <span className="font-medium text-japhub-black">
                {scheduledSchedule.paymentMethod}
              </span>
            </div>
          )}
          
          {hasInstallments && nextInstallment && (
            <div>
              <span className="text-neutral-500">Próxima parcela: </span>
              <span className="font-medium text-japhub-black">
                {nextInstallment.isDownPayment ? 'Entrada' : `${nextInstallment.installmentNumber}ª`} • {formatCurrencyBRL(nextInstallment.amount)}
              </span>
            </div>
          )}
          
          {hasInstallments && (
            <div>
              <span className="text-neutral-500">Parcelas pendentes: </span>
              <span className="font-medium text-japhub-black">
                {unpaidInstallments.length} de {request.installments!.length}
              </span>
            </div>
          )}
          
          {!hasInstallments && (
            <div>
              <span className="text-neutral-500">Valor a pagar: </span>
              <span className="font-medium text-japhub-black text-warning-700">
                {formatCurrencyBRL(request.amount || request.grossAmount)}
              </span>
            </div>
          )}
        </div>
        
        {scheduledSchedule && scheduledSchedule.status && (
          <div className="mt-2 pt-2 border-t border-neutral-200">
            <div className="flex items-center gap-2">
              <span className="text-xs text-neutral-500">Status da programação: </span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                scheduledSchedule.status === 'SCHEDULED' 
                  ? 'bg-info-100 text-info-700' 
                  : 'bg-warning-100 text-warning-700'
              }`}>
                {scheduledSchedule.status === 'SCHEDULED' ? 'Programado' : 'Pendente'}
              </span>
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
    
    const totalPaidAmount = useMemo(() => {
      if (hasInstallments) {
        return paidInstallments.reduce((sum, inst) => sum + inst.amount, 0);
      }
      return request.amount || request.grossAmount;
    }, [hasInstallments, paidInstallments, request.amount, request.grossAmount]);
    
    const receiptsCount = useMemo(() => {
      if (hasInstallments && paidInstallments.length > 0) {
        // Contar comprovantes de todas as parcelas pagas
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
    
    return (
      <div className="mt-3 pt-3 border-t border-neutral-200 bg-success-50 rounded-lg p-3 space-y-2">
        <div className="flex items-center gap-2 mb-2">
          <CheckCircle2 className="h-4 w-4 text-success-600" />
          <span className="text-xs font-semibold text-japhub-black uppercase tracking-wide">
            Informações de Pagamento
          </span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
          {paidSchedule?.executedDate && (
            <div>
              <span className="text-neutral-500">Data de pagamento: </span>
              <span className="font-medium text-japhub-black">
                {new Date(paidSchedule.executedDate).toLocaleDateString('pt-BR')}
              </span>
            </div>
          )}
          
          <div>
            <span className="text-neutral-500">Valor pago: </span>
            <span className="font-medium text-success-700">
              {formatCurrencyBRL(totalPaidAmount)}
            </span>
          </div>
          
          {hasInstallments && (
            <div>
              <span className="text-neutral-500">Parcelas pagas: </span>
              <span className="font-medium text-japhub-black">
                {paidInstallments.length} de {request.installments!.length}
              </span>
            </div>
          )}
          
          <div>
            <span className="text-neutral-500">Comprovantes: </span>
            <span className="font-medium text-japhub-black">
              {receiptsCount} arquivo(s)
            </span>
          </div>
        </div>
        
        {hasInstallments && !allPaid && (
          <div className="mt-2 pt-2 border-t border-neutral-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 text-warning-600" />
              <span className="text-xs text-warning-700 font-medium">
                Pagamento parcial: {paidInstallments.length} de {request.installments!.length} parcelas pagas
              </span>
            </div>
          </div>
        )}
        
        {allPaid && (
          <div className="mt-2 pt-2 border-t border-neutral-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-success-600" />
              <span className="text-xs text-success-700 font-medium">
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

