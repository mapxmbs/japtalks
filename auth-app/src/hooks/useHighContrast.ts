import { useState, useEffect } from 'react'

export const useHighContrast = () => {
  const [highContrast, setHighContrast] = useState(() => {
    const saved = localStorage.getItem('highContrast')
    if (saved) return saved === 'true'
    return window.matchMedia('(prefers-contrast: high)').matches
  })

  useEffect(() => {
    localStorage.setItem('highContrast', String(highContrast))
    if (highContrast) {
      document.documentElement.classList.add('high-contrast')
    } else {
      document.documentElement.classList.remove('high-contrast')
    }
  }, [highContrast])

  const toggleHighContrast = () => setHighContrast(prev => !prev)

  return { highContrast, toggleHighContrast }
}

export default useHighContrast
