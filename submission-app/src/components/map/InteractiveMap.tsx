import React, { useEffect, useRef, useState } from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { icons } from '../../config/icons'

/** Posições das bolinhas em % da área do mapa (Norte do Brasil), para ficarem em cima de cada estado */
const STATE_POSITIONS: Record<string, { left: string; top: string }> = {
  AC: { left: '18%', top: '78%' },   // Acre — oeste, sul
  AP: { left: '78%', top: '26%' },   // Amapá — leste, norte
  AM: { left: '42%', top: '52%' },   // Amazonas — centro
  PA: { left: '68%', top: '58%' },   // Pará — leste
  RO: { left: '36%', top: '82%' },  // Rondônia — centro-sul
  RR: { left: '48%', top: '14%' },   // Roraima — norte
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
  const [imgError, setImgError] = useState(false)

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
      className="relative flex justify-center overflow-auto rounded-xl border border-gray-200 bg-white shadow-sm"
      style={{ maxHeight: 'min(420px, 50vh)', minHeight: '280px' }}
    >
      {/* Textura repetição logo lateral no fundo do mapa (padrão JAPHub) */}
      <div
        className="absolute inset-0 pointer-events-none rounded-xl"
        style={{
          backgroundImage: `url(${icons.repeticaoLogoLateral})`,
          backgroundRepeat: 'repeat',
          backgroundSize: '72px',
          opacity: 0.07,
        }}
        aria-hidden
      />
      <div className="relative z-10 inline-block min-w-0 w-full" style={{ minHeight: '260px' }}>
        {imgError ? (
          <div
            className={clsx(
              DesignTokens.typography.bodySmall,
              'flex min-h-[260px] w-full flex-col items-center justify-center p-6 text-center text-japhub-gray-medium',
            )}
          >
            <p className="mb-2">Mapa não carregou. Use os cards acima para selecionar o estado.</p>
            <p className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>
              No mapa, cada sigla indica o estado; clique nela para selecionar.
            </p>
          </div>
        ) : (
          <>
            <div className="relative max-w-md w-full mx-auto">
              <img
                src={icons.mapaComLigacoes}
                alt="Mapa da região Norte — clique na sigla do estado para selecionar"
                className="w-full h-auto object-contain opacity-90 block"
                draggable={false}
                onError={() => setImgError(true)}
              />
              {/* Overlay: bolinhas posicionadas em cima de cada estado no mapa */}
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
                      className={clsx(
                        DesignTokens.typography.mainHeaderSubtitle,
                        'absolute flex aspect-square w-[6%] min-w-[26px] max-w-[32px] -translate-x-1/2 -translate-y-1/2 transform cursor-pointer items-center justify-center rounded-full border font-semibold !normal-case leading-none tracking-tight text-japhub-text transition-all duration-200 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/40 focus:ring-offset-1',
                      )}
                      style={{
                        left: pos.left,
                        top: pos.top,
                        backgroundColor: isSelected ? '#fff' : 'rgba(255,255,255,0.92)',
                        borderColor: isSelected ? 'rgba(32,33,33,0.35)' : 'rgba(32,33,33,0.18)',
                        boxShadow: isSelected ? '0 1px 3px rgba(0,0,0,0.08)' : '0 1px 2px rgba(0,0,0,0.06)',
                      }}
                    >
                      {state.id}
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
