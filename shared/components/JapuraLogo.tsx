import React from 'react'

interface JapuraLogoProps {
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
  className?: string
}

export const JapuraLogo: React.FC<JapuraLogoProps> = ({ 
  size = 'md', 
  showText = true, 
  className = '' 
}) => {
  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-12 h-12'
  }

  const textSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg'
  }

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      {/* Logo Icon - Baseado na imagem da Japurá Pneus */}
      <div className={`${sizeClasses[size]} flex items-center justify-center`}>
        <svg 
          viewBox="0 0 48 48" 
          className="w-full h-full"
          fill="currentColor"
        >
          {/* Formas curvas principais - baseadas na imagem */}
          <path d="M12 16c0-2.2 1.8-4 4-4s4 1.8 4 4c0 1.1-.5 2.1-1.2 2.8l-2.8 2.8c-.7.7-1.7 1.2-2.8 1.2s-2.1-.5-2.8-1.2l-2.8-2.8c-.7-.7-1.2-1.7-1.2-2.8z" 
                fill="currentColor" 
                opacity="0.8"/>
          <path d="M12 32c0-2.2 1.8-4 4-4s4 1.8 4 4c0 1.1-.5 2.1-1.2 2.8l-2.8 2.8c-.7.7-1.7 1.2-2.8 1.2s-2.1-.5-2.8-1.2l-2.8-2.8c-.7-.7-1.2-1.7-1.2-2.8z" 
                fill="currentColor" 
                opacity="0.8"/>
          
          {/* Formas espelhadas para criar o efeito da imagem */}
          <path d="M36 16c0-2.2-1.8-4-4-4s-4 1.8-4 4c0 1.1.5 2.1 1.2 2.8l2.8 2.8c.7.7 1.7 1.2 2.8 1.2s2.1-.5 2.8-1.2l2.8-2.8c.7-.7 1.2-1.7 1.2-2.8z" 
                fill="currentColor" 
                opacity="0.8"/>
          <path d="M36 32c0-2.2-1.8-4-4-4s-4 1.8-4 4c0 1.1.5 2.1 1.2 2.8l2.8 2.8c.7.7 1.7 1.2 2.8 1.2s2.1-.5 2.8-1.2l2.8-2.8c.7-.7 1.2-1.7 1.2-2.8z" 
                fill="currentColor" 
                opacity="0.8"/>
          
          {/* Elementos centrais para conectar as formas */}
          <circle cx="24" cy="20" r="2" fill="currentColor" opacity="0.6"/>
          <circle cx="24" cy="28" r="2" fill="currentColor" opacity="0.6"/>
        </svg>
      </div>

      {/* Texto da marca */}
      {showText && (
        <div className="flex flex-col">
          <div className={`${textSizes[size]} font-bold text-black leading-none`}>
            JAPURÁ
          </div>
          <div className={`${textSizes[size]} font-bold text-black leading-none`}>
            PNEUS
          </div>
          <div className="text-xs text-gray-500 font-normal">
            Desde 1973
          </div>
        </div>
      )}
    </div>
  )
}

export default JapuraLogo
