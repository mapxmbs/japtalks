import { memo } from 'react';
import clsx from 'clsx';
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
import {
  complianceCardFrame,
  compliancePanelMuted,
} from '../../../../modules/jappay/complianceUi';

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
  const dense = isComplianceView;

  const isRejected = request.status === 'COMPLIANCE_REJECTED';

  const borderColor = wasEditedAfterReview
    ? 'border-l-info-500'
    : isRejected
      ? 'border-l-error-500'
      : 'border-l-warning-500';
  const accentBar = wasEditedAfterReview
    ? 'bg-info-500'
    : isRejected
      ? 'bg-error-500'
      : 'bg-warning-500';
  const iconColor = wasEditedAfterReview
    ? 'text-info-600'
    : isRejected
      ? 'text-error-600'
      : 'text-warning-600';
  const Icon = wasEditedAfterReview
    ? isComplianceView
      ? RefreshCw
      : CheckCircle2
    : isRejected
      ? AlertCircle
      : ShieldAlert;
  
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
    <div
      className={clsx(
        'overflow-hidden border-t border-japhub-gray-medium/20',
        dense ? 'mt-2 pt-2' : 'mt-3 pt-3',
        complianceCardFrame,
        'border-l-4 shadow-sm',
        borderColor
      )}
    >
      <div className={clsx(dense ? 'h-0.5' : 'h-1', 'w-full', accentBar)} aria-hidden />
      <div className={clsx(dense ? 'space-y-2 p-2.5' : 'space-y-4 p-4')}>
        <div className={clsx('flex items-start', dense ? 'gap-2' : 'gap-3')}>
          <span
            className={clsx(
              'flex flex-shrink-0 items-center justify-center rounded-lg bg-japhub-gray-light ring-1 ring-japhub-gray-medium/15',
              dense ? 'h-8 w-8' : 'h-9 w-9'
            )}
          >
            <Icon className={clsx(dense ? 'h-4 w-4' : 'h-5 w-5', iconColor)} strokeWidth={2} />
          </span>
          <div className="min-w-0 flex-1">
            <h4
              className={clsx(
                'font-semibold leading-snug text-japhub-gray-dark',
                dense ? 'text-xs' : 'text-sm',
              )}
            >
              {wasEditedAfterReview
                ? isComplianceView
                  ? 'Reeditada — verificar correções'
                  : 'Corrigida — aguardando nova análise'
                : isRejected
                  ? 'Reprovada em compliance'
                  : 'Pendente em compliance'}
            </h4>
            {reviewDate && lastReview.analyst && (
              <p className="mt-1 text-xs text-japhub-gray-medium">
                Revisado por <span className="font-medium text-japhub-gray-dark">{lastReview.analyst.name}</span>
                {` em ${reviewDate}`}
              </p>
            )}
            {reviewDate && !lastReview.analyst && (
              <p className="mt-1 text-xs text-japhub-gray-medium">Revisado em {reviewDate}</p>
            )}
          </div>
        </div>

        <div className={clsx(compliancePanelMuted, dense ? '!p-2' : '!p-3')}>
          <p
            className={clsx(
              'font-semibold text-japhub-gray-dark',
              dense ? 'mb-1 text-[11px] uppercase tracking-wide' : 'mb-2 text-xs',
            )}
          >
            Checklist
          </p>
          <div className={clsx('grid grid-cols-1 md:grid-cols-2', dense ? 'gap-1' : 'gap-2')}>
            {CHECKLIST_ITEMS.map((item) => {
              const isChecked = lastReview[item.field] === true;
              const isUnchecked = lastReview[item.field] === false;

              return (
                <div
                  key={item.field}
                  className={clsx(
                    'flex items-center gap-1.5 rounded-md border border-japhub-gray-medium/15 bg-white/80 text-japhub-gray-dark',
                    dense ? 'px-2 py-1 text-xs' : 'px-2.5 py-1.5 text-sm',
                  )}
                >
                  {isChecked ? (
                    <CheckCircle2 className={clsx('flex-shrink-0 text-success-600', dense ? 'h-3.5 w-3.5' : 'h-4 w-4')} />
                  ) : isUnchecked ? (
                    <XCircle className={clsx('flex-shrink-0 text-error-600', dense ? 'h-3.5 w-3.5' : 'h-4 w-4')} />
                  ) : (
                    <Circle className={clsx('flex-shrink-0 text-japhub-gray-medium/60', dense ? 'h-3.5 w-3.5' : 'h-4 w-4')} />
                  )}
                  <span
                    className={
                      isChecked
                        ? 'font-medium text-japhub-gray-dark'
                        : isUnchecked
                          ? 'font-medium text-error-800'
                          : 'text-japhub-gray-medium'
                    }
                  >
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {notes && (
          <div className="space-y-2 border-t border-japhub-gray-medium/15 pt-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-japhub-gray-medium" />
              <span className="text-xs font-semibold text-japhub-gray-dark">Observações do analista</span>
            </div>
            <div
              className={clsx(
                'whitespace-pre-wrap rounded-lg border bg-white text-japhub-gray-dark',
                dense ? 'p-2 text-xs' : 'p-3 text-sm',
                isRejected ? 'border-error-200/80' : 'border-japhub-gray-medium/25',
              )}
            >
              {notes}
            </div>
          </div>
        )}

        {!notes && (
          <div className="border-t border-japhub-gray-medium/15 pt-3">
            <p className="text-xs italic leading-relaxed text-japhub-gray-medium">
              {isRejected
                ? 'Nenhuma observação adicional. Use o checklist acima para ver o que precisa ser corrigido.'
                : 'Aguardando revisão completa. Confira o checklist acima.'}
            </p>
          </div>
        )}

        {onEdit && !wasEditedAfterReview && (
          <div className="border-t border-japhub-gray-medium/15 pt-3">
            <p className="mb-2 text-xs font-medium text-japhub-gray-dark">Ação necessária</p>
            <Button
              variant="primary"
              size={dense ? 'sm' : 'md'}
              onClick={onEdit}
              className="w-full font-semibold"
              aria-label="Editar solicitação para corrigir itens pendentes"
            >
              <Edit className={dense ? 'h-4 w-4' : 'h-5 w-5'} />
              Editar solicitação
            </Button>
          </div>
        )}

        {wasEditedAfterReview ? (
          <div className="border-t border-japhub-gray-medium/15 pt-3">
            {isComplianceView ? (
              <div
                className={clsx(
                  'flex items-start rounded-lg border border-info-200/80 bg-info-50/50',
                  dense ? 'gap-2 p-2' : 'gap-3 p-3',
                )}
              >
                <RefreshCw className="mt-0.5 h-4 w-4 flex-shrink-0 text-info-600" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-info-900">Solicitação editada pelo solicitante</p>
                  <p className="mt-1 text-xs leading-relaxed text-info-800/90">
                    Revise novamente os dados e o checklist antes de aprovar.
                  </p>
                </div>
              </div>
            ) : (
              <div
                className={clsx(
                  'flex items-start rounded-lg border border-success-200/80 bg-success-50/40',
                  dense ? 'gap-2 p-2' : 'gap-3 p-3',
                )}
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-success-600" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-success-900">Correção enviada</p>
                  <p className="mt-1 text-xs leading-relaxed text-success-800/90">
                    Aguardando nova análise do compliance. O analista será notificado.
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          !isComplianceView && (
            <div className="border-t border-japhub-gray-medium/15 pt-3">
              <div
                className={clsx(
                  'flex items-start rounded-lg border border-japhub-gray-medium/25 bg-japhub-gray-light/60',
                  dense ? 'gap-2 p-2' : 'gap-3 p-3',
                )}
              >
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-japhub-gray-dark" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-japhub-gray-dark">Como corrigir</p>
                  <p className="mt-1 text-xs leading-relaxed text-japhub-gray-medium">
                    {onEdit
                      ? 'Use Editar para ajustar o checklist. Ao salvar, a solicitação volta ao compliance automaticamente.'
                      : 'Edite a solicitação para corrigir pendências. Ao salvar, ela será reenviada ao compliance.'}
                  </p>
                </div>
              </div>
            </div>
          )
        )}
      </div>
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

