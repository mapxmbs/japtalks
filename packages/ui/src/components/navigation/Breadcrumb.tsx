import { type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface BreadcrumbItem {
  label: ReactNode;
  href?: string;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  separator?: ReactNode;
  className?: string;
}

export function Breadcrumb({ items, separator, className }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={cn('flex items-center gap-2 text-sm', className)}>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        const Separator = separator ?? <ChevronRight className="h-4 w-4 text-japhub-gray-medium" aria-hidden />;
        return (
          <span key={index} className="flex items-center gap-2">
            {index > 0 && Separator}
            {isLast ? (
              <span className="font-medium text-japhub-black" aria-current="page">
                {item.label}
              </span>
            ) : item.href ? (
              <a
                href={item.href}
                className="text-japhub-gray-medium hover:text-japhub-black transition-colors duration-motion-base"
              >
                {item.label}
              </a>
            ) : (
              <span className="text-japhub-gray-medium">{item.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
