import React from 'react'
import { useAuth } from '../../hooks/useAuth'
import { usePermissions } from '../../hooks/usePermissions'
import { Permission } from '../../types/permissions'

export const PermissionTest: React.FC = () => {
  const { user, isAuthenticated, error } = useAuth()
  const { userRole, permissions, hasPermission } = usePermissions()

  if (!isAuthenticated) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
        <h3 className="text-lg font-semibold text-red-800">Não Autenticado</h3>
        <p className="text-red-600">Usuário não está logado</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
        <h3 className="text-lg font-semibold text-red-800">Erro de Autenticação</h3>
        <p className="text-red-600">{error}</p>
      </div>
    )
  }

  return (
    <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
      <h2 className="text-2xl font-bold text-japhub-black mb-6">Teste de Permissões</h2>
      
      {/* Informações do Usuário */}
      <div className="mb-6 p-4 bg-blue-50 border border-gray-200 rounded-lg">
        <h3 className="text-lg font-semibold text-blue-800 mb-2">Informações do Usuário</h3>
        <div className="space-y-2 text-sm">
          <p><strong>Nome:</strong> {user?.name}</p>
          <p><strong>Email:</strong> {user?.email}</p>
          <p><strong>Role:</strong> <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded">{userRole}</span></p>
          <p><strong>Permissões:</strong> {permissions.length} permissões</p>
        </div>
      </div>

      {/* Teste de Permissões */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-japhub-black">Teste de Permissões Específicas</h3>
        
        <div className="grid grid-cols-2 gap-4">
          <div className={`p-3 rounded-lg border ${hasPermission(Permission.VIEW_FORMS) ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center justify-between">
              <span className="font-medium">Visualizar Formulários</span>
              <span className={`px-2 py-1 rounded text-xs ${hasPermission(Permission.VIEW_FORMS) ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {hasPermission(Permission.VIEW_FORMS) ? 'Permitido' : 'Negado'}
              </span>
            </div>
          </div>

          <div className={`p-3 rounded-lg border ${hasPermission(Permission.CREATE_FORMS) ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center justify-between">
              <span className="font-medium">Criar Formulários</span>
              <span className={`px-2 py-1 rounded text-xs ${hasPermission(Permission.CREATE_FORMS) ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {hasPermission(Permission.CREATE_FORMS) ? 'Permitido' : 'Negado'}
              </span>
            </div>
          </div>

          <div className={`p-3 rounded-lg border ${hasPermission(Permission.APPROVE_SUBMISSIONS) ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center justify-between">
              <span className="font-medium">Aprovar Submissões</span>
              <span className={`px-2 py-1 rounded text-xs ${hasPermission(Permission.APPROVE_SUBMISSIONS) ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {hasPermission(Permission.APPROVE_SUBMISSIONS) ? 'Permitido' : 'Negado'}
              </span>
            </div>
          </div>

          <div className={`p-3 rounded-lg border ${hasPermission(Permission.VIEW_REPORTS) ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center justify-between">
              <span className="font-medium">Visualizar Relatórios</span>
              <span className={`px-2 py-1 rounded text-xs ${hasPermission(Permission.VIEW_REPORTS) ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {hasPermission(Permission.VIEW_REPORTS) ? 'Permitido' : 'Negado'}
              </span>
            </div>
          </div>

          <div className={`p-3 rounded-lg border ${hasPermission(Permission.MANAGE_PERMISSIONS) ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center justify-between">
              <span className="font-medium">Gerenciar Permissões</span>
              <span className={`px-2 py-1 rounded text-xs ${hasPermission(Permission.MANAGE_PERMISSIONS) ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {hasPermission(Permission.MANAGE_PERMISSIONS) ? 'Permitido' : 'Negado'}
              </span>
            </div>
          </div>

          <div className={`p-3 rounded-lg border ${hasPermission(Permission.MANAGE_SETTINGS) ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center justify-between">
              <span className="font-medium">Gerenciar Configurações</span>
              <span className={`px-2 py-1 rounded text-xs ${hasPermission(Permission.MANAGE_SETTINGS) ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {hasPermission(Permission.MANAGE_SETTINGS) ? 'Permitido' : 'Negado'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Lista de Todas as Permissões */}
      <div className="mt-6">
        <h3 className="text-lg font-semibold text-japhub-black mb-3">Todas as Permissões do Usuário</h3>
        <div className="grid grid-cols-1 gap-2">
          {permissions.map((permission) => (
            <div key={permission} className="flex items-center space-x-2 p-2 bg-japhub-gray-light rounded">
              <span className="w-2 h-2 bg-japhub-gray-dark rounded-full"></span>
              <span className="text-sm text-japhub-gray-dark">{permission}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
