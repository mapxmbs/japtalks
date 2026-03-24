import React from 'react';
import { ExternalLink } from 'lucide-react';
import clsx from 'clsx';
import { APP_CONFIG, DesignTokens } from '@japhub/shared';

export const AppsJapfinance: React.FC = () => {
  const japfinanceUrl = APP_CONFIG.JAPFINANCE_URL || 'http://localhost:5176';

  return (
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0 max-w-2xl mx-auto')}>
      <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingLarge)}>
        <a
          href={japfinanceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={clsx(DesignTokens.japhub.button.primary)}
        >
          <ExternalLink className="w-4 h-4" />
          Abrir JAPFinance
        </a>
      </div>
    </div>
  );
};
