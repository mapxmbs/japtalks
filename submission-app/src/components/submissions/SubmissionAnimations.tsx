/**
 * Animações suaves para submissões
 * Transições de entrada/saída
 * Animações de hover
 * Micro-interações
 * Performance otimizada
 */

import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, Variants } from 'framer-motion'

// Configurações de animação
export const ANIMATION_CONFIG = {
  duration: 0.3,
  ease: [0.4, 0.0, 0.2, 1],
  stagger: 0.1
}

// Variantes de animação para lista
export const listVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: ANIMATION_CONFIG.stagger,
      delayChildren: 0.1
    }
  }
}

// Variantes para itens da lista
export const itemVariants: Variants = {
  hidden: { 
    opacity: 0, 
    y: 20,
    scale: 0.95
  },
  visible: { 
    opacity: 1, 
    y: 0,
    scale: 1,
    transition: {
      duration: ANIMATION_CONFIG.duration,
      ease: ANIMATION_CONFIG.ease
    }
  },
  exit: {
    opacity: 0,
    y: -20,
    scale: 0.95,
    transition: {
      duration: ANIMATION_CONFIG.duration * 0.8,
      ease: ANIMATION_CONFIG.ease
    }
  }
}

// Variantes para cards
export const cardVariants: Variants = {
  hidden: { 
    opacity: 0, 
    y: 30,
    rotateX: -10
  },
  visible: { 
    opacity: 1, 
    y: 0,
    rotateX: 0,
    transition: {
      duration: ANIMATION_CONFIG.duration,
      ease: ANIMATION_CONFIG.ease
    }
  },
  hover: {
    y: -4,
    scale: 1.02,
    transition: {
      duration: 0.2,
      ease: "easeOut"
    }
  },
  tap: {
    scale: 0.98,
    transition: {
      duration: 0.1
    }
  }
}

// Variantes para modal
export const modalVariants: Variants = {
  hidden: { 
    opacity: 0,
    scale: 0.8,
    y: 50
  },
  visible: { 
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: ANIMATION_CONFIG.duration,
      ease: ANIMATION_CONFIG.ease
    }
  },
  exit: {
    opacity: 0,
    scale: 0.8,
    y: 50,
    transition: {
      duration: ANIMATION_CONFIG.duration * 0.8,
      ease: ANIMATION_CONFIG.ease
    }
  }
}

// Variantes para overlay
export const overlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1,
    transition: {
      duration: ANIMATION_CONFIG.duration
    }
  },
  exit: {
    opacity: 0,
    transition: {
      duration: ANIMATION_CONFIG.duration * 0.8
    }
  }
}

// Variantes para skeleton loading
export const skeletonVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1,
    transition: {
      duration: 0.5,
      ease: "easeOut"
    }
  }
}

// Variantes para filtros
export const filterVariants: Variants = {
  hidden: { 
    opacity: 0,
    height: 0,
    y: -20
  },
  visible: { 
    opacity: 1,
    height: "auto",
    y: 0,
    transition: {
      duration: ANIMATION_CONFIG.duration,
      ease: ANIMATION_CONFIG.ease
    }
  },
  exit: {
    opacity: 0,
    height: 0,
    y: -20,
    transition: {
      duration: ANIMATION_CONFIG.duration * 0.8,
      ease: ANIMATION_CONFIG.ease
    }
  }
}

// Variantes para paginação
export const paginationVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: {
      duration: ANIMATION_CONFIG.duration,
      ease: ANIMATION_CONFIG.ease
    }
  }
}

// Componente de lista animada
export const AnimatedSubmissionList: React.FC<{
  children: React.ReactNode
  className?: string
}> = ({ children, className = '' }) => {
  return (
    <motion.div
      variants={listVariants}
      initial="hidden"
      animate="visible"
      exit="hidden"
      className={className}
    >
      {children}
    </motion.div>
  )
}

// Componente de item animado
export const AnimatedSubmissionItem: React.FC<{
  children: React.ReactNode
  className?: string
  delay?: number
}> = ({ children, className = '', delay = 0 }) => {
  return (
    <motion.div
      variants={itemVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      transition={{ delay }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// Componente de card animado
export const AnimatedSubmissionCard: React.FC<{
  children: React.ReactNode
  className?: string
  onClick?: () => void
  disabled?: boolean
}> = ({ children, className = '', onClick, disabled = false }) => {
  return (
    <motion.div
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      whileHover={!disabled ? "hover" : undefined}
      whileTap={!disabled ? "tap" : undefined}
      onClick={onClick}
      className={className}
      style={{ cursor: onClick && !disabled ? 'pointer' : 'default' }}
    >
      {children}
    </motion.div>
  )
}

// Componente de modal animado
export const AnimatedModal: React.FC<{
  children: React.ReactNode
  isOpen: boolean
  onClose: () => void
  className?: string
}> = ({ children, isOpen, onClose, className = '' }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial="hidden"
          animate="visible"
          exit="hidden"
        >
          {/* Overlay */}
          <motion.div
            variants={overlayVariants}
            className="absolute inset-0 bg-black bg-opacity-50"
            onClick={onClose}
          />
          
          {/* Modal Content */}
          <motion.div
            variants={modalVariants}
            className={`relative bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto ${className}`}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Componente de filtros animados
export const AnimatedFilters: React.FC<{
  children: React.ReactNode
  isOpen: boolean
  className?: string
}> = ({ children, isOpen, className = '' }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          variants={filterVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Componente de paginação animada
export const AnimatedPagination: React.FC<{
  children: React.ReactNode
  className?: string
}> = ({ children, className = '' }) => {
  return (
    <motion.div
      variants={paginationVariants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  )
}

// Componente de skeleton animado
export const AnimatedSkeleton: React.FC<{
  children: React.ReactNode
  className?: string
}> = ({ children, className = '' }) => {
  return (
    <motion.div
      variants={skeletonVariants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  )
}

// Hook para animações de entrada
export const useEnterAnimation = (delay: number = 0) => {
  const [isVisible, setIsVisible] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => setIsVisible(true), delay)
        }
      },
      { threshold: 0.1 }
    )

    if (ref.current) {
      observer.observe(ref.current)
    }

    return () => observer.disconnect()
  }, [delay])

  return { ref, isVisible }
}

// Hook para animações de scroll
export const useScrollAnimation = () => {
  const [scrollY, setScrollY] = useState(0)
  const [isScrolling, setIsScrolling] = useState(false)

  useEffect(() => {
    let timeoutId: NodeJS.Timeout

    const handleScroll = () => {
      setScrollY(window.scrollY)
      setIsScrolling(true)
      
      clearTimeout(timeoutId)
      timeoutId = setTimeout(() => setIsScrolling(false), 150)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      clearTimeout(timeoutId)
    }
  }, [])

  return { scrollY, isScrolling }
}

// Componente de transição de página
export const PageTransition: React.FC<{
  children: React.ReactNode
  className?: string
}> = ({ children, className = '' }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{
        duration: ANIMATION_CONFIG.duration,
        ease: ANIMATION_CONFIG.ease
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// Componente de loading com animação
export const AnimatedLoading: React.FC<{
  text?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}> = ({ 
  text = 'Carregando...', 
  size = 'md',
  className = '' 
}) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8'
  }

  return (
    <motion.div
      className={`flex items-center justify-center space-x-3 ${className}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <motion.div
        className={`${sizeClasses[size]} border-2 border-blue-500 border-t-transparent rounded-full`}
        animate={{ rotate: 360 }}
        transition={{
          duration: 1,
          repeat: Infinity,
          ease: "linear"
        }}
      />
      {text && (
        <motion.span
          className="text-gray-600 text-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          {text}
        </motion.span>
      )}
    </motion.div>
  )
}

// Componente de notificação animada
export const AnimatedNotification: React.FC<{
  children: React.ReactNode
  isVisible: boolean
  type?: 'success' | 'error' | 'warning' | 'info'
  className?: string
}> = ({ 
  children, 
  isVisible, 
  type = 'info',
  className = '' 
}) => {
  const typeClasses = {
    success: 'bg-green-50 border-green-200 text-green-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800'
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -50, scale: 0.9 }}
          transition={{
            duration: ANIMATION_CONFIG.duration,
            ease: ANIMATION_CONFIG.ease
          }}
          className={`fixed top-4 right-4 z-50 p-4 rounded-lg border shadow-lg ${typeClasses[type]} ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Componente de progresso animado
export const AnimatedProgress: React.FC<{
  progress: number
  className?: string
  showPercentage?: boolean
}> = ({ 
  progress, 
  className = '',
  showPercentage = true 
}) => {
  return (
    <div className={`w-full ${className}`}>
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm text-gray-600">Progresso</span>
        {showPercentage && (
          <span className="text-sm text-gray-600">{Math.round(progress)}%</span>
        )}
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <motion.div
          className="bg-blue-500 h-2 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{
            duration: 0.5,
            ease: "easeOut"
          }}
        />
      </div>
    </div>
  )
}

export default {
  AnimatedSubmissionList,
  AnimatedSubmissionItem,
  AnimatedSubmissionCard,
  AnimatedModal,
  AnimatedFilters,
  AnimatedPagination,
  AnimatedSkeleton,
  AnimatedLoading,
  AnimatedNotification,
  AnimatedProgress,
  PageTransition,
  useEnterAnimation,
  useScrollAnimation
}

