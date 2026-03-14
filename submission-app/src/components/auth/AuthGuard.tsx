import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { redirectTo } from '@japhub/shared'
import { useAuth } from '../../contexts/AuthContext'
import { Loading } from '../layout/Loading'

interface AuthGuardProps {
  children: React.ReactNode
  requireAuth?: boolean
}

export const AuthGuard: React.FC<AuthGuardProps> = ({ 
  children, 
  requireAuth = true 
}) => {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <Loading />
  }

  if (requireAuth && !isAuthenticated) {
    redirectTo.login()
    return <Loading />
  }

  if (!requireAuth && isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
