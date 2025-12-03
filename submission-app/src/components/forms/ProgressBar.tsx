import React from 'react'
import { CheckCircle } from 'lucide-react'

interface ProgressBarProps {
  currentStep: number
  totalSteps: number
  progress: number
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  currentStep,
  totalSteps,
  progress
}) => {
  return (
    <div className="w-full">
      {/* Barra de Progresso Principal */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-700">
          Progresso
        </span>
        <span className="text-sm text-gray-500">
          {currentStep} de {totalSteps}
        </span>
      </div>
      
      <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
        <div
          className="bg-gradient-to-r from-primary-500 to-primary-600 h-3 rounded-full transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Indicadores de Etapas */}
      <div className="flex justify-between">
        {Array.from({ length: totalSteps }, (_, index) => (
          <div
            key={index}
            className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-all duration-300 ${
              index < currentStep
                ? 'bg-primary-500 text-white'
                : index === currentStep - 1
                ? 'bg-primary-100 text-primary-600 border-2 border-primary-500'
                : 'bg-gray-200 text-gray-500'
            }`}
          >
            {index < currentStep ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              index + 1
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
