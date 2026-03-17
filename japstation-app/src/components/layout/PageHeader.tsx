import { type ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="flex-shrink-0 flex items-center gap-4 bg-japhub-gray-light px-6 lg:px-8 py-5">
      <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-japhub-sidebar text-white font-bold text-sm">
        JAP
      </div>
      <div className="min-w-0 flex-1">
        <h1 className="text-xl font-bold text-japhub-text truncate">{title}</h1>
        {subtitle && <p className="text-sm text-japhub-section-label mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>}
    </header>
  );
}
