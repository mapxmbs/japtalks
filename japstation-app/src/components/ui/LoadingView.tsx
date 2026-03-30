import React from 'react';
import clsx from 'clsx';
import {
  JapHubLoadingView,
  type JapHubLoadingViewProps,
} from '@japhub/shared';
import { icons } from '@/config/icons';

export type LoadingViewVariant = NonNullable<JapHubLoadingViewProps['variant']>;
export type LoadingViewProps = Omit<JapHubLoadingViewProps, 'logoSrc'>;

/** Tela de carregamento padronizada JAPHub (cubo/logo a girar) — mesmo componente do monorepo. */
export const LoadingView: React.FC<LoadingViewProps> = ({
  variant = 'fullscreen',
  className,
  textClassName,
  ...rest
}) => (
  <JapHubLoadingView
    logoSrc={icons.logoJaphub}
    variant={variant}
    className={clsx(
      variant !== 'embedded' && !rest.overlay && 'bg-japhub-gray-light',
      className
    )}
    textClassName={clsx('text-japhub-text', textClassName)}
    {...rest}
  />
);
