import React from 'react'
import { Loader2 } from 'lucide-react'

export const Loading: React.FC = () => {
  return (
    <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600 mx-auto mb-4" />
        <p className="text-japhub-gray-medium">Carregando...</p>
      </div>
    </div>
  )
}
