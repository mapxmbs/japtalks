/**
 * Gestos touch para mobile
 * Swipe para navegação
 * Pull to refresh
 * Touch feedback
 */

import React, { useEffect, useRef, useState } from 'react'

interface TouchGesturesProps {
  children: React.ReactNode
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
  onSwipeUp?: () => void
  onSwipeDown?: () => void
  onPullToRefresh?: () => void
  className?: string
  threshold?: number
  enablePullToRefresh?: boolean
}

export const TouchGestures: React.FC<TouchGesturesProps> = ({
  children,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  onSwipeDown,
  onPullToRefresh,
  className = '',
  threshold = 50,
  enablePullToRefresh = true
}) => {
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null)
  const [touchEnd, setTouchEnd] = useState<{ x: number; y: number } | null>(null)
  const [isPulling, setIsPulling] = useState(false)
  const [pullDistance, setPullDistance] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  const minSwipeDistance = threshold

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null)
    setTouchStart({
      x: e.targetTouches[0].clientX,
      y: e.targetTouches[0].clientY
    })
    
    // Reset pull state
    setIsPulling(false)
    setPullDistance(0)
  }

  const onTouchMove = (e: React.TouchEvent) => {
    if (!touchStart) return

    const currentTouch = {
      x: e.targetTouches[0].clientX,
      y: e.targetTouches[0].clientY
    }

    setTouchEnd(currentTouch)

    // Pull to refresh - só ativa quando está no topo e puxando para baixo
    if (enablePullToRefresh && containerRef.current) {
      const scrollTop = containerRef.current.scrollTop
      const deltaY = currentTouch.y - touchStart.y

      // Só ativa pull-to-refresh se estiver exatamente no topo e puxando para baixo
      if (scrollTop === 0 && deltaY > 0 && deltaY > 20) {
        // Só ativa se o movimento for principalmente vertical
        const deltaX = Math.abs(currentTouch.x - touchStart.x)
        if (deltaY > deltaX) {
          setIsPulling(true)
          setPullDistance(Math.min(deltaY * 0.3, 80))
        }
      } else {
        // Se não está no topo ou não está puxando para baixo, permite scroll normal
        setIsPulling(false)
        setPullDistance(0)
      }
    }
  }

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) {
      setIsPulling(false)
      setPullDistance(0)
      return
    }

    const distanceX = touchStart.x - touchEnd.x
    const distanceY = touchStart.y - touchEnd.y
    const isLeftSwipe = distanceX > minSwipeDistance
    const isRightSwipe = distanceX < -minSwipeDistance
    const isUpSwipe = distanceY > minSwipeDistance
    const isDownSwipe = distanceY < -minSwipeDistance

    // Pull to refresh
    if (isPulling && pullDistance > 50 && onPullToRefresh) {
      onPullToRefresh()
    }

    // Swipe gestures
    if (isLeftSwipe && onSwipeLeft) {
      onSwipeLeft()
    }
    if (isRightSwipe && onSwipeRight) {
      onSwipeRight()
    }
    if (isUpSwipe && onSwipeUp) {
      onSwipeUp()
    }
    if (isDownSwipe && onSwipeDown) {
      onSwipeDown()
    }

    setIsPulling(false)
    setPullDistance(0)
    setTouchStart(null)
    setTouchEnd(null)
  }

  return (
    <div
      ref={containerRef}
      className={`relative ${className}`}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      style={{
        transform: isPulling ? `translateY(${pullDistance}px)` : 'translateY(0)',
        transition: isPulling ? 'none' : 'transform 0.3s ease-out',
        // Garantir que o scroll funcione normalmente
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch'
      }}
    >
      {/* Pull to refresh indicator */}
      {isPulling && (
        <div className="absolute top-0 left-0 right-0 flex justify-center items-center py-2 bg-blue-50 border-b border-blue-200">
          <div className="flex items-center space-x-2 text-blue-600">
            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm font-medium">
              {pullDistance > 50 ? 'Solte para atualizar' : 'Puxe para atualizar'}
            </span>
          </div>
        </div>
      )}

      {children}
    </div>
  )
}

// Hook para gestos touch
export const useTouchGestures = () => {
  const [gestures, setGestures] = useState({
    swipeLeft: 0,
    swipeRight: 0,
    swipeUp: 0,
    swipeDown: 0,
    pullToRefresh: 0
  })

  const handleSwipeLeft = () => {
    setGestures(prev => ({ ...prev, swipeLeft: prev.swipeLeft + 1 }))
  }

  const handleSwipeRight = () => {
    setGestures(prev => ({ ...prev, swipeRight: prev.swipeRight + 1 }))
  }

  const handleSwipeUp = () => {
    setGestures(prev => ({ ...prev, swipeUp: prev.swipeUp + 1 }))
  }

  const handleSwipeDown = () => {
    setGestures(prev => ({ ...prev, swipeDown: prev.swipeDown + 1 }))
  }

  const handlePullToRefresh = () => {
    setGestures(prev => ({ ...prev, pullToRefresh: prev.pullToRefresh + 1 }))
  }

  return {
    gestures,
    handleSwipeLeft,
    handleSwipeRight,
    handleSwipeUp,
    handleSwipeDown,
    handlePullToRefresh
  }
}

export default TouchGestures
