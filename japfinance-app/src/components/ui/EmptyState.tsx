import { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export const EmptyState = ({ title, description, action }: EmptyStateProps) => {
  return (
    <div 
      className="flex flex-col items-center justify-center gap-6 rounded-3xl border border-dashed border-neutral-300 bg-gradient-to-br from-white to-japhub-gray-light/30 p-8 md:p-16 text-center shadow-sm animate-fade-in"
      role="status"
      aria-live="polite"
    >
      <div className="rounded-full border-2 border-neutral-200 bg-gradient-to-br from-japhub-gray-light to-white p-6 text-japhub-gray-medium shadow-inner">
        <Inbox className="h-12 w-12" strokeWidth={1.5} aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h3 className="font-sans text-2xl font-bold text-japhub-black">{title}</h3>
        {description && (
          <p className="mx-auto max-w-md text-sm leading-relaxed text-japhub-gray-medium">{description}</p>
        )}
      </div>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
};

