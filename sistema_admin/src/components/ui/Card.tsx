import React from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  bordered?: boolean;
}

export const Card: React.FC<CardProps> = ({ className = '', bordered = true, children, ...props }) => {
  return (
    <div
      className={clsx(
        bordered ? DesignTokens.japhub.card.baseBordered : DesignTokens.japhub.card.base,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
