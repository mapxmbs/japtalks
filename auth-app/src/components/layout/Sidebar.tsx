import React, { useState } from 'react'
import {
  Menu,
  LogOut,
  MessageSquare,
  Info,
  Headphones,
} from 'lucide-react'
import { icons } from '../../config/icons'

interface UserInfo {
  id?: string
  name?: string
  email?: string
  avatar?: string
  avatarUrl?: string
}

interface SidebarProps {
  user: UserInfo | null
  onLogout: () => void
  onPerfil?: () => void
  onFeedback?: () => void
  onSobre?: () => void
  onSuporte?: () => void
}

export const Sidebar: React.FC<SidebarProps> = ({
  user,
  onLogout,
  onPerfil,
  onFeedback,
  onSobre,
  onSuporte,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const avatarUrl = user?.avatar ?? user?.avatarUrl
  const initial = user?.name?.charAt(0)?.toUpperCase() ?? '?'

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour >= 5 && hour < 12) return 'Bom dia'
    if (hour >= 12 && hour < 18) return 'Boa tarde'
    return 'Boa noite'
  }

  const greetingLabel = `${getGreeting()},`
  const greetingName = user?.name?.split(' ')[0] || 'Usuário'

  return (
    <>
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-3 rounded-xl bg-[#ffffff] border border-gray-200 shadow-card hover:bg-japhub-gray-light transition-colors"
          aria-label="Abrir menu"
        >
          <Menu className="w-5 h-5 text-japhub-gray-dark" />
        </button>
      </div>

      <aside
        className={`
          fixed inset-y-0 left-0 z-40 flex flex-col h-screen w-72
          transform transition-transform duration-200 ease-out
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:relative lg:z-10 lg:h-full
        `}
      >
        <div className="relative flex flex-col h-full min-h-0 flex-shrink-0 bg-japhub-sidebar" style={{ overflow: 'visible' }}>
          {/* Textura Japurabilidade no fundo cinza da sidebar — alinhada para não cortar o círculo na borda direita (w-72 = 288px; tile 420px) */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `url(${icons.circuloJapurabilidade})`,
              backgroundRepeat: 'repeat',
              backgroundSize: '420px',
              backgroundPosition: '-132px 0',
              opacity: 0.14,
            }}
          />
          <div className="relative z-10 flex flex-col h-full min-h-0">
          {/* Saudação no topo (como antes) */}
          <div className="flex-shrink-0 p-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 overflow-hidden p-1.5">
                <img
                  src={icons.logoJaphub}
                  alt=""
                  className="w-full h-full object-contain object-center"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-white">
                  <span>{greetingLabel}</span>{' '}
                  <span className="text-white/90">{greetingName}</span>
                </h1>
              </div>
            </div>
          </div>

          {/* Área do meio vazia (só preenche espaço); lista fica toda na parte inferior */}
          <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3 px-2" aria-hidden />

          {/* Rodapé: administrador (primeiro), Feedback, Sobre, Suporte, Sair (último) */}
          <div className="flex-shrink-0 py-3 px-2 space-y-0.5">
            {/* Perfil do usuário — clicável para abrir modal */}
            {user && (
              <button
                type="button"
                onClick={() => { onPerfil?.(); setIsMobileMenuOpen(false) }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-white/90 hover:bg-white/10 hover:text-white transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-white text-sm font-semibold">{initial}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{user.name ?? 'Usuário'}</p>
                  <p className="text-[11px] text-white/50 truncate">{user.email ?? ''}</p>
                </div>
              </button>
            )}
            <button
              type="button"
              onClick={() => { onFeedback?.(); setIsMobileMenuOpen(false) }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white transition-colors"
            >
              <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
                <MessageSquare className="w-5 h-5" strokeWidth={2} />
              </div>
              <span className="truncate">Feedback</span>
            </button>
            <button
              type="button"
              onClick={() => { onSobre?.(); setIsMobileMenuOpen(false) }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white transition-colors"
            >
              <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
                <Info className="w-5 h-5" strokeWidth={2} />
              </div>
              <span className="truncate">Sobre</span>
            </button>
            <button
              type="button"
              onClick={() => { onSuporte?.(); setIsMobileMenuOpen(false) }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white transition-colors"
            >
              <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
                <Headphones className="w-5 h-5" strokeWidth={2} />
              </div>
              <span className="truncate">Suporte</span>
            </button>
            <button
              type="button"
              onClick={() => { onLogout(); setIsMobileMenuOpen(false) }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white transition-colors"
            >
              <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
                <LogOut className="w-5 h-5" strokeWidth={2} />
              </div>
              <span className="truncate">Sair</span>
            </button>
          </div>
          </div>
        </div>
      </aside>

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-japhub-sidebar/60 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  )
}
