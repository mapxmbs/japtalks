import React, { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Header } from '../components/layout/Header'
import { AccessibilityMenu } from '../components/ui/AccessibilityMenu'
import { Form } from '../types/form'
import {
  Search,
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
  Inbox,
  X,
  LayoutGrid,
} from 'lucide-react'
import { useGetWithConfig } from '../hooks/useApiWithConfig'

const getSectorIcon = (sectorName: string): React.ElementType => {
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
  return iconMap[sectorName.toLowerCase().trim()] || FolderOpen
}

export const Home: React.FC = () => {
  const { user, isAuthenticated } = useAuth()
  const [searchTerm, setSearchTerm] = useState('')

  const { data: formsData, loading: formsLoading } = useGetWithConfig<Form[]>('/public/forms', { immediate: true })
  const { data: sectorsData, loading: sectorsLoading } = useGetWithConfig<any[]>('/public/sectors', { immediate: true })

  const forms = formsData || []
  const sectors = sectorsData || []
  const isLoading = formsLoading.isLoading || sectorsLoading.isLoading

  const filteredForms = useMemo(() => {
    return forms.filter((form: Form) =>
      !searchTerm ||
      form.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      form.description?.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [forms, searchTerm])

  const displayedSectors = useMemo(() => {
    const sectorsWithForms = sectors
      .map((sector: any) => ({
        ...sector,
        forms: filteredForms.filter((form: Form) => form.sector?.id === sector.id),
      }))
      .filter((sector: any) => sector.forms.length > 0)

    const formsWithoutSector = filteredForms.filter((form: Form) => !form.sector?.id)

    if (formsWithoutSector.length > 0) {
      return [
        ...sectorsWithForms,
        { id: 'no-sector', name: 'Geral', description: 'Formulários gerais', forms: formsWithoutSector },
      ]
    }

    return sectorsWithForms
  }, [sectors, filteredForms])

  // ── Loading ────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen bg-japhub-gray-light">
        <Header user={user} isAuthenticated={isAuthenticated} />

        {/* Search bar skeleton */}
        <div className="w-full max-w-[1536px] mx-auto px-6 py-6">
          <div className="h-14 w-full bg-gray-200 rounded-xl animate-pulse shadow-sm" />
        </div>

        {/* Cards skeleton */}
        <div className="max-w-[1536px] mx-auto px-6 py-8 space-y-10">
          {[1, 2].map(i => (
            <div key={i}>
              <div className="flex items-center justify-between mb-8 gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gray-200 rounded-xl animate-pulse" />
                  <div className="space-y-2">
                    <div className="h-6 w-40 bg-gray-200 rounded animate-pulse" />
                    <div className="h-3 w-56 bg-gray-100 rounded animate-pulse" />
                  </div>
                </div>
                <div className="h-8 w-28 bg-gray-100 rounded-full animate-pulse" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map(j => (
                  <div key={j} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-4 shadow-sm">
                    <div className="w-10 h-10 bg-gray-100 rounded-lg animate-pulse flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 bg-gray-200 rounded animate-pulse" />
                      <div className="h-3 w-2/3 bg-gray-100 rounded animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ── Page ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-japhub-gray-light font-sans text-japhub-black">
      <Header user={user} isAuthenticated={isAuthenticated} />

      {/* ── Search Bar (Hero) ── */}
      <div className="w-full max-w-[1536px] mx-auto px-6 py-6">
        <div className="relative flex items-center w-full shadow-sm border border-gray-200 rounded-xl bg-white">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-japhub-gray-medium pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar formulários..."
            className="h-14 w-full rounded-xl bg-white pl-12 pr-12 text-base text-japhub-gray-dark placeholder:text-japhub-gray-medium focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 border-0"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full p-1 hover:bg-japhub-gray-light text-japhub-gray-medium transition-colors"
              aria-label="Limpar busca"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* ── Main Content ── */}
      <main className="max-w-[1536px] mx-auto px-6 py-8 pb-24">

        {/* Empty state */}
        {displayedSectors.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 animate-fade-in">
            <div className="w-20 h-20 bg-white border border-gray-200 rounded-2xl flex items-center justify-center mb-5 shadow-sm">
              <Inbox className="w-9 h-9 text-japhub-gray-medium" />
            </div>
            <h3 className="text-lg font-bold text-japhub-black mb-2">
              Nenhum formulário encontrado
            </h3>
            <p className="text-sm text-japhub-gray-medium mb-6 text-center max-w-sm leading-relaxed">
              {searchTerm
                ? `Não encontramos resultados para "${searchTerm}". Tente outro termo.`
                : 'Não há formulários disponíveis no momento.'}
            </p>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="btn btn-secondary px-5 py-2.5 text-sm"
              >
                Limpar busca
              </button>
            )}
          </div>
        )}

        <div className="space-y-10">
          {displayedSectors.map((sector: any, sectorIndex: number) => {
            const SectorIcon = getSectorIcon(sector.name)

            return (
              <section
                key={sector.id}
                className="mb-8 animate-fade-in"
                style={{ animationDelay: `${sectorIndex * 80}ms` }}
              >
                {/* Sector Header */}
                <div className="flex items-start md:items-center justify-between mb-8 gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-japhub-gray-dark flex items-center justify-center shadow-sm flex-shrink-0">
                      <SectorIcon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-japhub-black tracking-tight">
                        {sector.name}
                      </h2>
                      {sector.description && (
                        <p className="text-sm text-japhub-gray-medium mt-1">
                          {sector.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="flex-shrink-0 text-sm font-medium text-japhub-gray-dark border border-gray-200 bg-white px-4 py-1.5 rounded-full">
                    {sector.forms.length} {sector.forms.length === 1 ? 'formulário' : 'formulários'}
                  </span>
                </div>

                {/* Forms Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {sector.forms.map((form: Form, formIndex: number) => (
                    <Link
                      key={form.id}
                      to={`/form/${form.id}`}
                      className="group bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md hover:border-japhub-gray-dark hover:-translate-y-0.5 transition-all duration-200 flex items-center gap-4 h-full"
                      style={{ animationDelay: `${sectorIndex * 80 + formIndex * 40}ms` }}
                    >
                      <div className="w-10 h-10 rounded-lg bg-japhub-gray-light flex items-center justify-center flex-shrink-0 group-hover:bg-japhub-gray-dark transition-colors duration-200">
                        <FileText className="w-5 h-5 text-japhub-gray-dark group-hover:text-white transition-colors duration-200" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-japhub-gray-dark group-hover:text-japhub-black transition-colors line-clamp-2 leading-relaxed">
                          {form.title}
                        </h3>
                        {form.formSchema?.settings?.requireAuthentication && (
                          <span className="inline-flex items-center gap-1 mt-1 text-xs font-medium text-amber-600">
                            <Lock className="w-3 h-3" />
                            Requer login
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      </main>

      {/* Floating Action Button */}
      <button
        className="fixed bottom-8 right-8 w-14 h-14 rounded-full bg-japhub-gray-dark text-white shadow-lg hover:shadow-xl hover:scale-105 hover:bg-japhub-black transition-all duration-200 flex items-center justify-center z-40"
        title="Todos os Apps"
        onClick={() => window.history.back()}
      >
        <LayoutGrid className="w-6 h-6" />
      </button>

      <AccessibilityMenu />
    </div>
  )
}
