import { JapHubLoadingView } from '@japhub/shared';
import { icons } from '../../config/icons';

/** Tela de carregamento padronizada JAPHub: cubinho/logo girando. */
export const LoadingView = () => (
  <JapHubLoadingView
    variant="fullscreen"
    logoSrc={icons.logoJaphub}
    message="Carregando..."
    className="bg-japhub-gray-light"
    textClassName="text-japhub-text"
  />
);
