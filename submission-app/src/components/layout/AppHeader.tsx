import React from 'react'
import { Menu } from 'lucide-react'
import toast from 'react-hot-toast'
import clsx from 'clsx'
import { DesignTokens, HubTopbar } from '@japhub/shared'
import { useAuth } from '../../contexts/AuthContext'
import { icons } from '../../config/icons'

export interface AppHeaderProps {
  title?: string
  subtitle?: string
  onMenuClick?: () => void
}

/** Header padrão design system: selo, título, lupa e perfil (menu mobile para sidebar). */
export const AppHeader: React.FC<AppHeaderProps> = ({ title, subtitle, onMenuClick }) => {
  const { user, logout } = useAuth()
  const firstName = user?.name?.split(' ')[0] || 'Usuário'
  const displayTitle = title ?? `Olá, ${firstName}`
  /** `subtitle === ''` omite a linha no HubTopbar; `undefined` usa padrão do módulo */
  const topbarSubtitle = subtitle === undefined ? 'Formulários' : subtitle

  const menuButton =
    onMenuClick != null ? (
      <button
        type="button"
        onClick={onMenuClick}
        className="p-2 -ml-2 rounded-xl text-japhub-gray-medium hover:text-japhub-text hover:bg-white/60 lg:hidden transition-colors"
        aria-label="Abrir menu"
      >
        <Menu className="h-5 w-5" strokeWidth={2} />
      </button>
    ) : null

  return (
    <div
      className={clsx(
        'z-30 flex w-full min-w-0 flex-shrink-0 items-start border-b bg-japhub-gray-light shadow-[0_2px_12px_rgba(0,0,0,0.08)]',
        DesignTokens.japhub.bg.light,
        DesignTokens.animation.transition,
      )}
      style={{
        height: 'var(--hub-topbar-strip-height, 96px)',
        paddingTop: '1.75rem',
        borderBottomColor: 'rgba(32, 33, 33, 0.07)',
      }}
    >
      <div className="mx-auto flex w-full max-w-[1440px] items-center gap-2 px-6 lg:px-8 xl:px-10">
        {menuButton}
        <div className="min-w-0 flex-1">
          <HubTopbar
            sealImageSrc={icons.circuloJapurabilidade}
            title={displayTitle}
            subtitle={topbarSubtitle}
            user={user ? { id: user.id, name: user.name, email: user.email, picture: user.picture } : null}
            onLogout={() => {
              toast.success('Sessão encerrada')
              logout()
            }}
          />
        </div>
      </div>
    </div>
  )
}
