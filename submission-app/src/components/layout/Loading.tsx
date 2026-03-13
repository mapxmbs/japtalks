import React from 'react'
import { icons } from '../../config/icons'

export const Loading: React.FC = () => {
  return (
    <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center font-sans">
      <div className="text-center">
        <img
          src={icons.logoJaphub}
          alt=""
          className="w-12 h-12 mx-auto mb-4 opacity-90 animate-spin"
          aria-hidden
        />
        <p className="text-japhub-gray-dark text-sm font-medium">Carregando...</p>
      </div>
    </div>
  )
}
