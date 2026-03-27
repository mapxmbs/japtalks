import { type ReactNode } from 'react';
import { DesignTokens } from '@/constants/designTokens';
import clsx from 'clsx';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className={clsx('flex-shrink-0 flex items-center', DesignTokens.spacing.gap, 'bg-japhub-gray-light px-6 lg:px-8 py-5')}>
      <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-japhub-sidebar text-white font-bold text-sm">
        JAP
      </div>
      <div className="min-w-0 flex-1">
        <h1 className={clsx(DesignTokens.typography.pageTitle, 'truncate')}>{title}</h1>
        {subtitle && (
          <p className={clsx(DesignTokens.typography.pageSubtitle, 'mt-0.5')}>
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className={clsx('flex items-center', DesignTokens.spacing.gapSmall, 'flex-shrink-0')}>
          {actions}
        </div>
      )}
    </header>
  );
}
