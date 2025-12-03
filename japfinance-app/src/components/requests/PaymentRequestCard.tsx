import { PaymentRequest, PaymentSchedule } from '../../services/types';
import { StatusBadge } from '../ui/StatusBadge';
import { TypeBadge } from '../ui/TypeBadge';
import { DueDatePill } from '../ui/DueDatePill';
import { Button } from '../ui/Button';
import { FileText, User, Building2, NotebookPen, Download, X, Edit, Calendar, Clock, MoreVertical, Eye, Check } from 'lucide-react';
import { useState, useRef, useEffect, useMemo } from 'react';
import { formatCurrencyBRL } from '../../utils/transformers';
import { filesApi } from '../../services/japFinanceApi';
import toast from 'react-hot-toast';

interface PaymentRequestCardProps {
  request: PaymentRequest;
  onCompliance?: (request: PaymentRequest) => void;
  onSchedule?: (request: PaymentRequest) => void;
  onExecute?: (schedule: PaymentSchedule, request: PaymentRequest) => void;
  onOpenDetails?: (request: PaymentRequest) => void;
  onCancel?: (request: PaymentRequest) => void;
  onEdit?: (request: PaymentRequest) => void;
  hidePrimaryAction?: boolean;
}

export const PaymentRequestCard = ({
  request,
  onCompliance,
  onSchedule,
  onExecute,
  onOpenDetails,
  onCancel,
  onEdit,
  hidePrimaryAction = false,
}: PaymentRequestCardProps) => {
  const lastBudget = request.budgetChecks?.[0];
  const lastCompliance = request.complianceReviews?.[0];
  const nextActionLabel =
    request.status === 'COMPLIANCE_PENDING'
      ? 'Concluir compliance'
      : request.status === 'AWAITING_SCHEDULING'
      ? 'Programar pagamento'
      : request.status === 'SCHEDULED'
      ? 'Registrar pagamento'
      : 'Detalhes';

  const handlePrimaryAction = () => {
    if (request.status === 'COMPLIANCE_PENDING') {
      onCompliance?.(request);
      return;
    }
    if (request.status === 'AWAITING_SCHEDULING' || request.status === 'COMPLIANCE_APPROVED') {
      onSchedule?.(request);
      return;
    }
    if (request.status === 'SCHEDULED') {
      const schedule = request.schedules?.[0];
      if (schedule) {
        onExecute?.(schedule, request);
        return;
      }
      onSchedule?.(request);
      return;
    }
    onOpenDetails?.(request);
  };

  // Memoizar cálculos de urgência
  const urgency = useMemo(() => {
    if (!request.dueDate) return null;
    const dueDate = new Date(request.dueDate);
    const today = new Date();
    const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    // Mostrar badge de urgência apenas para casos críticos (<= 3 dias ou vencido)
    if (diffDays < 0) return { level: 'overdue', label: 'Vencido', className: 'bg-error-50 text-error-700 border-error-200' };
    if (diffDays <= 3) return { level: 'urgent', label: 'Urgente', className: 'bg-warning-50 text-warning-700 border-warning-200' };
    return null;
  }, [request.dueDate]);

  // Memoizar estados críticos
  const isCritical = useMemo(() => urgency?.level === 'overdue' || urgency?.level === 'urgent', [urgency]);
  const isRejected = useMemo(() => 
    request.status === 'BUDGET_REJECTED' || 
    request.status === 'COMPLIANCE_REJECTED' || 
    request.status === 'CANCELED',
    [request.status]
  );

  // Definir etapas do fluxo
  const flowSteps = useMemo(() => {
    const steps = [
      { id: 'submitted', label: 'Recebida', statuses: ['SUBMITTED'] },
      { id: 'budget', label: 'Orçamento', statuses: ['BUDGET_APPROVED', 'BUDGET_WARNING', 'BUDGET_REJECTED'] },
      { id: 'compliance', label: 'Compliance', statuses: ['COMPLIANCE_PENDING', 'COMPLIANCE_APPROVED', 'COMPLIANCE_REJECTED'] },
      { id: 'scheduling', label: 'Programação', statuses: ['AWAITING_SCHEDULING', 'COMPLIANCE_APPROVED'] },
      { id: 'scheduled', label: 'Agendado', statuses: ['SCHEDULED'] },
      { id: 'paid', label: 'Pago', statuses: ['PAID', 'CLOSED'] },
    ];

    // Determinar etapa atual
    const currentStepIndex = steps.findIndex(step => 
      step.statuses.includes(request.status as any)
    );

    return steps.map((step, index) => {
      const isCompleted = index < currentStepIndex;
      const isActive = index === currentStepIndex;
      const isPending = index > currentStepIndex;

      return {
        ...step,
        isCompleted,
        isActive,
        isPending,
      };
    });
  }, [request.status]);

  // Memoizar formatações de data
  const formattedCreatedAt = useMemo(
    () => new Date(request.createdAt).toLocaleDateString('pt-BR'),
    [request.createdAt]
  );

  const formattedScheduledDate = useMemo(
    () => request.schedules?.[0] ? new Date(request.schedules[0].scheduledDate).toLocaleDateString('pt-BR') : null,
    [request.schedules]
  );

  const formattedAmount = useMemo(
    () => formatCurrencyBRL(request.amount ?? request.grossAmount),
    [request.amount, request.grossAmount]
  );

  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const actionsMenuRef = useRef<HTMLDivElement>(null);

  // Fechar menu ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
        setShowActionsMenu(false);
      }
    };

    if (showActionsMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showActionsMenu]);

  // Contar ações secundárias disponíveis
  const hasEditAction = request.status !== 'CANCELED' && 
                        request.status !== 'PAID' && 
                        request.status !== 'CLOSED' &&
                        !(request.complianceReviews?.[0]?.status === 'APPROVED');
  const hasCancelAction = request.status !== 'CANCELED' && 
                          request.status !== 'PAID' && 
                          request.status !== 'CLOSED';
  const secondaryActionsCount = (hasEditAction ? 1 : 0) + (hasCancelAction ? 1 : 0) + 1; // +1 para "Detalhar fluxo"

  return (
    <div 
      className={`card-surface overflow-hidden p-4 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 md:p-5 relative ${
        isCritical 
          ? 'border-l-4 border-l-warning-500 bg-gradient-to-r from-warning-50/30 to-transparent' 
          : isRejected
          ? 'border-l-4 border-l-error-500 bg-gradient-to-r from-error-50/30 to-transparent'
          : urgency?.level === 'soon'
          ? 'border-l-4 border-l-info-500 bg-gradient-to-r from-info-50/20 to-transparent'
          : ''
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex flex-col gap-4 md:gap-5">
        {/* Header - Badges e Ação Secundária */}
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-4">
          <div className="flex flex-wrap items-start gap-2">
            <TypeBadge type={request.requestType} />
            <StatusBadge value={request.status} />
            <DueDatePill date={request.dueDate} />
            {urgency && (
              <div className="inline-flex flex-col items-start">
                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold md:px-2.5 md:py-1 ${urgency.className}`}>
                  <Clock className="h-3 w-3 md:h-3.5 md:w-3.5" />
                  {urgency.label}
                </span>
                <span className="text-[11px] text-japhub-gray-medium leading-tight mt-1 invisible">Data limite</span>
              </div>
            )}
          </div>
          {/* Ação rápida no hover */}
          <div className={`transition-opacity duration-200 ${isHovered ? 'opacity-100' : 'opacity-0'}`}>
            <Button variant="ghost" size="sm" onClick={() => onOpenDetails?.(request)} className="gap-1.5">
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Ver histórico</span>
            </Button>
          </div>
        </header>

        {/* Conteúdo Principal - Título e Descrição */}
        <section className="space-y-4">
          <div className="space-y-2">
            <h3 
              className="font-sans text-lg font-bold text-japhub-black leading-tight md:text-xl truncate"
              title={request.expenseType}
            >
              {request.expenseType}
            </h3>
            {request.description && (
              <p 
                className="text-sm leading-relaxed text-japhub-gray-medium line-clamp-2 cursor-help"
                title={request.description}
              >
                {request.description}
              </p>
            )}
          </div>

          {/* Informações Principais - Grid Responsivo */}
          <div className="grid gap-4 md:gap-5 md:grid-cols-2">
            {/* Coluna Esquerda - Metadados */}
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <span 
                  className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-japhub-gray-medium shadow-sm transition-colors hover:border-neutral-300 hover:bg-neutral-50 md:gap-1.5 md:px-2.5 md:py-1.5 md:text-sm cursor-help"
                  title={request.requester?.name ?? 'Solicitante'}
                >
                  <User className="h-3 w-3 flex-shrink-0 md:h-3.5 md:w-3.5" />
                  <span className="truncate max-w-[100px] md:max-w-[120px]">{request.requester?.name ?? 'Solicitante'}</span>
                </span>
                <span 
                  className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-japhub-gray-medium shadow-sm transition-colors hover:border-neutral-300 hover:bg-neutral-50 md:gap-1.5 md:px-2.5 md:py-1.5 md:text-sm"
                  title={`Centro de custo: ${request.costCenter}`}
                >
                  <Building2 className="h-3 w-3 flex-shrink-0 md:h-3.5 md:w-3.5" />
                  {request.costCenter}
                </span>
                {request.documentNumber && (
                  <span 
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-japhub-gray-medium shadow-sm transition-colors hover:border-neutral-300 hover:bg-neutral-50 md:gap-1.5 md:px-2.5 md:py-1.5 md:text-sm"
                    title={`Documento: ${request.documentNumber}`}
                  >
                    <NotebookPen className="h-3 w-3 flex-shrink-0 md:h-3.5 md:w-3.5" />
                    {request.documentNumber}
                  </span>
                )}
                {request.attachments && request.attachments.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-info-200 bg-info-50 px-2 py-1 text-xs font-semibold text-info-700 shadow-sm transition-colors hover:bg-info-100 hover:border-info-300 md:gap-1.5 md:px-2.5 md:py-1.5 md:text-sm">
                    <FileText className="h-3 w-3 flex-shrink-0 md:h-3.5 md:w-3.5" />
                    {request.attachments.length} anexo{request.attachments.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>
            </div>

            {/* Coluna Direita - Valores e Status */}
            <div className="relative overflow-hidden rounded-lg border-2 border-neutral-200 bg-gradient-to-br from-white via-white to-neutral-50/60 p-3 shadow-md md:rounded-xl md:p-4">
              {/* Decorações sutis nos cantos */}
              <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-info-100/30 blur-2xl md:-right-6 md:-top-6 md:h-20 md:w-20" />
              <div className="absolute -left-3 -bottom-3 h-12 w-12 rounded-full bg-japhub-gray-light/20 blur-xl md:h-16 md:w-16" />
              
              <dl className="relative space-y-3">
                {/* Valor Principal - Destacado */}
                <div className="space-y-1 border-b border-neutral-100 pb-3">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">Valor</dt>
                  <dd className="text-xl font-bold text-japhub-black md:text-2xl">
                    {formattedAmount}
                  </dd>
                </div>
                
                {/* Informações Secundárias */}
                <div className="space-y-2">
                  {request.supplierName && (
                    <div className="flex items-center justify-between rounded-lg bg-white/60 px-2 py-1 md:px-2.5 md:py-1.5">
                      <dt className="flex items-center gap-1 text-xs font-medium text-japhub-gray-medium md:gap-1.5">
                        <Building2 className="h-3 w-3 md:h-3.5 md:w-3.5" />
                        Fornecedor
                      </dt>
                      <dd className="text-xs font-semibold text-japhub-black truncate max-w-[100px] md:max-w-[120px]" title={request.supplierName}>
                        {request.supplierName}
                      </dd>
                    </div>
                  )}
                  {request.schedules && request.schedules.length > 0 && (
                    <div className="flex items-center justify-between rounded-lg bg-white/60 px-2 py-1 md:px-2.5 md:py-1.5">
                      <dt className="flex items-center gap-1 text-xs font-medium text-japhub-gray-medium md:gap-1.5">
                        <Calendar className="h-3 w-3 md:h-3.5 md:w-3.5" />
                        Programado
                      </dt>
                      <dd className="text-xs font-semibold text-japhub-black">
                        {formattedScheduledDate}
                      </dd>
                    </div>
                  )}
                </div>
                
                {/* Status de Aprovação */}
                {(lastBudget || lastCompliance) && (
                  <div className="space-y-2 border-t border-neutral-100 pt-3">
                    {lastBudget && (
                      <div className="flex items-center justify-between rounded-lg bg-neutral-50/80 px-2 py-1 text-xs md:px-2.5 md:py-1.5">
                        <span className="font-medium text-japhub-gray-medium">Orçamento</span>
                        <span className="font-semibold text-japhub-black">{lastBudget.status}</span>
                      </div>
                    )}
                    {lastCompliance && (
                      <div className="flex items-center justify-between rounded-lg bg-neutral-50/80 px-2 py-1 text-xs md:px-2.5 md:py-1.5">
                        <span className="font-medium text-japhub-gray-medium">Compliance</span>
                        <span className="font-semibold text-japhub-black">{lastCompliance.status}</span>
                      </div>
                    )}
                  </div>
                )}
              </dl>
            </div>
          </div>
        </section>

        {/* Footer - Anexos e Ações */}
        <footer className="flex flex-col gap-3 border-t border-neutral-100 pt-4">
          {/* Indicador de Etapas do Fluxo */}
          {!isRejected && request.status !== 'CANCELED' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-japhub-gray-medium">Progresso do fluxo</span>
              </div>
              <div className="relative flex items-start">
                {flowSteps.map((step, index) => (
                  <div key={step.id} className="flex flex-col items-center flex-1 relative">
                    {/* Container do círculo e linha */}
                    <div className="relative w-full flex items-center mb-1.5">
                      {/* Círculo da etapa */}
                      <div className="relative z-10 flex-shrink-0">
                        <div
                          className={`flex items-center justify-center w-7 h-7 rounded-full border-2 transition-all duration-300 ${
                            step.isCompleted
                              ? 'bg-success-500 border-success-500 text-white shadow-sm'
                              : step.isActive
                              ? 'bg-info-500 border-info-500 text-white ring-2 ring-info-200 shadow-md scale-110'
                              : 'bg-white border-neutral-300 text-neutral-400'
                          }`}
                        >
                          {step.isCompleted ? (
                            <Check className="h-4 w-4" strokeWidth={2.5} />
                          ) : (
                            <span className="text-xs font-bold">{index + 1}</span>
                          )}
                        </div>
                      </div>
                      {/* Linha conectora */}
                      {index < flowSteps.length - 1 && (
                        <div
                          className={`flex-1 h-0.5 mx-1 transition-all duration-300 ${
                            step.isCompleted ? 'bg-success-500' : 'bg-neutral-200'
                          }`}
                        />
                      )}
                    </div>
                    {/* Label da etapa */}
                    <span
                      className={`text-[10px] font-medium text-center leading-tight px-0.5 ${
                        step.isActive
                          ? 'text-info-700 font-semibold'
                          : step.isCompleted
                          ? 'text-success-700'
                          : 'text-neutral-400'
                      }`}
                      title={step.label}
                    >
                      {step.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Anexos e Data */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-japhub-gray-medium">
              <span>Solicitado em {formattedCreatedAt}</span>
              {request.attachments && request.attachments.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {request.attachments.slice(0, 3).map((attachment) => (
                    <button
                      key={attachment.id}
                      onClick={async () => {
                        try {
                          const blob = await filesApi.downloadFile(attachment.id);
                          const url = window.URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = attachment.originalName;
                          document.body.appendChild(a);
                          a.click();
                          window.URL.revokeObjectURL(url);
                          document.body.removeChild(a);
                        } catch (error) {
                          toast.error('Erro ao baixar arquivo');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-info-200 bg-info-50 px-2.5 py-1.5 text-xs font-medium text-info-700 transition-all hover:bg-info-100 hover:border-info-300 hover:shadow-md active:scale-95 min-h-[32px] md:px-3 md:py-2 md:min-h-[36px]"
                      title={`Baixar: ${attachment.originalName}`}
                      aria-label={`Baixar anexo ${attachment.originalName}`}
                    >
                      <FileText className="h-3.5 w-3.5 flex-shrink-0 md:h-4 md:w-4" />
                      <span className="max-w-[90px] truncate md:max-w-[110px]">{attachment.originalName}</span>
                      <Download className="h-3.5 w-3.5 flex-shrink-0 md:h-4 md:w-4" />
                    </button>
                  ))}
                  {request.attachments.length > 3 && (
                    <span className="text-xs text-japhub-gray-medium">
                      +{request.attachments.length - 3} mais
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Ações - Hierarquia Clara */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Ações Secundárias - Agrupadas */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Em mobile ou quando há muitas ações, usar menu dropdown */}
              {secondaryActionsCount > 2 ? (
                <div className="relative flex-shrink-0" ref={actionsMenuRef}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowActionsMenu(!showActionsMenu)}
                    className="gap-1.5 flex-shrink-0"
                  >
                    <MoreVertical className="h-4 w-4 flex-shrink-0" />
                    <span>Mais ações</span>
                  </Button>
                  {showActionsMenu && (
                    <div className="absolute left-0 bottom-full mb-2 z-10 w-48 rounded-lg border border-neutral-200 bg-white shadow-lg py-1 animate-fade-in">
                      <button
                        onClick={() => {
                          onOpenDetails?.(request);
                          setShowActionsMenu(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-japhub-gray-medium hover:bg-neutral-50 flex items-center gap-2"
                      >
                        <FileText className="h-4 w-4" />
                        Detalhar fluxo
                      </button>
                      {hasEditAction && (
                        <button
                          onClick={() => {
                            onEdit?.(request);
                            setShowActionsMenu(false);
                          }}
                          className="w-full px-4 py-2 text-left text-sm text-info-600 hover:bg-info-50 flex items-center gap-2"
                        >
                          <Edit className="h-4 w-4" />
                          Editar
                        </button>
                      )}
                      {hasCancelAction && (
                        <button
                          onClick={() => {
                            onCancel?.(request);
                            setShowActionsMenu(false);
                          }}
                          className="w-full px-4 py-2 text-left text-sm text-error-600 hover:bg-error-50 flex items-center gap-2"
                        >
                          <X className="h-4 w-4" />
                          Cancelar
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                // Mostrar botões individuais quando há poucas ações
                <>
                  <Button variant="ghost" size="sm" onClick={() => onOpenDetails?.(request)}>
                    Detalhar fluxo
                  </Button>
                  {hasEditAction && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit?.(request)}
                      className="text-info-600 border-info-200 hover:bg-info-50"
                    >
                      <Edit className="h-3.5 w-3.5 md:h-4 md:w-4" />
                      Editar
                    </Button>
                  )}
                  {hasCancelAction && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onCancel?.(request)}
                      className="text-error-600 border-error-200 hover:bg-error-50"
                    >
                      <X className="h-3.5 w-3.5 md:h-4 md:w-4" />
                      Cancelar
                    </Button>
                  )}
                </>
              )}
            </div>
            {/* Ação Primária - Destacada */}
            {!hidePrimaryAction && (
              <Button 
                size="md" 
                onClick={handlePrimaryAction} 
                className="font-semibold shadow-md hover:shadow-lg min-w-[140px] justify-center"
              >
                {nextActionLabel}
              </Button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
};

