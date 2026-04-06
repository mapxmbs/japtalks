import { JapHubLoadingView } from '@japhub/shared';
import { icons } from '../../config/icons';

interface LoadingViewProps {
  /** Painel embutido (altura moderada); fullscreen cobre a viewport. */
  inline?: boolean;
  message?: string;
}

/** Carregamento padronizado JAPHub — cubinho/logo a girar (via `JapHubLoadingView`). */
export const LoadingView = ({ inline, message = 'Carregando...' }: LoadingViewProps) => (
  <JapHubLoadingView
    variant={inline ? 'embedded' : 'fullscreen'}
    message={message}
    logoSrc={icons.logoJaphub}
  />
);
