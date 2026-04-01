import { ReactNode, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

interface TooltipProps {
  content: string;
  children?: ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  icon?: boolean;
}

export const Tooltip = ({ content, children, position = 'top', icon = true }: TooltipProps) => {
  const [isVisible, setIsVisible] = useState(false);

  const positionClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  const arrowClasses = {
    top: 'top-full left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-b-transparent border-t-zinc-900',
    bottom: 'bottom-full left-1/2 -translate-x-1/2 border-l-transparent border-r-transparent border-t-transparent border-b-zinc-900',
    left: 'left-full top-1/2 -translate-y-1/2 border-t-transparent border-b-transparent border-r-transparent border-l-zinc-900',
    right: 'right-full top-1/2 -translate-y-1/2 border-t-transparent border-b-transparent border-l-transparent border-r-zinc-900',
  };

  return (
    <div className={children ? "relative h-full" : "relative inline-flex items-center"}>
      <div
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        onFocus={() => setIsVisible(true)}
        onBlur={() => setIsVisible(false)}
        className={children ? "cursor-help h-full" : "cursor-help"}
        tabIndex={0}
        role="tooltip"
        aria-label={content}
      >
        {children || (icon && <HelpCircle className="h-4 w-4 text-zinc-400 hover:text-zinc-600 transition-colors" />)}
      </div>
      
      {isVisible && (
        <div
          className={clsx(
            'absolute animate-in fade-in-0 zoom-in-95 duration-200',
            DesignTokens.layer.dropdown,
            positionClasses[position],
          )}
        >
          <div className="bg-zinc-900 text-white text-sm rounded-lg py-2 px-3 max-w-xs shadow-lg">
            {content}
          </div>
          <div className={`absolute border-4 ${arrowClasses[position]}`} />
        </div>
      )}
    </div>
  );
};
