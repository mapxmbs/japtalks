import React from 'react'
import { useAnimation, AnimationType } from '../../hooks/useAnimation'

interface AnimatedWrapperProps {
  children: React.ReactNode
  type: AnimationType
  delay?: number
  duration?: number
  trigger?: boolean
  className?: string
}

export const AnimatedWrapper: React.FC<AnimatedWrapperProps> = ({
  children,
  type,
  delay = 0,
  duration = 300,
  trigger = true,
  className = ''
}) => {
  const { animationClasses } = useAnimation({
    type,
    delay,
    duration,
    trigger
  })

  return (
    <div className={`${animationClasses} ${className}`}>
      {children}
    </div>
  )
}

// Componente para animações escalonadas
interface StaggeredWrapperProps {
  children: React.ReactNode
  index: number
  delayBetween?: number
  className?: string
}

export const StaggeredWrapper: React.FC<StaggeredWrapperProps> = ({
  children,
  index,
  delayBetween = 100,
  className = ''
}) => {
  const [isVisible, setIsVisible] = React.useState(false)

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true)
    }, index * delayBetween)

    return () => clearTimeout(timer)
  }, [index, delayBetween])

  const animationClasses = `transition-all duration-300 ease-out ${
    isVisible 
      ? 'opacity-100 transform translate-y-0' 
      : 'opacity-0 transform translate-y-4'
  }`

  return (
    <div className={`${animationClasses} ${className}`}>
      {children}
    </div>
  )
}
