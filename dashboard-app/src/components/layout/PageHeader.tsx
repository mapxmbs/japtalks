import React from 'react'
import { icons } from '../../config/icons'

export type PageHeaderVariant = 'welcome' | 'screen'

export interface PageHeaderProps {
  variant: PageHeaderVariant
  /** Para variant="welcome": nome exibido após "Olá, " (ex: Administrador). Se user for passado, usa user.name. */
  userName?: string
  /** Para variant="screen": título da tela (ex: "Gerenciar Formulários"). */
  title?: string
  /** Subtítulo: welcome = "Centro de controle de formulários", screen = descrição da tela. */
  description: string
  /** Conteúdo opcional à direita (ex: botões, stats). */
  action?: React.ReactNode
}

/**
 * Header padronizado de todas as telas: Círculo da Japurabilidade + título + subtítulo.
 * Cores: título = cinza escuro (preto), subtítulo = cinza claro (design system).
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
  variant,
  userName,
  title,
  description,
  action,
}) => {
  const displayTitle =
    variant === 'welcome'
      ? `Olá, ${userName ?? 'Administrador'}`
      : (title ?? '')

  return (
    <header className="flex flex-wrap items-start justify-between gap-6 mb-6">
      <div className="flex items-center gap-4 min-w-0">
        <img
          src={icons.circuloJapurabilidade}
          alt=""
          className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 object-contain"
          aria-hidden
        />
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-japhub-black">
            {displayTitle}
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
    </header>
  )
}
