import React, { useEffect, useRef } from 'react'
import { icons } from '../../config/icons'

/** Posições aproximadas de cada estado no mapa (Norte do Brasil), em % do tamanho do mapa */
const STATE_POSITIONS: Record<string, { left: string; top: string }> = {
  AC: { left: '15%', top: '70%' },  // Acre — oeste
  AP: { left: '82%', top: '28%' },  // Amapá — nordeste
  AM: { left: '48%', top: '45%' },  // Amazonas — centro
  PA: { left: '70%', top: '55%' },  // Pará — leste
  RO: { left: '28%', top: '78%' }, // Rondônia — sudoeste
  RR: { left: '50%', top: '18%' }, // Roraima — norte
}

interface StateInfo {
  id: string
  name: string
}

interface InteractiveMapProps {
  selectedState: string | null
  onSelectState: (stateId: string) => void
  /** Lista de estados com id e nome (para rótulos no mapa) */
  states: StateInfo[]
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  selectedState,
  onSelectState,
  states,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const stateRefsMap = useRef<Record<string, HTMLButtonElement | null>>({})

  useEffect(() => {
    if (!selectedState) return
    const el = stateRefsMap.current[selectedState]
    if (el && containerRef.current) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' })
    }
  }, [selectedState])

  return (
    <div
      ref={containerRef}
      className="flex justify-center overflow-auto rounded-xl border border-gray-200 bg-white/80 shadow-sm"
      style={{ maxHeight: 'min(420px, 50vh)' }}
    >
      <div className="relative inline-block min-w-0">
        <img
          src={icons.mapaComLigacoes}
          alt="Mapa da região Norte — clique na sigla do estado para selecionar"
          className="max-w-md w-full h-auto object-contain opacity-90 block"
          draggable={false}
        />
        {/* Overlay: áreas clicáveis com sigla visível (AC, AM, etc.) */}
        <div className="absolute inset-0 pointer-events-none [&>*]:pointer-events-auto">
          {states.map((state) => {
            const pos = STATE_POSITIONS[state.id]
            if (!pos) return null
            const isSelected = selectedState === state.id
            return (
              <button
                key={state.id}
                ref={(el) => { stateRefsMap.current[state.id] = el }}
                type="button"
                onClick={() => onSelectState(state.id)}
                title={`${state.name} (${state.id}) — Clique para selecionar`}
                aria-label={`Selecionar ${state.name} (${state.id})`}
                className="absolute flex items-center justify-center w-[14%] min-w-[48px] aspect-square rounded-full cursor-pointer transform -translate-x-1/2 -translate-y-1/2 transition-all duration-200 border-2 font-bold text-sm text-japhub-black hover:scale-110 hover:border-japhub-gray-dark hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-japhub-gray-dark"
                style={{
                  left: pos.left,
                  top: pos.top,
                  backgroundColor: isSelected ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.85)',
                  borderColor: isSelected ? '#3E3F40' : 'rgba(62,63,64,0.4)',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
                }}
              >
                {state.id}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
