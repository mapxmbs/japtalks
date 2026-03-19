import React, { useState } from 'react'
import { Menu, Circle } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { icons } from '../../config/icons'

/** Header padrão (como Sistema Admin): logo Japurabilidade + título + subtítulo. */
export interface AppHeaderProps {
  /** Título principal (se omitido, usa "Olá, {nome}") */
  title?: string
  /** Subtítulo abaixo do título (ex.: "Formulários disponíveis") */
  subtitle?: string
  /** Callback para botão de menu no mobile */
  onMenuClick?: () => void
}

export const AppHeader: React.FC<AppHeaderProps> = ({ title, subtitle = 'Formulários', onMenuClick }) => {
  const { user } = useAuth()
  const [headerIconError, setHeaderIconError] = useState(false)
  const firstName = user?.name?.split(' ')[0] || 'Usuário'
  const displayTitle = title ?? `Olá, ${firstName}`

  return (
    <header
      className="flex-shrink-0 flex items-center bg-japhub-gray-light border-b w-full px-4 sm:px-6 lg:px-8 xl:px-10 shadow-[0_2px_8px_rgba(0,0,0,0.04)]"
      style={{ height: 'var(--header-height, 120px)', borderBottomColor: 'rgba(32, 33, 33, 0.2)' }}
    >
      <div className="flex flex-wrap items-center gap-3 sm:gap-5">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onMenuClick}
            className="p-2 -ml-2 rounded-xl text-japhub-gray-medium hover:text-japhub-text hover:bg-white/60 lg:hidden transition-colors"
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5" strokeWidth={2} />
          </button>
          {headerIconError ? (
            <div
              className="w-10 h-10 sm:w-16 sm:h-16 lg:w-20 lg:h-20 flex-shrink-0 rounded-full bg-japhub-gray-dark/10 flex items-center justify-center"
              aria-hidden
            >
              <Circle className="w-6 h-6 sm:w-8 sm:h-8 text-japhub-text/50" strokeWidth={2} />
            </div>
          ) : (
            <img
              src={icons.circuloJapurabilidade}
              alt=""
              className="w-10 h-10 sm:w-16 sm:h-16 lg:w-20 lg:h-20 flex-shrink-0 object-contain"
              aria-hidden
              onError={() => setHeaderIconError(true)}
            />
          )}
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-japhub-text">
              {displayTitle}
            </h1>
            <p className="text-sm sm:text-base text-japhub-gray-medium mt-0.5">{subtitle}</p>
          </div>
        </div>
      </div>
    </header>
  )
}
