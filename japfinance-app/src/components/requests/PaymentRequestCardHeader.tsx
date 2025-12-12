import { PaymentRequest } from '../../services/types';
import { StatusBadge } from '../ui/StatusBadge';
import { TypeBadge } from '../ui/TypeBadge';
import { DueDatePill } from '../ui/DueDatePill';
import { Button } from '../ui/Button';
import { Clock, Eye } from 'lucide-react';
import { useMemo, useState } from 'react';

interface PaymentRequestCardHeaderProps {
  request: PaymentRequest;
  isHovered: boolean;
  onOpenDetails: () => void;
}

export const PaymentRequestCardHeader = ({
  request,
  isHovered,
  onOpenDetails,
}: PaymentRequestCardHeaderProps) => {
  // Memoizar cálculo de urgência
  const urgency = useMemo(() => {
    if (!request.dueDate) return null;
    const dueDate = new Date(request.dueDate);
    const today = new Date();
    const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return { level: 'overdue', label: 'Vencido', className: 'bg-error-50 text-error-700 border-error-200' };
    if (diffDays <= 3) return { level: 'urgent', label: 'Urgente', className: 'bg-warning-50 text-warning-700 border-warning-200' };
    return null;
  }, [request.dueDate]);

  return (
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-4">
      <div className="flex flex-wrap items-start gap-2">
        <TypeBadge type={request.requestType} />
        <StatusBadge value={request.status} />
        <DueDatePill date={request.dueDate} />
        {urgency && (
          <div className="inline-flex flex-col items-start">
            <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold md:px-2.5 md:py-1 ${urgency.className}`}>
              <Clock className="h-3 w-3 md:h-3.5 md:w-3.5" aria-hidden="true" />
              {urgency.label}
            </span>
            <span className="text-[11px] text-japhub-gray-medium leading-tight mt-1 invisible">Data limite</span>
          </div>
        )}
      </div>
      {/* Ação rápida no hover */}
      <div className={`transition-opacity duration-200 ${isHovered ? 'opacity-100' : 'opacity-0'}`}>
        <Button variant="ghost" size="sm" onClick={onOpenDetails} className="gap-1.5" aria-label="Ver histórico">
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden md:inline">Ver histórico</span>
        </Button>
      </div>
    </header>
  );
};





