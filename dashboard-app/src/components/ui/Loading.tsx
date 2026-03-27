import React from 'react'
import { icons } from '../../config/icons'

export const Loading: React.FC = () => (
  <div
    className="min-h-screen bg-japhub-gray-light flex items-center justify-center font-sans"
    role="status"
    aria-live="polite"
    aria-label="Carregando aplicação"
  >
    <div className="text-center">
      <img
        src={icons.logoJaphub}
        alt=""
        className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin"
        aria-hidden
      />
      <p className="text-japhub-gray-medium text-sm font-medium">Carregando...</p>
    </div>
  </div>
)
