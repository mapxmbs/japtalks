import React from 'react'
import { Building2, X } from 'lucide-react'

interface Sector {
  id: string
  name: string
  description: string
  color: string
  icon: string
}

interface SectorFilterProps {
  sectors: Sector[]
  selectedSector: string | null
  onSectorChange: (sectorId: string | null) => void
  totalForms: number
}

export const SectorFilter: React.FC<SectorFilterProps> = ({
  sectors,
  selectedSector,
  onSectorChange,
  totalForms
}) => {
  const selectedSectorData = sectors.find(s => s.id === selectedSector)

  return (
    <div className="mb-8">
      {/* Filtro Ativo */}
      {selectedSector && selectedSectorData && (
        <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div 
                className="w-10 h-10 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: selectedSectorData.color + '20' }}
              >
                <Building2 
                  className="w-5 h-5" 
                  style={{ color: selectedSectorData.color }}
                />
              </div>
              <div>
                <h3 className="font-semibold text-japhub-text">
                  {selectedSectorData.name}
                </h3>
                <p className="text-sm text-gray-600">
                  {selectedSectorData.description}
                </p>
              </div>
            </div>
            <button
              onClick={() => onSectorChange(null)}
              className="flex items-center space-x-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              <X className="w-4 h-4" />
              <span>Limpar filtro</span>
            </button>
          </div>
        </div>
      )}

      {/* Lista de Setores */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-japhub-text">
            {selectedSector ? 'Outros Setores' : 'Filtrar por Setor'}
          </h2>
          <span className="text-sm text-gray-500">
            {totalForms} formulário{totalForms !== 1 ? 's' : ''} disponível{totalForms !== 1 ? 'is' : ''}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Opção "Todos" */}
          <button
            onClick={() => onSectorChange(null)}
            className={`p-4 rounded-lg border-2 transition-all text-left ${
              !selectedSector
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                !selectedSector ? 'bg-primary-100' : 'bg-gray-100'
              }`}>
                <Building2 className={`w-4 h-4 ${
                  !selectedSector ? 'text-primary-600' : 'text-gray-600'
                }`} />
              </div>
              <div>
                <h3 className={`font-medium ${
                  !selectedSector ? 'text-primary-900' : 'text-japhub-text'
                }`}>
                  Todos os Setores
                </h3>
                <p className={`text-sm ${
                  !selectedSector ? 'text-primary-600' : 'text-gray-500'
                }`}>
                  Ver todos os formulários
                </p>
              </div>
            </div>
          </button>

          {/* Setores */}
          {sectors.map((sector) => (
            <button
              key={sector.id}
              onClick={() => onSectorChange(sector.id)}
              className={`p-4 rounded-lg border-2 transition-all text-left ${
                selectedSector === sector.id
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex items-center space-x-3">
                <div 
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ 
                    backgroundColor: selectedSector === sector.id 
                      ? sector.color + '20' 
                      : sector.color + '10'
                  }}
                >
                  <Building2 
                    className="w-4 h-4" 
                    style={{ color: sector.color }}
                  />
                </div>
                <div>
                  <h3 className={`font-medium ${
                    selectedSector === sector.id ? 'text-primary-900' : 'text-japhub-text'
                  }`}>
                    {sector.name}
                  </h3>
                  <p className={`text-sm ${
                    selectedSector === sector.id ? 'text-primary-600' : 'text-gray-500'
                  }`}>
                    {sector.description}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
