import { memo } from 'react'
import toast from 'react-hot-toast'
import { HubTopbar } from '@japhub/shared'
import { icons } from '../../config/icons'
import { useAuth } from '../../contexts/AuthContext'

export interface TopbarProps {
  title: string
  subtitle?: string
  /** Se omitido, usa o utilizador do AuthContext. */
  user?: { id: string; name?: string; email?: string; picture?: string } | null
}

/** Header padrão design system: selo, título, lupa e perfil (sem botões extras). */
export const Topbar = memo<TopbarProps>(({ title, subtitle, user: userProp }) => {
  const { user: authUser, logout } = useAuth()
  const user = userProp ?? authUser

  return (
    <HubTopbar
      sealImageSrc={icons.circuloJapurabilidade}
      title={title}
      subtitle={subtitle}
      user={user}
      onLogout={() => {
        toast.success('Sessão encerrada')
        logout()
      }}
    />
  )
})

Topbar.displayName = 'Topbar'
