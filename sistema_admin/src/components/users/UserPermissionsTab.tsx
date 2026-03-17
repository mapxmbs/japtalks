import React, { useState, useEffect } from 'react'
import { Shield, Loader2 } from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { User } from '../../types/user'
import { API_BASE_URL, getAuthHeaders } from '../../utils/apiConfig'

interface UserPermissionsTabProps {
  user: User
  onClose: () => void
}

export const UserPermissionsTab: React.FC<UserPermissionsTabProps> = ({ user, onClose }) => {
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  
  // Permissões de apps
  const [appAccess, setAppAccess] = useState({
    frontend: false,
    dashboard: false,
    submission: false,
    japfinance: false,
    vehicle: false,
    japstation: false
  })

  useEffect(() => {
    loadData()
  }, [user.id])

  const loadData = async () => {
    try {
      setIsLoading(true)
      
      const permsResponse = await axios.get(
        `${API_BASE_URL}/permissions/user/${user.id}/details`,
        { headers: getAuthHeaders() }
      )
      
      if (permsResponse.data.success) {
        const { apps } = permsResponse.data.data
        setAppAccess({
          frontend: !!apps.frontend,
          dashboard: !!apps.dashboard,
          submission: !!apps.submission,
          japfinance: !!apps.japfinance,
          vehicle: !!apps.vehicle,
          japstation: !!apps.japstation
        })
      }
    } catch (error) {
      console.error('Erro ao carregar permissões:', error)
      toast.error('Erro ao carregar permissões')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      setIsSaving(true)
      
      await axios.post(
        `${API_BASE_URL}/permissions/batch`,
        { userId: user.id, apps: appAccess },
        { headers: { ...getAuthHeaders() } }
      )
      
      toast.success('Permissões salvas com sucesso!')
      onClose()
    } catch (error) {
      console.error('Erro ao salvar permissões:', error)
      toast.error('Erro ao salvar permissões')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-gray-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold text-japhub-text">Permissões de {user.name}</h3>
          <p className="text-sm text-gray-600 mt-1">Gerencie o acesso aos aplicativos</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 flex items-center gap-2"
          >
            {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            Salvar Permissões
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Acesso aos Apps */}
        <div className="bg-white border rounded-lg p-6">
          <h4 className="text-lg font-semibold text-japhub-text mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Acesso aos Aplicativos
          </h4>
          
          <div className="space-y-3">
            <label className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
              <input
                type="checkbox"
                checked={appAccess.frontend}
                onChange={(e) => setAppAccess({ ...appAccess, frontend: e.target.checked })}
                className="w-5 h-5 text-gray-800 rounded focus:ring-2 focus:ring-gray-500"
              />
              <div className="flex-1">
                <p className="font-medium text-japhub-text">Frontend Administrativo</p>
                <p className="text-sm text-gray-600">Gerenciar formulários, usuários e configurações</p>
              </div>
            </label>
            
            <label className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
              <input
                type="checkbox"
                checked={appAccess.dashboard}
                onChange={(e) => setAppAccess({ ...appAccess, dashboard: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex-1">
                <p className="font-medium text-japhub-text">Dashboard</p>
                <p className="text-sm text-gray-600">Visualizar relatórios e aprovar submissões</p>
              </div>
            </label>
            
            <label className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
              <input
                type="checkbox"
                checked={appAccess.submission}
                onChange={(e) => setAppAccess({ ...appAccess, submission: e.target.checked })}
                className="w-5 h-5 text-green-600 rounded focus:ring-2 focus:ring-green-500"
              />
              <div className="flex-1">
                <p className="font-medium text-japhub-text">Submission App</p>
                <p className="text-sm text-gray-600">Preencher e enviar formulários</p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
              <input
                type="checkbox"
                checked={appAccess.japfinance}
                onChange={(e) => setAppAccess({ ...appAccess, japfinance: e.target.checked })}
                className="w-5 h-5 text-rose-600 rounded focus:ring-2 focus:ring-rose-500"
              />
              <div className="flex-1">
                <p className="font-medium text-japhub-text">JAPFinance</p>
                <p className="text-sm text-gray-600">Contas a pagar, compliance e dashboards financeiros</p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
              <input
                type="checkbox"
                checked={appAccess.vehicle}
                onChange={(e) => setAppAccess({ ...appAccess, vehicle: e.target.checked })}
                className="w-5 h-5 text-amber-600 rounded focus:ring-2 focus:ring-amber-500"
              />
              <div className="flex-1">
                <p className="font-medium text-japhub-text">JAPLog</p>
                <p className="text-sm text-gray-600">Logística, gestão de frotas, mapa e checklist</p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
              <input
                type="checkbox"
                checked={appAccess.japstation}
                onChange={(e) => setAppAccess({ ...appAccess, japstation: e.target.checked })}
                className="w-5 h-5 text-indigo-600 rounded focus:ring-2 focus:ring-indigo-500"
              />
              <div className="flex-1">
                <p className="font-medium text-japhub-text">JapStation</p>
                <p className="text-sm text-gray-600">Gestão de projetos de inovação</p>
              </div>
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}

