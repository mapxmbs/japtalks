import { useState, useEffect } from 'react'

export const useHighContrast = () => {
  const [highContrast, setHighContrast] = useState(() => {
    // Verificar se usuário já tem preferência salva
    const saved = localStorage.getItem('highContrast')
    if (saved) {
      return saved === 'true'
    }
    
    // Verificar preferência do sistema
    return window.matchMedia('(prefers-contrast: high)').matches
  })

  useEffect(() => {
    // Salvar preferência
    localStorage.setItem('highContrast', String(highContrast))
    
    // Aplicar/remover classe no documento
    if (highContrast) {
      document.documentElement.classList.add('high-contrast')
    } else {
      document.documentElement.classList.remove('high-contrast')
    }
  }, [highContrast])

  const toggleHighContrast = () => {
    setHighContrast(prev => !prev)
  }

  return {
    highContrast,
    toggleHighContrast
  }
}

export default useHighContrast


