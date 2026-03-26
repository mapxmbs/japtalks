import React from 'react'
import { Topbar } from './Topbar'

export type PageHeaderVariant = 'welcome' | 'screen'

export interface PageHeaderProps {
  variant: PageHeaderVariant
  userName?: string
  title?: string
  description: string
}

/**
 * Título da página só no topbar padrão (JapStation): selo, título, subtítulo, busca e perfil.
 * Ações (Voltar, Criar, etc.) ficam no corpo da página, não aqui.
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
  variant,
  userName,
  title,
  description,
}) => {
  const displayTitle =
    variant === 'welcome' ? `Olá, ${userName ?? 'Administrador'}` : (title ?? '')

  return <Topbar title={displayTitle} subtitle={description} />
}
