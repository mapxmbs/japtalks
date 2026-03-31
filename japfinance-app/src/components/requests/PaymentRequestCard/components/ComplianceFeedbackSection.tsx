import { memo } from 'react';
import { PaymentRequest, ComplianceReview } from '../../../../services/types';
import { 
  AlertCircle, 
  CheckCircle2, 
  XCircle,
  Circle,
  ShieldAlert,
  FileText,
  Edit,
  RefreshCw
} from 'lucide-react';
import { Button } from '../../../ui/Button';
import { ViewContext } from './ContextualInfoSection';

interface ComplianceFeedbackSectionProps {
  request: PaymentRequest;
  onEdit?: () => void;
  viewContext?: ViewContext;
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

export const ComplianceFeedbackSection = memo(({ request, onEdit, viewContext }: ComplianceFeedbackSectionProps) => {
  // Verificar se deve exibir (apenas para status REJECTED ou PENDING)
  const shouldShow = request.status === 'COMPLIANCE_REJECTED' || 
                     request.status === 'COMPLIANCE_PENDING';
  
  if (!shouldShow) return null;
  
  // Pegar última revisão de compliance
  const lastReview = request.complianceReviews?.[0];
  
  if (!lastReview) return null;
  
  // Verificar se a solicitação foi editada APÓS a última revisão de compliance
  // IMPORTANTE: Só consideramos "corrigida" se:
  // 1. O status atual é COMPLIANCE_PENDING (significa que foi editada e o status mudou)
  // 2. E a última revisão foi REJECTED (foi reprovada antes e agora está aguardando nova análise)
  // Se o status atual é COMPLIANCE_REJECTED, NÃO foi corrigida (ou foi reprovada novamente após correção)
  const lastReviewDate = lastReview.reviewedAt ? new Date(lastReview.reviewedAt) : null;
  const lastUpdatedDate = request.updatedAt ? new Date(request.updatedAt) : null;
  const wasEditedAfterReviewByDate = lastReviewDate && lastUpdatedDate && lastUpdatedDate > lastReviewDate;
  
  // A solicitação só está "corrigida e aguardando" se:
  // - O status atual é COMPLIANCE_PENDING (não REJECTED)
  // - E a última revisão foi REJECTED (indicando que foi corrigida após reprovação)
  // - E foi editada após essa revisão
  const wasEditedAfterReview = request.status === 'COMPLIANCE_PENDING' && 
                                lastReview.status === 'REJECTED' && 
                                wasEditedAfterReviewByDate;
  
  // Se estamos na tela de compliance (analista) e a solicitação foi editada,
  // mostrar uma mensagem específica para o analista
  const isComplianceView = viewContext === 'compliance';
  
  // Determinar cores e ícones baseados no status
  const isRejected = request.status === 'COMPLIANCE_REJECTED';
  
  // Se foi editado após a revisão, usar cores de "aguardando nova análise"
  const borderColor = wasEditedAfterReview ? 'border-l-info-500' : (isRejected ? 'border-l-error-500' : 'border-l-warning-500');
  const bgColor = wasEditedAfterReview ? 'bg-info-50' : (isRejected ? 'bg-error-50' : 'bg-warning-50');
  const iconColor = wasEditedAfterReview ? 'text-info-600' : (isRejected ? 'text-error-600' : 'text-warning-600');
  const titleColor = wasEditedAfterReview ? 'text-info-700' : (isRejected ? 'text-error-700' : 'text-warning-700');
  const Icon = wasEditedAfterReview ? (isComplianceView ? RefreshCw : CheckCircle2) : (isRejected ? AlertCircle : ShieldAlert);
  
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
    <div className={`mt-3 pt-3 border-t border-japhub-gray-light ${bgColor} rounded-lg p-4 border-l-4 ${borderColor} space-y-3`}>
      {/* Cabeçalho */}
      <div className="flex items-start gap-2">
        <Icon className={`h-5 w-5 ${iconColor} flex-shrink-0 mt-0.5`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-sm font-semibold ${titleColor} uppercase tracking-wide`}>
              {wasEditedAfterReview 
                ? (isComplianceView 
                    ? 'Solicitação Reeditada - Verificar Correções' 
                    : 'Solicitação Corrigida - Aguardando Nova Análise')
                : (isRejected ? 'Solicitação Reprovada em Compliance' : 'Solicitação Pendente em Compliance')}
            </span>
          </div>
          {reviewDate && lastReview.analyst && (
            <div className="text-xs text-japhub-gray-medium">
              Revisado por <span className="font-medium">{lastReview.analyst.name}</span>
              {reviewDate && ` em ${reviewDate}`}
            </div>
          )}
          {reviewDate && !lastReview.analyst && (
            <div className="text-xs text-japhub-gray-medium">
              Revisado em {reviewDate}
            </div>
          )}
        </div>
      </div>
      
      {/* Checklist */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-japhub-gray-dark uppercase tracking-wide">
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
                  <Circle className="h-4 w-4 text-japhub-gray-medium/70 flex-shrink-0" />
                )}
                <span className={`${
                  isChecked ? 'text-success-700' : 
                  isUnchecked ? 'text-error-700' : 
                  'text-japhub-gray-medium'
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
        <div className="pt-2 border-t border-japhub-gray-light space-y-1">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-japhub-gray-medium" />
            <span className="text-xs font-semibold text-japhub-gray-dark uppercase tracking-wide">
              Observações do Analista
            </span>
          </div>
          <div className={`text-sm text-japhub-gray-dark whitespace-pre-wrap bg-white rounded-md p-3 border border-japhub-gray-light ${
            isRejected ? 'border-error-200' : 'border-warning-200'
          }`}>
            {notes}
          </div>
        </div>
      )}
      
      {/* Mensagem quando não há observações */}
      {!notes && (
        <div className="pt-2 border-t border-japhub-gray-light">
          <div className="text-xs text-japhub-gray-medium italic">
            {isRejected 
              ? 'Nenhuma observação adicional foi registrada. Verifique os itens do checklist acima para identificar o que precisa ser corrigido.'
              : 'Aguardando revisão completa. Verifique os itens do checklist acima.'}
          </div>
        </div>
      )}
      
      {/* Botão Editar - só mostra se NÃO foi editado após a revisão */}
      {onEdit && !wasEditedAfterReview && (
        <div className="pt-3 border-t border-japhub-gray-light">
          <div className="mb-2">
            <p className="text-xs font-medium text-japhub-gray-dark mb-2">
              Ação necessária
            </p>
            <Button
              variant="primary"
              size="md"
              onClick={onEdit}
              className="w-full font-semibold shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
              aria-label="Editar solicitação para corrigir itens pendentes"
            >
              <Edit className="h-5 w-5" />
              Editar Solicitação
            </Button>
          </div>
        </div>
      )}

      {/* Mensagem quando foi editado após a revisão */}
      {wasEditedAfterReview ? (
        <div className="pt-3 border-t border-japhub-gray-light">
          {isComplianceView ? (
            /* Mensagem para o ANALISTA de compliance */
            <div className="flex items-start gap-2 p-3 bg-info-50 rounded-md border border-info-200">
              <RefreshCw className="h-4 w-4 text-info-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs text-info-800 font-semibold mb-1">
                  ⟳ Solicitação foi editada pelo solicitante
                </p>
                <p className="text-xs text-info-700 leading-relaxed">
                  O solicitante corrigiu esta solicitação após o feedback. Por favor, revise novamente os dados e o checklist antes de aprovar.
                </p>
              </div>
            </div>
          ) : (
            /* Mensagem para o SOLICITANTE */
            <div className="flex items-start gap-2 p-3 bg-success-50 rounded-md border border-success-200">
              <CheckCircle2 className="h-4 w-4 text-success-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs text-success-800 font-semibold mb-1">
                  ✓ Solicitação corrigida com sucesso
                </p>
                <p className="text-xs text-success-700 leading-relaxed">
                  A solicitação foi editada e está aguardando nova análise do compliance. O analista será notificado automaticamente.
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Mensagem informativa sobre reenvio automático - só mostra para o solicitante se ainda não foi editado */
        !isComplianceView && (
          <div className="pt-3 border-t border-japhub-gray-light">
            <div className="flex items-start gap-2 p-3 bg-info-50 rounded-md border border-info-200">
              <AlertCircle className="h-4 w-4 text-info-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs text-info-800 font-semibold mb-1.5">
                  Como corrigir esta solicitação
                </p>
                <p className="text-xs text-info-700 leading-relaxed">
                  {onEdit 
                    ? 'Use o botão Editar acima para corrigir os itens pendentes do checklist. Após salvar as alterações, a solicitação será reenviada automaticamente para compliance.'
                    : 'Edite a solicitação para corrigir os itens pendentes do checklist. Após salvar as alterações, a solicitação será reenviada automaticamente para compliance.'}
                </p>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}, (prevProps, nextProps) => {
  // Comparação customizada para evitar re-renders desnecessários
  return (
    prevProps.request.id === nextProps.request.id &&
    prevProps.request.status === nextProps.request.status &&
    prevProps.request.updatedAt === nextProps.request.updatedAt &&
    prevProps.request.complianceReviews?.[0]?.id === nextProps.request.complianceReviews?.[0]?.id &&
    prevProps.request.complianceReviews?.[0]?.notes === nextProps.request.complianceReviews?.[0]?.notes &&
    prevProps.request.complianceReviews?.[0]?.reviewedAt === nextProps.request.complianceReviews?.[0]?.reviewedAt &&
    prevProps.request.complianceNotes === nextProps.request.complianceNotes &&
    prevProps.onEdit === nextProps.onEdit &&
    prevProps.viewContext === nextProps.viewContext
  );
});

ComplianceFeedbackSection.displayName = 'ComplianceFeedbackSection';

