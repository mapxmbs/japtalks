import React from 'react'
import { JapHubLoadingView } from '@japhub/shared'
import { icons } from '../../config/icons'

export const Loading: React.FC = () => (
  <JapHubLoadingView
    variant="fullscreen"
    logoSrc={icons.logoJaphub}
    message="Carregando..."
    className="bg-japhub-gray-light"
    textClassName="text-japhub-text"
  />
)
