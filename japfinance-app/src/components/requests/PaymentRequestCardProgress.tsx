import { PaymentRequest } from '../../services/types';
import { Check } from 'lucide-react';
import { useMemo } from 'react';

interface PaymentRequestCardProgressProps {
  request: PaymentRequest;
}

export const PaymentRequestCardProgress = ({ request }: PaymentRequestCardProgressProps) => {
  const flowSteps = useMemo(() => {
    const steps = [
      { id: 'submitted', label: 'Recebida', statuses: ['SUBMITTED'] },
      { id: 'budget', label: 'Orçamento', statuses: ['BUDGET_APPROVED', 'BUDGET_WARNING', 'BUDGET_REJECTED'] },
      { id: 'compliance', label: 'Compliance', statuses: ['COMPLIANCE_PENDING', 'COMPLIANCE_APPROVED', 'COMPLIANCE_REJECTED'] },
      { id: 'scheduling', label: 'Programação', statuses: ['AWAITING_SCHEDULING', 'COMPLIANCE_APPROVED'] },
      { id: 'scheduled', label: 'Agendado', statuses: ['SCHEDULED'] },
      { id: 'paid', label: 'Pago', statuses: ['PAID', 'CLOSED'] },
    ];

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

  const isRejected = request.status === 'BUDGET_REJECTED' || 
                     request.status === 'COMPLIANCE_REJECTED' || 
                     request.status === 'CANCELED';

  if (isRejected || request.status === 'CANCELED') {
    return null;
  }

  return (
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
                      : 'bg-white border-japhub-gray-medium/30 text-japhub-gray-medium/70'
                  }`}
                  aria-label={`Etapa ${index + 1}: ${step.label} - ${step.isCompleted ? 'Concluída' : step.isActive ? 'Atual' : 'Pendente'}`}
                >
                  {step.isCompleted ? (
                    <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <span className="text-xs font-bold" aria-hidden="true">{index + 1}</span>
                  )}
                </div>
              </div>
              {/* Linha conectora */}
              {index < flowSteps.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mx-1 transition-all duration-300 ${
                    step.isCompleted ? 'bg-success-500' : 'bg-japhub-gray-light'
                  }`}
                  aria-hidden="true"
                />
              )}
            </div>
            {/* Label da etapa */}
            <span
              className={`text-xs font-medium text-center leading-tight px-0.5 ${
                step.isActive
                  ? 'text-info-700 font-semibold'
                  : step.isCompleted
                  ? 'text-success-700'
                  : 'text-japhub-gray-medium/70'
              }`}
              title={step.label}
            >
              {step.label}
            </span>
          </div>
        ))}
    </div>
  );
};











