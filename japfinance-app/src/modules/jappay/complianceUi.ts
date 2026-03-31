import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

/** Cartão sem padding (barra superior + conteúdo interno) */
export const complianceCardFrame = clsx(
  'rounded-xl border border-japhub-gray-medium/30 bg-white',
  'shadow-[0_1px_4px_rgba(32,33,33,0.06)]'
);

/** Painéis da fila de compliance e do modal de revisão */
export const compliancePanel = clsx(complianceCardFrame, 'p-4');

export const compliancePanelMuted = clsx(
  'rounded-xl border border-japhub-gray-medium/25 bg-japhub-gray-light/80 p-4'
);

export const complianceInput = clsx(
  'w-full rounded-xl border border-japhub-gray-medium/35 bg-white px-3 py-2 text-sm text-japhub-gray-dark',
  'shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none',
  'focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/15 focus-visible:ring-offset-1'
);

export const complianceLabel = clsx(
  DesignTokens.typography.bodySmall,
  'font-medium text-japhub-gray-dark'
);

export const complianceListShell = clsx(
  'rounded-2xl border border-japhub-gray-medium/20 bg-japhub-gray-light/40 p-3 sm:p-4 space-y-3',
  'shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]'
);
