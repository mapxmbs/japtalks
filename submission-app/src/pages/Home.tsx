/**
 * HOME PAGE - Design estilo JotForm
 * 
 * Visual moderno com cards organizados por setor/categoria
 * - Cards coloridos por setor com ícones
 * - Grid responsivo de formulários
 * - Animações e transições suaves
 * - 100% responsivo
 */

import React, { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Header } from '../components/layout/Header'
import { AccessibilityMenu } from '../components/ui/AccessibilityMenu'
import { Form } from '../types/form'
import { 
  Search, 
  ChevronRight, 
  FileText, 
  Building2, 
  Users, 
  Briefcase, 
  DollarSign, 
  Truck, 
  Settings, 
  ClipboardList,
  Package,
  Shield,
  HeartPulse,
  Megaphone,
  FolderOpen,
  Lock,
  Sparkles
} from 'lucide-react'
import { useGetWithConfig } from '../hooks/useApiWithConfig'

// Mapeamento de ícones por nome do setor (fallback)
const getSectorIcon = (sectorName: string, iconName?: string) => {
  const iconMap: Record<string, React.ElementType> = {
    'rh': Users,
    'recursos humanos': Users,
    'financeiro': DollarSign,
    'financas': DollarSign,
    'administrativo': Briefcase,
    'admin': Briefcase,
    'logistica': Truck,
    'logística': Truck,
    'ti': Settings,
    'tecnologia': Settings,
    'qualidade': ClipboardList,
    'estoque': Package,
    'seguranca': Shield,
    'segurança': Shield,
    'saude': HeartPulse,
    'saúde': HeartPulse,
    'marketing': Megaphone,
    'comercial': Building2,
    'vendas': Building2,
  }
  
  const normalizedName = sectorName.toLowerCase().trim()
  return iconMap[normalizedName] || FolderOpen
}

// Função para gerar cor de fundo suave baseada na cor do setor
const getLightColor = (color: string, opacity: number = 0.1) => {
  return `${color}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`
}

export const Home: React.FC = () => {
  const { user, isAuthenticated } = useAuth()
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedSector, setSelectedSector] = useState<string | null>(null)

  const { data: formsData, loading: formsLoading } = useGetWithConfig<Form[]>('/public/forms', { immediate: true })
  const { data: sectorsData, loading: sectorsLoading } = useGetWithConfig<any[]>('/public/sectors', { immediate: true })

  const forms = formsData || []
  const sectors = sectorsData || []
  const isLoading = formsLoading.isLoading || sectorsLoading.isLoading

  // Filtrar e agrupar
  const filteredForms = useMemo(() => {
    return forms.filter((form: Form) =>
      !searchTerm || form.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      form.description?.toLowerCase().includes(searchTerm.toLowerCase())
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
    
    // Se houver formulários sem setor, adicionar seção "Geral"
    if (formsWithoutSector.length > 0) {
      return [
        ...sectorsWithForms,
        {
          id: 'no-sector',
          name: 'Geral',
          description: 'Formulários gerais',
          color: '#64748b',
          forms: formsWithoutSector
        }
      ]
    }

    return sectorsWithForms
  }, [sectors, filteredForms])

  // Filtrar por setor selecionado
  const displayedSectors = useMemo(() => {
    if (!selectedSector) return formsBySector
    return formsBySector.filter(s => s.id === selectedSector)
  }, [formsBySector, selectedSector])

  // Contagem total de formulários
  const totalForms = forms.length

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-white to-primary-50/30 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-primary-200 rounded-full animate-spin border-t-primary-600 mx-auto" />
            <Sparkles className="w-6 h-6 text-primary-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-neutral-600 mt-4 font-medium">Carregando formulários...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-white to-primary-50/30">
      <Header user={user} isAuthenticated={isAuthenticated} />

      {/* Hero Section - Estilo JotForm */}
      <div className="relative overflow-hidden">
        {/* Background decorativo */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-primary-100 rounded-full blur-3xl opacity-50" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-accent-100 rounded-full blur-3xl opacity-50" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 py-12 sm:py-16 lg:py-20">
          <div className="text-center max-w-3xl mx-auto">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-100 text-primary-700 rounded-full text-sm font-medium mb-6 animate-fade-in">
              <FileText className="w-4 h-4" />
              <span>{totalForms} formulários disponíveis</span>
            </div>

            {/* Título */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-neutral-900 mb-4 animate-fade-in" style={{ animationDelay: '100ms' }}>
              Formulários
              <span className="text-primary-600"> Inteligentes</span>
            </h1>
            
            <p className="text-lg sm:text-xl text-neutral-600 mb-8 animate-fade-in" style={{ animationDelay: '200ms' }}>
              Selecione o formulário que você precisa preencher. 
              <br className="hidden sm:block" />
              Organizado por setor para facilitar sua busca.
            </p>

            {/* Barra de Busca Premium */}
            <div className="max-w-2xl mx-auto animate-slide-up" style={{ animationDelay: '300ms' }}>
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-primary-500 to-accent-500 rounded-2xl blur-xl opacity-20 group-focus-within:opacity-30 transition-opacity" />
                <div className="relative flex items-center bg-white rounded-2xl shadow-lg border-2 border-neutral-200 focus-within:border-primary-500 transition-all overflow-hidden">
                  <Search className="w-6 h-6 text-neutral-400 ml-5" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar formulário por nome ou descrição..."
                    className="flex-1 px-4 py-4 text-base sm:text-lg bg-transparent border-none focus:outline-none text-neutral-900 placeholder:text-neutral-400"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="px-4 py-2 mr-2 text-sm font-medium text-neutral-500 hover:text-neutral-700 transition-colors"
                    >
                      Limpar
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filtro de Setores - Pills */}
      {formsBySector.length > 1 && (
        <div className="sticky top-16 z-40 bg-white/80 backdrop-blur-md border-b border-neutral-200/50 shadow-sm">
          <div className="max-w-6xl mx-auto px-4 py-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
              <button
                onClick={() => setSelectedSector(null)}
                className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  !selectedSector 
                    ? 'bg-primary-600 text-white shadow-md' 
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                Todos
              </button>
              {formsBySector.map((sector: any) => {
                const Icon = getSectorIcon(sector.name)
                return (
                  <button
                    key={sector.id}
                    onClick={() => setSelectedSector(sector.id === selectedSector ? null : sector.id)}
                    className={`flex-shrink-0 flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      selectedSector === sector.id
                        ? 'text-white shadow-md'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                    style={selectedSector === sector.id ? { backgroundColor: sector.color } : {}}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{sector.name}</span>
                    <span className={`px-1.5 py-0.5 rounded-full text-xs ${
                      selectedSector === sector.id ? 'bg-white/20' : 'bg-neutral-200'
                    }`}>
                      {sector.forms.length}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Lista de Setores e Formulários */}
      <main className="max-w-6xl mx-auto px-4 py-8 sm:py-12">
        <div className="space-y-12">
          {displayedSectors.map((sector: any, sectorIndex: number) => {
            const SectorIcon = getSectorIcon(sector.name)
            
            return (
              <section 
                key={sector.id} 
                className="animate-fade-in"
                style={{ animationDelay: `${sectorIndex * 100}ms` }}
              >
                {/* Header do Setor */}
                <div className="flex items-center gap-4 mb-6">
                  <div 
                    className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-transform hover:scale-105"
                    style={{ backgroundColor: sector.color }}
                  >
                    <SectorIcon className="w-7 h-7 text-white" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900">
                      {sector.name}
                    </h2>
                    {sector.description && (
                      <p className="text-neutral-500 text-sm mt-0.5">{sector.description}</p>
                    )}
                  </div>
                  <div 
                    className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium"
                    style={{ 
                      backgroundColor: getLightColor(sector.color, 0.15),
                      color: sector.color 
                    }}
                  >
                    <FileText className="w-4 h-4" />
                    {sector.forms.length} {sector.forms.length === 1 ? 'formulário' : 'formulários'}
                  </div>
                </div>

                {/* Grid de Formulários */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sector.forms.map((form: Form, formIndex: number) => (
                    <Link
                      key={form.id}
                      to={`/form/${form.id}`}
                      className="group relative bg-white rounded-2xl border-2 border-neutral-200 p-5 transition-all duration-300 hover:border-transparent hover:shadow-xl hover:-translate-y-1 overflow-hidden"
                      style={{ animationDelay: `${(sectorIndex * 100) + (formIndex * 50)}ms` }}
                    >
                      {/* Borda colorida no hover */}
                      <div 
                        className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                        style={{ 
                          boxShadow: `inset 0 0 0 2px ${sector.color}`,
                        }}
                      />
                      
                      {/* Gradiente de fundo no hover */}
                      <div 
                        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                        style={{ 
                          background: `linear-gradient(135deg, ${getLightColor(sector.color, 0.05)} 0%, transparent 100%)`
                        }}
                      />

                      <div className="relative">
                        {/* Ícone e Badge */}
                        <div className="flex items-start justify-between mb-4">
                          <div 
                            className="w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 group-hover:rotate-3"
                            style={{ backgroundColor: getLightColor(sector.color, 0.15) }}
                          >
                            <FileText 
                              className="w-6 h-6 transition-colors"
                              style={{ color: sector.color }}
                            />
                          </div>
                          
                          {form.formSchema?.settings?.requireAuthentication && (
                            <div className="flex items-center gap-1 px-2 py-1 bg-warning-100 text-warning-700 rounded-full text-xs font-medium">
                              <Lock className="w-3 h-3" />
                              Login
                            </div>
                          )}
                        </div>

                        {/* Título e Descrição */}
                        <h3 className="text-lg font-semibold text-neutral-900 group-hover:text-primary-600 transition-colors mb-2 line-clamp-2">
                          {form.title}
                        </h3>
                        
                        {form.description && (
                          <p className="text-sm text-neutral-500 line-clamp-2 mb-4">
                            {form.description}
                          </p>
                        )}

                        {/* Footer do Card */}
                        <div className="flex items-center justify-between pt-4 border-t border-neutral-100">
                          <span className="text-xs text-neutral-400">
                            {form.formSchema?.fields?.length || 0} campos
                          </span>
                          
                          <div 
                            className="flex items-center gap-1 text-sm font-medium transition-all group-hover:gap-2"
                            style={{ color: sector.color }}
                          >
                            <span>Preencher</span>
                            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )
          })}
        </div>

        {/* Empty State */}
        {displayedSectors.length === 0 && (
          <div className="text-center py-20 animate-fade-in">
            <div className="w-24 h-24 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="w-12 h-12 text-neutral-300" />
            </div>
            <h3 className="text-xl font-semibold text-neutral-900 mb-2">
              Nenhum formulário encontrado
            </h3>
            <p className="text-neutral-500 mb-6">
              {searchTerm 
                ? `Não encontramos resultados para "${searchTerm}"`
                : 'Não há formulários disponíveis no momento'
              }
            </p>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="btn btn-primary"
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
