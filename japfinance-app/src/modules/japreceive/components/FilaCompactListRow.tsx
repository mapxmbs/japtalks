import type { ReactNode } from 'react';
import { Eye } from 'lucide-react';
import { Button } from '../../../components/ui/Button';

const cardCls = 'bg-white border border-japhub-gray-light';
const inputBg = 'bg-japhub-gray-light';

/** Linha no padrão “Cobranças Semanais”: ícone, título, selo, subtítulo, valor, botão só com olho. */
export function FilaCompactListRow({
  icon,
  title,
  badge,
  subtitle,
  valorLabel,
  onActivate,
  footerExpanded,
  rowAriaLabel,
}: {
  icon: ReactNode;
  title: string;
  badge?: string;
  subtitle: ReactNode;
  valorLabel: string;
  onActivate: () => void;
  footerExpanded?: ReactNode;
  rowAriaLabel?: string;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={rowAriaLabel}
      onClick={() => onActivate()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onActivate();
        }
      }}
      className={`${cardCls} cursor-pointer rounded-lg p-3 sm:p-4`}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-4">
          <div className={`flex-shrink-0 rounded-lg p-2 sm:p-3 ${inputBg}`}>{icon}</div>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
              <h3 className="truncate text-sm font-semibold text-japhub-gray-dark sm:text-base">{title}</h3>
              {badge ? (
                <span className="w-fit rounded border border-japhub-gray-light px-2 py-0.5 text-sm text-japhub-gray-medium">{badge}</span>
              ) : null}
            </div>
            <div className="text-sm text-japhub-gray-medium sm:text-sm">{subtitle}</div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 lg:justify-end">
          <p className="text-base font-semibold text-japhub-gray-dark sm:text-xl lg:text-xl">{valorLabel}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="!rounded-lg border-japhub-gray-light p-2 text-japhub-gray-medium hover:bg-japhub-gray-light"
            aria-label="Ver detalhes"
            onClick={(e) => {
              e.stopPropagation();
              onActivate();
            }}
          >
            <Eye className="size-4 sm:size-5" />
          </Button>
        </div>
      </div>
      {footerExpanded ? <div className="mt-3 border-t border-japhub-gray-light pt-3">{footerExpanded}</div> : null}
    </div>
  );
}
