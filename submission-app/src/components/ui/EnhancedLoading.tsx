import React from 'react'
import { Loader2, CheckCircle, AlertCircle, XCircle } from 'lucide-react'
import { icons } from '../../config/icons'

interface EnhancedLoadingProps {
  size?: 'sm' | 'md' | 'lg'
  text?: string
  variant?: 'loading' | 'success' | 'error' | 'warning'
  showIcon?: boolean
  className?: string
}

export const EnhancedLoading: React.FC<EnhancedLoadingProps> = ({
  size = 'md',
  text = 'Carregando...',
  variant = 'loading',
  showIcon = true,
  className = ''
}) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8'
  }

  const textSizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg'
  }

  const getIcon = () => {
    if (!showIcon) return null

    switch (variant) {
      case 'success':
        return <CheckCircle className={`${sizeClasses[size]} text-green-600`} />
      case 'error':
        return <XCircle className={`${sizeClasses[size]} text-red-600`} />
      case 'warning':
        return <AlertCircle className={`${sizeClasses[size]} text-yellow-600`} />
      default:
        return (
          <img
            src={icons.logoJaphub}
            alt=""
            className={`${sizeClasses[size]} animate-spin opacity-90`}
            aria-hidden
          />
        )
    }
  }

  const getTextColor = () => {
    switch (variant) {
      case 'success':
        return 'text-green-600'
      case 'error':
        return 'text-red-600'
      case 'warning':
        return 'text-yellow-600'
      default:
        return 'text-gray-600'
    }
  }

  return (
    <div className={`flex items-center justify-center space-x-2 ${className}`}>
      {getIcon()}
      {text && (
        <span className={`${textSizeClasses[size]} ${getTextColor()}`}>
          {text}
        </span>
      )}
    </div>
  )
}

interface LoadingOverlayProps {
  isVisible: boolean
  text?: string
  variant?: 'loading' | 'success' | 'error' | 'warning'
  className?: string
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isVisible,
  text = 'Carregando...',
  variant = 'loading',
  className = ''
}) => {
  if (!isVisible) return null

  return (
    <div className={`fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 ${className}`}>
      <div className="bg-white rounded-lg p-6 shadow-xl max-w-sm mx-4">
        <EnhancedLoading
          size="lg"
          text={text}
          variant={variant}
          className="justify-center"
        />
      </div>
    </div>
  )
}

interface LoadingButtonProps {
  isLoading: boolean
  loadingText?: string
  children: React.ReactNode
  disabled?: boolean
  className?: string
  onClick?: () => void
  type?: 'button' | 'submit' | 'reset'
}

export const LoadingButton: React.FC<LoadingButtonProps> = ({
  isLoading,
  loadingText = 'Carregando...',
  children,
  disabled = false,
  className = '',
  onClick,
  type = 'button'
}) => {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || isLoading}
      className={`btn btn-primary relative ${className} ${(disabled || isLoading) ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="w-4 h-4 animate-spin mr-2" />
          <span className="text-sm">{loadingText}</span>
        </div>
      )}
      <span className={isLoading ? 'opacity-0' : ''}>
        {children}
      </span>
    </button>
  )
}
