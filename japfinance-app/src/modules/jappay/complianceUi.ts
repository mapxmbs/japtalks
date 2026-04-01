import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

/** Cartão sem padding (barra superior + conteúdo interno) */
export const complianceCardFrame = clsx(
  'rounded-xl border border-japhub-gray-medium/15 bg-white',
);

/** Painéis da fila de compliance e do modal de revisão */
export const compliancePanel = clsx(complianceCardFrame, 'p-4');

export const compliancePanelMuted = clsx(
  'rounded-xl border border-japhub-gray-medium/12 bg-japhub-gray-light/50 p-4'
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

