import { useState, useEffect } from 'react'

export type AnimationType = 'fadeIn' | 'slideUp' | 'scaleIn' | 'slideLeft' | 'slideRight'

interface UseAnimationOptions {
  type: AnimationType
  delay?: number
  duration?: number
  trigger?: boolean
}

export const useAnimation = ({ 
  type, 
  delay = 0, 
  duration = 300, 
  trigger = true 
}: UseAnimationOptions) => {
  const [isVisible, setIsVisible] = useState(false)
  const [isAnimating, setIsAnimating] = useState(false)

  useEffect(() => {
    if (!trigger) return

    const timer = setTimeout(() => {
      setIsVisible(true)
      setIsAnimating(true)
    }, delay)

    return () => clearTimeout(timer)
  }, [trigger, delay])

  const getAnimationClasses = () => {
    const baseClasses = 'transition-all duration-300 ease-out'
    
    if (!isVisible) {
      switch (type) {
        case 'fadeIn':
          return `${baseClasses} opacity-0`
        case 'slideUp':
          return `${baseClasses} opacity-0 transform translate-y-4`
        case 'scaleIn':
          return `${baseClasses} opacity-0 transform scale-95`
        case 'slideLeft':
          return `${baseClasses} opacity-0 transform translate-x-4`
        case 'slideRight':
          return `${baseClasses} opacity-0 transform -translate-x-4`
        default:
          return `${baseClasses} opacity-0`
      }
    }

    switch (type) {
      case 'fadeIn':
        return `${baseClasses} opacity-100`
      case 'slideUp':
        return `${baseClasses} opacity-100 transform translate-y-0`
      case 'scaleIn':
        return `${baseClasses} opacity-100 transform scale-100`
      case 'slideLeft':
        return `${baseClasses} opacity-100 transform translate-x-0`
      case 'slideRight':
        return `${baseClasses} opacity-100 transform translate-x-0`
      default:
        return `${baseClasses} opacity-100`
    }
  }

  return {
    isVisible,
    isAnimating,
    animationClasses: getAnimationClasses()
  }
}

// Hook para animações escalonadas (staggered)
export const useStaggeredAnimation = (itemCount: number, delayBetween = 100) => {
  const [visibleItems, setVisibleItems] = useState<Set<number>>(new Set())

  useEffect(() => {
    const timers: NodeJS.Timeout[] = []
    
    for (let i = 0; i < itemCount; i++) {
      const timer = setTimeout(() => {
        setVisibleItems(prev => new Set([...prev, i]))
      }, i * delayBetween)
      
      timers.push(timer)
    }

    return () => {
      timers.forEach(timer => clearTimeout(timer))
    }
  }, [itemCount, delayBetween])

  const getItemAnimationClasses = (index: number) => {
    const isVisible = visibleItems.has(index)
    return `transition-all duration-300 ease-out ${
      isVisible 
        ? 'opacity-100 transform translate-y-0' 
        : 'opacity-0 transform translate-y-4'
    }`
  }

  return { getItemAnimationClasses }
}
