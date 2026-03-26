import React from 'react'
import { icons } from '../../config/icons'

export interface DashboardPageHeaderProps {
  title: string
  description: string
  action?: React.ReactNode
  children?: React.ReactNode
}

/** Header padronizado para telas secundárias: Círculo da Japurabilidade + nome da tela + descrição. Cores: título cinza escuro, subtítulo cinza claro. */
export const DashboardPageHeader: React.FC<DashboardPageHeaderProps> = ({
  title,
  description,
  action,
  children,
}) => (
  <div className="mb-6">
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6 mb-6">
      <div className="flex items-center gap-4 min-w-0">
        <img
          src={icons.circuloJapurabilidade}
          alt=""
          className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 object-contain"
          aria-hidden
        />
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-2xl font-bold tracking-tight text-japhub-black">
            {title}
          </h1>
          <p className="text-base text-japhub-gray-medium mt-0.5">
            {description}
          </p>
        </div>
      </div>
      {action && (
        <div className="flex items-center flex-shrink-0">
          {action}
        </div>
      )}
    </div>
    {children && <div className="mt-6">{children}</div>}
  </div>
)
