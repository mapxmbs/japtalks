import { memo } from 'react';
import { PaymentRequest, ComplianceReview } from '../../../../services/types';
import { 
  AlertCircle, 
  CheckCircle2, 
  XCircle,
  Circle,
  ShieldAlert,
  FileText
} from 'lucide-react';

interface ComplianceFeedbackSectionProps {
  request: PaymentRequest;
}

interface ChecklistItem {
  field: keyof Pick<
    ComplianceReview,
    'invoiceValid' | 'cnpjValid' | 'contractAttached' | 'documentsComplete' | 'policyCompliant' | 'bankDataVerified'
  >;
  label: string;
}

const CHECKLIST_ITEMS: ChecklistItem[] = [
  { field: 'invoiceValid', label: 'Nota fiscal válida' },
  { field: 'cnpjValid', label: 'CNPJ ativo e regular' },
  { field: 'contractAttached', label: 'Contrato / pedido anexado' },
  { field: 'documentsComplete', label: 'Documentação completa' },
  { field: 'policyCompliant', label: 'Aderência às políticas internas' },
  { field: 'bankDataVerified', label: 'Dados bancários conferidos' },
];

export const ComplianceFeedbackSection = memo(({ request }: ComplianceFeedbackSectionProps) => {
  // Verificar se deve exibir (apenas para status REJECTED ou PENDING)
  const shouldShow = request.status === 'COMPLIANCE_REJECTED' || 
                     request.status === 'COMPLIANCE_PENDING';
  
  if (!shouldShow) return null;
  
  // Pegar última revisão de compliance
  const lastReview = request.complianceReviews?.[0];
  
  if (!lastReview) return null;
  
  // Determinar cores e ícones baseados no status
  const isRejected = request.status === 'COMPLIANCE_REJECTED';
  const borderColor = isRejected ? 'border-l-error-500' : 'border-l-warning-500';
  const bgColor = isRejected ? 'bg-error-50' : 'bg-warning-50';
  const iconColor = isRejected ? 'text-error-600' : 'text-warning-600';
  const titleColor = isRejected ? 'text-error-700' : 'text-warning-700';
  const Icon = isRejected ? AlertCircle : ShieldAlert;
  
  // Pegar observações (prioridade: review.notes > request.complianceNotes)
  const notes = lastReview.notes || request.complianceNotes;
  
  // Formatar data da revisão
  const reviewDate = lastReview.reviewedAt 
    ? new Date(lastReview.reviewedAt).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : null;
  
  return (
    <div className={`mt-3 pt-3 border-t border-neutral-200 ${bgColor} rounded-lg p-4 border-l-4 ${borderColor} space-y-3`}>
      {/* Cabeçalho */}
      <div className="flex items-start gap-2">
        <Icon className={`h-5 w-5 ${iconColor} flex-shrink-0 mt-0.5`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-sm font-semibold ${titleColor} uppercase tracking-wide`}>
              {isRejected ? 'Solicitação Reprovada em Compliance' : 'Solicitação Pendente em Compliance'}
            </span>
          </div>
          {reviewDate && lastReview.analyst && (
            <div className="text-xs text-neutral-600">
              Revisado por <span className="font-medium">{lastReview.analyst.name}</span>
              {reviewDate && ` em ${reviewDate}`}
            </div>
          )}
          {reviewDate && !lastReview.analyst && (
            <div className="text-xs text-neutral-600">
              Revisado em {reviewDate}
            </div>
          )}
        </div>
      </div>
      
      {/* Checklist */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-neutral-700 uppercase tracking-wide">
          Checklist de Compliance
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {CHECKLIST_ITEMS.map((item) => {
            const isChecked = lastReview[item.field] === true;
            const isUnchecked = lastReview[item.field] === false;
            
            return (
              <div 
                key={item.field} 
                className="flex items-center gap-2 text-sm"
              >
                {isChecked ? (
                  <CheckCircle2 className="h-4 w-4 text-success-600 flex-shrink-0" />
                ) : isUnchecked ? (
                  <XCircle className="h-4 w-4 text-error-600 flex-shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-neutral-400 flex-shrink-0" />
                )}
                <span className={`${
                  isChecked ? 'text-success-700' : 
                  isUnchecked ? 'text-error-700' : 
                  'text-neutral-600'
                }`}>
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      
      {/* Observações */}
      {notes && (
        <div className="pt-2 border-t border-neutral-200 space-y-1">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-neutral-500" />
            <span className="text-xs font-semibold text-neutral-700 uppercase tracking-wide">
              Observações do Analista
            </span>
          </div>
          <div className={`text-sm text-neutral-800 whitespace-pre-wrap bg-white rounded-md p-3 border border-neutral-200 ${
            isRejected ? 'border-error-200' : 'border-warning-200'
          }`}>
            {notes}
          </div>
        </div>
      )}
      
      {/* Mensagem quando não há observações */}
      {!notes && (
        <div className="pt-2 border-t border-neutral-200">
          <div className="text-xs text-neutral-600 italic">
            {isRejected 
              ? 'Nenhuma observação adicional foi registrada. Verifique os itens do checklist acima para identificar o que precisa ser corrigido.'
              : 'Aguardando revisão completa. Verifique os itens do checklist acima.'}
          </div>
        </div>
      )}
      
      {/* Mensagem informativa sobre reenvio automático */}
      <div className="pt-2 border-t border-neutral-200">
        <div className="flex items-start gap-2 p-2 bg-info-50 rounded-md border border-info-200">
          <AlertCircle className="h-4 w-4 text-info-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-xs text-info-800 font-medium mb-1">
              Como corrigir esta solicitação
            </p>
            <p className="text-xs text-info-700">
              Clique no botão <strong>Editar</strong> acima para corrigir os itens pendentes. 
              Após salvar as alterações, a solicitação será <strong>reenviada automaticamente</strong> para compliance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}, (prevProps, nextProps) => {
  // Comparação customizada para evitar re-renders desnecessários
  return (
    prevProps.request.id === nextProps.request.id &&
    prevProps.request.status === nextProps.request.status &&
    prevProps.request.complianceReviews?.[0]?.id === nextProps.request.complianceReviews?.[0]?.id &&
    prevProps.request.complianceReviews?.[0]?.notes === nextProps.request.complianceReviews?.[0]?.notes &&
    prevProps.request.complianceNotes === nextProps.request.complianceNotes
  );
});

ComplianceFeedbackSection.displayName = 'ComplianceFeedbackSection';

