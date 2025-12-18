import { useState, ReactNode } from 'react';
import clsx from 'clsx';

interface TooltipProps {
  content: string | ReactNode;
  children: ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}

export const Tooltip = ({ 
  content, 
  children, 
  position = 'top',
  className 
}: TooltipProps) => {
  const [isVisible, setIsVisible] = useState(false);

  const positionClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  const arrowClasses = {
    top: 'top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-japhub-black',
    bottom: 'bottom-full left-1/2 -translate-x-1/2 border-4 border-transparent border-b-japhub-black',
    left: 'left-full top-1/2 -translate-y-1/2 border-4 border-transparent border-l-japhub-black',
    right: 'right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-japhub-black',
  };

  return (
    <div 
      className={clsx('relative inline-block', className)}
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
      onFocus={() => setIsVisible(true)}
      onBlur={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <div
          role="tooltip"
          className={clsx(
            'absolute z-50',
            positionClasses[position],
            'bg-japhub-black text-white text-sm rounded-lg p-3',
            'max-w-xs shadow-lg',
            'animate-fade-in'
          )}
        >
          {content}
          <div className={clsx('absolute', arrowClasses[position])} />
        </div>
      )}
    </div>
  );
};
