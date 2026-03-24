import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { User, LogOut, Menu, X, Clock, LayoutGrid, ChevronDown } from 'lucide-react'
import clsx from 'clsx'
import { DesignTokens, redirectTo } from '@japhub/shared'
import { User as UserType } from '../../types/auth'
import { useAuth } from '../../contexts/AuthContext'
import { icons } from '../../config/icons'

interface HeaderProps {
  user: UserType | null
  isAuthenticated: boolean
}

export const Header: React.FC<HeaderProps> = ({ user, isAuthenticated }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const { logout } = useAuth()

  const handleLogout = () => {
    setIsUserMenuOpen(false)
    logout()
  }

  const handleReturnToApps = () => {
    redirectTo.apps('submission')
  }

  return (
    <header className="bg-white border-b sticky top-0 z-50 shadow-[0_2px_8px_rgba(0,0,0,0.04)]" style={{ borderBottomColor: 'rgba(32, 33, 33, 0.2)' }}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between items-center h-16">

          {/* ── Logo + Apps ── */}
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-lg bg-japhub-gray-dark flex items-center justify-center flex-shrink-0 overflow-hidden">
                <img
                  src={icons.logoJapuraHorizontal}
                  alt="Japurá"
                  className="h-5 w-full max-w-[100px] object-contain object-center"
                />
              </div>
              <div className="flex min-w-0 flex-col leading-none">
                <span className={clsx('truncate', DesignTokens.typography.mainHeaderTitle, DesignTokens.japhub.text.primary)}>
                  JAPForm
                </span>
                <span
                  className={clsx(
                    DesignTokens.typography.mainHeaderSubtitle,
                    'mt-0.5 hidden text-japhub-gray-medium sm:block',
                  )}
                >
                  Formulários
                </span>
              </div>
            </Link>

            {/* Divisor vertical */}
            {isAuthenticated && (
              <span className="hidden md:block w-px h-5 bg-gray-200" />
            )}

            {isAuthenticated && (
              <button
                onClick={handleReturnToApps}
                className={clsx(
                  'hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-japhub-gray-light text-japhub-text font-medium transition-colors hover:bg-japhub-gray-medium hover:text-white',
                  DesignTokens.typography.body
                )}
                title="Voltar aos aplicativos"
              >
                <LayoutGrid className="w-4 h-4" />
                <span>Apps</span>
              </button>
            )}
          </div>

          {/* ── Desktop Navigation ── */}
          <nav className="hidden md:flex items-center gap-1">
            {isAuthenticated ? (
              <>
                <Link
                  to="/history"
                  className={clsx(
                    DesignTokens.typography.label,
                    'flex items-center gap-2 rounded-lg px-3 py-2 text-japhub-text transition-colors duration-150 hover:bg-japhub-gray-light',
                  )}
                >
                  <Clock className="w-4 h-4" />
                  <span>Histórico</span>
                </Link>

                {/* User dropdown */}
                <div className="relative ml-1">
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg hover:bg-japhub-gray-light transition-colors duration-150 group"
                  >
                    <div className="w-7 h-7 bg-japhub-gray-dark rounded-full flex items-center justify-center flex-shrink-0">
                      <User className="w-3.5 h-3.5 text-white" />
                    </div>
                    <span className={clsx('font-semibold text-japhub-text max-w-[120px] truncate', DesignTokens.typography.body)}>
                      {user?.name?.split(' ')[0]}
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 text-japhub-gray-medium transition-transform duration-150 ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isUserMenuOpen && (
                    <>
                      {/* Overlay para fechar */}
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setIsUserMenuOpen(false)}
                      />
                      {/* Dropdown */}
                      <div className="absolute right-0 mt-2 w-52 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden z-20 animate-fade-in">
                        {/* User info */}
                        <div className="px-4 py-3 border-b border-gray-100">
                          <p className={clsx('font-semibold text-japhub-text truncate', DesignTokens.typography.body)}>{user?.name}</p>
                          <p className={clsx('text-japhub-gray-medium truncate mt-0.5', DesignTokens.typography.bodySmall)}>{user?.email}</p>
                        </div>
                        <div className="p-1">
                          <button
                            onClick={handleLogout}
                            className={clsx(
                              'flex items-center gap-2.5 w-full px-3 py-2 font-medium text-japhub-gray-medium hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors duration-150',
                              DesignTokens.typography.body
                            )}
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Sair da conta</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() => redirectTo.login()}
                className={clsx('btn btn-primary px-5 py-2', DesignTokens.typography.body)}
              >
                Entrar
              </button>
            )}
          </nav>

          {/* ── Mobile Menu Button ── */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 text-japhub-text hover:bg-japhub-gray-light rounded-lg transition-colors duration-150 active:scale-95"
            aria-label="Menu"
          >
            {isMobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* ── Mobile Navigation ── */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-100 pb-4 animate-slide-up">
            {isAuthenticated ? (
              <>
                {/* User card */}
                <div className="flex items-center gap-3 py-4 border-b border-gray-100 mb-2">
                  <div className="w-10 h-10 bg-japhub-gray-dark rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="w-4.5 h-4.5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className={clsx('font-bold text-japhub-text truncate', DesignTokens.typography.body)}>{user?.name}</p>
                    <p className={clsx('text-japhub-gray-medium truncate', DesignTokens.typography.bodySmall)}>{user?.email}</p>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <button
                    onClick={() => { setIsMobileMenuOpen(false); handleReturnToApps() }}
                    className={clsx(
                      DesignTokens.typography.label,
                      'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-japhub-text transition-colors duration-150 hover:bg-japhub-gray-light',
                    )}
                  >
                    <LayoutGrid className="w-4 h-4 flex-shrink-0" />
                    <span>Todos os Apps</span>
                  </button>

                  <Link
                    to="/history"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={clsx(
                      'flex items-center gap-3 w-full px-3 py-2.5 font-medium text-japhub-text hover:bg-japhub-gray-light rounded-lg transition-colors duration-150',
                      DesignTokens.typography.body
                    )}
                  >
                    <Clock className="w-4 h-4 flex-shrink-0" />
                    <span>Histórico de Submissões</span>
                  </Link>

                  <button
                    onClick={() => { setIsMobileMenuOpen(false); handleLogout() }}
                    className={clsx(
                      'flex items-center gap-3 w-full px-3 py-2.5 font-medium text-japhub-gray-medium hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors duration-150',
                      DesignTokens.typography.body
                    )}
                  >
                    <LogOut className="w-4 h-4 flex-shrink-0" />
                    <span>Sair da conta</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => { setIsMobileMenuOpen(false); redirectTo.login() }}
                  className="btn btn-primary w-full justify-center py-2.5"
                >
                  Entrar
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
