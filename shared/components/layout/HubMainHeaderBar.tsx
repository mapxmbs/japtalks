import clsx from 'clsx';
import type { ReactNode } from 'react';
import { DesignTokens } from '../../designTokens';

export interface HubMainHeaderBarProps {
  title: string;
  subtitle?: string;
  sealImageSrc: string;
  menuButton?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/**
 * Header completo (faixa 96px) com selo e tipografia — uso em Submission, Sistema Admin, JAPLog.
 */
export function HubMainHeaderBar({
  title,
  subtitle,
  sealImageSrc,
  menuButton,
  actions,
  className,
}: HubMainHeaderBarProps) {
  return (
    <div
      className={clsx(
        'flex w-full min-w-0 flex-shrink-0 items-start border-b border-black/[0.07] bg-japhub-gray-light shadow-[0_2px_12px_rgba(0,0,0,0.08)]',
        className,
      )}
      style={{ height: 'var(--hub-topbar-strip-height, 96px)', paddingTop: '1.75rem' }}
    >
      <div className="mx-auto flex w-full max-w-[1440px] items-start px-6 lg:px-8 xl:px-10">
        <div className="flex w-full items-center justify-between gap-2 sm:gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4">
            {menuButton}
            <img src={sealImageSrc} alt="" className="h-12 w-12 flex-shrink-0 object-contain" aria-hidden />
            <div className="min-w-0">
              <h1
                className={clsx(
                  'truncate font-sans text-2xl font-bold tracking-tight leading-none',
                  DesignTokens.text.primary,
                )}
              >
                {title}
              </h1>
              {subtitle ? (
                <p
                  className={clsx(
                    DesignTokens.typography.mainHeaderSubtitle,
                    DesignTokens.text.secondary,
                    'mt-0.5 line-clamp-2 max-w-2xl',
                  )}
                >
                  {subtitle}
                </p>
              ) : null}
            </div>
          </div>
          {actions ? (
            <div className={clsx('flex flex-shrink-0 items-center', DesignTokens.spacing.gapSmall, 'sm:gap-4')}>
              {actions}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
