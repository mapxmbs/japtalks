import React from 'react';
import { JapHubLoadingView } from '@japhub/shared';
import { icons } from '../../config/icons';

/** Overlay full-screen durante troca de rota — padrão JAPHub. */
export const TransitionOverlay: React.FC = () => (
  <JapHubLoadingView
    overlay
    logoSrc={icons.logoJaphub}
    message="Carregando..."
    className="bg-japhub-gray-light"
    textClassName="text-japhub-text"
  />
);
