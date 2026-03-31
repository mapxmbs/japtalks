import type { ReactNode } from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { PaymentRequest } from '../../services/types';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatCurrencyBRL } from '../../utils/transformers';
import { Maximize2 } from 'lucide-react';

interface TableExpandedRowContentProps {
  request: PaymentRequest;
  onOpenDetails: () => void;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className={clsx(DesignTokens.typography.bodySmall, 'font-medium uppercase tracking-wide text-japhub-gray-medium')}>
        {label}
      </p>
      <div className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5 text-japhub-gray-dark')}>{children}</div>
    </div>
  );
}

export function TableExpandedRowContent({ request, onOpenDetails }: TableExpandedRowContentProps) {
  const description = request.description?.trim();
  const itemLabel =
    request.expenseItem?.item || request.item || request.expenseItem?.code || '—';

  return (
    <div
      className={clsx(
        'border-t border-japhub-gray-light',
        'bg-gradient-to-b from-japhub-gray-light/90 to-japhub-gray-light/50',
        'px-4 py-3 sm:px-5'
      )}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="ID completo">
          <span className="font-sans tabular-nums text-xs text-japhub-gray-dark">{request.id}</span>
        </Field>
        <Field label="Atualizado em">
          {format(new Date(request.updatedAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
        </Field>
        <Field label="Valor (bruto)">
          <span className="font-semibold tabular-nums">{formatCurrencyBRL(request.grossAmount)}</span>
        </Field>
        <Field label="Item / despesa">
          <span className="line-clamp-2">{itemLabel}</span>
        </Field>
      </div>

      {description && (
        <div className="mt-3 rounded-xl border-0 bg-white/80 px-3 py-2 shadow-sm">
          <p className={clsx(DesignTokens.typography.bodySmall, 'font-medium text-japhub-gray-medium')}>Descrição</p>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 text-japhub-gray-dark line-clamp-3')}>{description}</p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDetails();
          }}
          className={clsx(
            'inline-flex items-center gap-2 rounded-lg px-3 py-1.5',
            DesignTokens.typography.bodySmall,
            'font-medium text-white',
            'bg-japhub-gray-dark shadow-sm transition-colors hover:bg-japhub-gray-dark/90'
          )}
        >
          <Maximize2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          Abrir detalhes
        </button>
      </div>
    </div>
  );
}
