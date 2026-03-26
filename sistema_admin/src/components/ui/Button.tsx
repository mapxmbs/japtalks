import React from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  className?: string;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: DesignTokens.japhub.button.primary,
  outline: DesignTokens.japhub.button.secondary,
  ghost: DesignTokens.button.ghost,
  danger: DesignTokens.button.danger,
};

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', className = '', children, ...props }) => {
  return (
    <button className={clsx(variantClasses[variant], className)} {...props}>
      {children}
    </button>
  );
};

export default Button;
