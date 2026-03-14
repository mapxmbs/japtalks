import React from 'react'
import { Link } from 'react-router-dom'
import { Building2, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react'
import { Form } from '../../types/form'
import { StaggeredWrapper } from '../ui/AnimatedWrapper'

interface Sector {
  id: string
  name: string
  description: string
  color: string
  icon: string
}

interface SectorCardProps {
  sector: Sector
  forms: Form[]
  isExpanded: boolean
  onToggle: () => void
  animationIndex?: number
}

export const SectorCard: React.FC<SectorCardProps> = ({
  sector,
  forms,
  isExpanded,
  onToggle,
  animationIndex = 0
}) => {
  return (
    <StaggeredWrapper index={animationIndex} className="w-full">
      <div className="bg-[#ffffff] rounded-lg border border-gray-200 shadow-card overflow-hidden hover:shadow-md hover:-translate-y-1 transition-all duration-200 ease-out group">
        {/* Header do Setor */}
        <button
          onClick={onToggle}
          className="w-full p-4 sm:p-6 text-left hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-inset group-hover:bg-gray-50"
        >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
            <div 
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center transition-transform duration-200 group-hover:scale-110 flex-shrink-0"
              style={{ backgroundColor: sector.color + '20' }}
            >
              <Building2 
                className="w-5 h-5 sm:w-6 sm:h-6 transition-colors duration-200" 
                style={{ color: sector.color }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-lg sm:text-xl font-semibold text-japhub-text truncate">
                {sector.name}
              </h3>
              <p className="text-sm text-gray-600 line-clamp-2 sm:line-clamp-1">
                {sector.description}
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
            <span className="text-xs sm:text-sm text-gray-500 hidden sm:inline">
              {forms.length} formulário{forms.length !== 1 ? 's' : ''}
            </span>
            <span className="text-xs text-gray-500 sm:hidden">
              {forms.length}
            </span>
            <div className="transition-transform duration-200 group-hover:scale-110">
              {isExpanded ? (
                <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 transition-colors duration-200" />
              ) : (
                <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 transition-colors duration-200" />
              )}
            </div>
          </div>
        </div>
      </button>

        {/* Lista de Formulários */}
        {isExpanded && (
          <div className="border-t border-gray-200 bg-gray-50 transition-all duration-300 ease-out">
          {forms.length === 0 ? (
            <div className="p-4 sm:p-6 text-center text-gray-500">
              <p className="text-sm sm:text-base">Nenhum formulário disponível neste setor</p>
            </div>
          ) : (
            <div className="p-3 sm:p-4 space-y-2">
              {forms.map((form, index) => (
                <Link
                  key={form.id}
                  to={`/form/${form.id}`}
                  className="group block p-3 sm:p-4 bg-[#ffffff] rounded-lg border border-gray-200 shadow-card hover:border-primary-300 hover:shadow-md transition-all duration-200 hover:scale-[1.01] sm:hover:scale-[1.02] hover:-translate-y-0.5"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex items-start sm:items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-japhub-text group-hover:text-primary-600 transition-colors text-sm sm:text-base line-clamp-2">
                        {form.title}
                      </h4>
                      {form.description && (
                        <p className="text-xs sm:text-sm text-gray-600 mt-1 line-clamp-2">
                          {form.description}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row items-end sm:items-center space-y-1 sm:space-y-0 sm:space-x-2 flex-shrink-0">
                      <div className="flex items-center space-x-1 sm:space-x-2">
                        {form.formSchema.settings.requireAuthentication && (
                          <span className="inline-flex items-center px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            <span className="hidden sm:inline">Login necessário</span>
                            <span className="sm:hidden">🔒</span>
                          </span>
                        )}
                        <span className="text-xs text-gray-500 whitespace-nowrap">
                          {form.formSchema.fields.length} campo{form.formSchema.fields.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-primary-500 transition-all duration-200 group-hover:translate-x-1" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
          </div>
        )}
      </div>
    </StaggeredWrapper>
  )
}
