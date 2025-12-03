/**
 * HOME PAGE - Cards de Setor Clean
 * 
 * Design minimalista focado em usabilidade para colaboradores
 * - Formulários separados por setor
 * - Visual limpo e profissional
 * - 100% responsivo
 */

import React, { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Header } from '../components/layout/Header'
import { AccessibilityMenu } from '../components/ui/AccessibilityMenu'
import { Form } from '../types/form'
import { Search, ChevronRight } from 'lucide-react'
import { useGetWithConfig } from '../hooks/useApiWithConfig'

export const Home: React.FC = () => {
  const { user, isAuthenticated } = useAuth()
  const [searchTerm, setSearchTerm] = useState('')

  const { data: formsData, loading: formsLoading } = useGetWithConfig<Form[]>('/public/forms', { immediate: true })
  const { data: sectorsData, loading: sectorsLoading } = useGetWithConfig<any[]>('/public/sectors', { immediate: true })

  const forms = formsData || []
  const sectors = sectorsData || []
  const isLoading = formsLoading.isLoading || sectorsLoading.isLoading

  // Filtrar e agrupar
  const filteredForms = useMemo(() => {
    return forms.filter((form: Form) =>
      !searchTerm || form.title.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [forms, searchTerm])

  const formsBySector = useMemo(() => {
    // Formulários com setor definido
    const sectorsWithForms = sectors
      .map((sector: any) => ({
        ...sector,
        forms: filteredForms.filter((form: Form) => form.sector?.id === sector.id)
      }))
      .filter((sector: any) => sector.forms.length > 0)

    // Formulários sem setor (órfãos)
    const formsWithoutSector = filteredForms.filter((form: Form) => !form.sector || !form.sector.id)
    
    // Se houver formulários sem setor, adicionar seção "Sem Categoria"
    if (formsWithoutSector.length > 0) {
      return [
        ...sectorsWithForms,
        {
          id: 'no-sector',
          name: 'Sem Categoria',
          color: '#64748b', // Neutral 500
          forms: formsWithoutSector
        }
      ]
    }

    return sectorsWithForms
  }, [sectors, filteredForms])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading-spinner w-12 h-12 mx-auto mb-4" />
          <p className="text-neutral-600">Carregando formulários...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <Header user={user} isAuthenticated={isAuthenticated} />

      {/* Hero minimalista */}
      <div className="bg-white border-b border-neutral-200">
        <div className="max-w-4xl mx-auto px-4 py-12 sm:py-16 text-center">
          <h1 className="text-3xl sm:text-4xl font-bold text-neutral-900 mb-4 animate-fade-in">
            Formulários
          </h1>
          <p className="text-neutral-600 mb-8 animate-fade-in" style={{ animationDelay: '100ms' }}>
            Selecione o formulário que você precisa preencher
          </p>

          {/* Busca minimalista */}
          <div className="max-w-xl mx-auto relative animate-slide-up" style={{ animationDelay: '200ms' }}>
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar formulário..."
              className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-neutral-200 focus:border-primary-500 focus:outline-none transition-colors text-base"
            />
          </div>
        </div>
      </div>

      {/* Lista de setores */}
      <main className="max-w-4xl mx-auto px-4 py-8 sm:py-12">
        <div className="space-y-8">
          {formsBySector.map((sector: any, index: number) => (
            <div key={sector.id} className="animate-fade-in" style={{ animationDelay: `${300 + index * 100}ms` }}>
              {/* Cabeçalho do Setor */}
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-1 h-8 rounded-full"
                  style={{ backgroundColor: sector.color }}
                />
                <h2 className="text-xl sm:text-2xl font-bold text-neutral-900">
                  {sector.name}
                </h2>
              </div>

              {/* Lista de Formulários */}
              <div className="bg-white rounded-2xl border border-neutral-200 divide-y divide-neutral-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                {sector.forms.map((form: Form) => (
                  <Link
                    key={form.id}
                    to={`/form/${form.id}`}
                    className="group flex items-center justify-between px-6 py-4 hover:bg-neutral-50 transition-colors"
                  >
                    <span className="text-base font-medium text-neutral-700 group-hover:text-primary-600 transition-colors">
                      {form.title}
                    </span>
                    <ChevronRight className="w-5 h-5 text-neutral-400 group-hover:text-primary-600 group-hover:translate-x-1 transition-all" />
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {formsBySector.length === 0 && (
          <div className="text-center py-16 animate-fade-in">
            <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-neutral-400" />
            </div>
            <p className="text-neutral-600">
              {searchTerm ? 'Nenhum formulário encontrado' : 'Nenhum formulário disponível'}
            </p>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="mt-4 btn btn-outline"
              >
                Limpar busca
              </button>
            )}
          </div>
        )}
      </main>

      {/* Menu de Acessibilidade */}
      <AccessibilityMenu />
    </div>
  )
}
