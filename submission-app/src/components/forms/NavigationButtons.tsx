import React from 'react'
import { ChevronLeft, ChevronRight, Check } from 'lucide-react'

interface NavigationButtonsProps {
  currentStep: number
  totalSteps: number
  onPrevious: () => void
  onNext: () => void
  isNextDisabled?: boolean
}

export const NavigationButtons: React.FC<NavigationButtonsProps> = ({
  currentStep,
  totalSteps,
  onPrevious,
  onNext,
  isNextDisabled = false
}) => {
  const isLastStep = currentStep === totalSteps - 1

  return (
    <div className="flex items-center justify-between sm:justify-center space-x-4 pt-6">
      {/* Botão Anterior */}
      <button
        onClick={onPrevious}
        disabled={currentStep === 0}
        className={`flex items-center justify-center w-12 h-12 sm:w-10 sm:h-10 rounded-full transition-all duration-200 touch-manipulation ${
          currentStep === 0
            ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
            : 'bg-gray-200 text-gray-600 hover:bg-gray-300 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2'
        }`}
        title="Pergunta anterior"
      >
        <ChevronLeft className="w-5 h-5 sm:w-4 sm:h-4" />
      </button>

      {/* Indicador de Progresso Minimalista */}
      <div className="flex items-center space-x-1 text-sm sm:text-xs text-gray-400">
        <span className="font-medium">{currentStep + 1}</span>
        <span>/</span>
        <span>{totalSteps}</span>
      </div>

      {/* Botão Próximo/Concluir */}
      <button
        onClick={onNext}
        disabled={isNextDisabled}
        className={`flex items-center justify-center w-12 h-12 sm:w-10 sm:h-10 rounded-full transition-all duration-200 touch-manipulation ${
          isNextDisabled
            ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
            : isLastStep
            ? 'bg-green-500 text-white hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-offset-2'
            : 'bg-blue-500 text-white hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2'
        }`}
        title={isLastStep ? 'Revisar respostas' : 'Próxima pergunta'}
      >
        {isLastStep ? (
          <Check className="w-5 h-5 sm:w-4 sm:h-4" />
        ) : (
          <ChevronRight className="w-5 h-5 sm:w-4 sm:h-4" />
        )}
      </button>
    </div>
  )
}
