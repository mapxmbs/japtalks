import { useState, useCallback } from 'react'
import { googleAuthService } from '../services/googleAuth'
import { GoogleAuthResponse } from '../types/auth'

export const useGoogleAuth = () => {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const signIn = useCallback(async (): Promise<GoogleAuthResponse> => {
    try {
      setIsLoading(true)
      setError(null)

      const result = await googleAuthService.signIn()
      return result
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro ao fazer login'
      setError(errorMessage)
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  const signOut = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)

      await googleAuthService.signOut()
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro ao fazer logout'
      setError(errorMessage)
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  const getCurrentUser = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)

      const user = await googleAuthService.getCurrentUser()
      return user
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro ao buscar usuário'
      setError(errorMessage)
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  const refreshToken = useCallback(async (): Promise<string> => {
    try {
      setIsLoading(true)
      setError(null)

      const token = await googleAuthService.refreshToken()
      return token
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro ao renovar token'
      setError(errorMessage)
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  return {
    isLoading,
    error,
    signIn,
    signOut,
    getCurrentUser,
    refreshToken
  }
}
