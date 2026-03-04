import React, { createContext, useContext, ReactNode } from 'react'
import { useAuthSafe } from './AuthContext'
import { Permission, PermissionString, UserRole, ROLE_PERMISSIONS, PermissionContextType } from '../types/permissions'

const PermissionContext = createContext<PermissionContextType | undefined>(undefined)

interface PermissionProviderProps {
  children: ReactNode
}

export const PermissionProvider: React.FC<PermissionProviderProps> = ({ children }) => {
  const auth = useAuthSafe()
  
  const userRole = (auth?.user?.role as UserRole) || UserRole.USER
  const permissions = ROLE_PERMISSIONS[userRole]?.permissions || []

  const hasPermission = (permission: Permission | PermissionString): boolean => {
    return permissions.includes(permission as Permission)
  }

  const hasAnyPermission = (permissionsToCheck: (Permission | PermissionString)[]): boolean => {
    return permissionsToCheck.some(permission => permissions.includes(permission as Permission))
  }

  const hasAllPermissions = (permissionsToCheck: (Permission | PermissionString)[]): boolean => {
    return permissionsToCheck.every(permission => permissions.includes(permission as Permission))
  }

  const value: PermissionContextType = {
    userRole,
    permissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions
  }

  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  )
}

export const usePermissions = (): PermissionContextType => {
  const context = useContext(PermissionContext)
  if (context === undefined) {
    throw new Error('usePermissions deve ser usado dentro de um PermissionProvider')
  }
  return context
}
