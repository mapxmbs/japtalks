import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { User, LogOut, Menu, X, Clock, LayoutGrid } from 'lucide-react'
import { User as UserType } from '../../types/auth'
import { AnimatedWrapper } from '../ui/AnimatedWrapper'
import { useAuth } from '../../contexts/AuthContext'
import { redirectTo } from '@japhub/shared'

interface HeaderProps {
  user: UserType | null
  isAuthenticated: boolean
}

export const Header: React.FC<HeaderProps> = ({ user, isAuthenticated }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { logout } = useAuth()

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen)
  }

  const handleLogout = () => {
    logout()
  }

  const handleReturnToApps = () => {
    // Passar informação de qual app está saindo
    redirectTo.apps('submission')
  }

  return (
    <header className="bg-white/95 backdrop-blur-md shadow-sm border-b border-neutral-200/80 sticky top-0 z-50 transition-all duration-300">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center gap-4">
            <AnimatedWrapper type="slideLeft" delay={100}>
              <Link to="/" className="flex items-center space-x-2 sm:space-x-3 group">
                <img 
                  src="/logo-japura.png" 
                  alt="Japurá Pneus" 
                  className="h-8 sm:h-10 w-auto object-contain transition-all duration-200 group-hover:scale-105"
                />
                <div className="flex flex-col">
                  <span className="text-lg sm:text-xl font-bold text-neutral-900 transition-all duration-200 group-hover:text-primary-600 leading-none">
                    JAPForm
                  </span>
                  <span className="text-xs text-neutral-500 hidden sm:block">Formulários Inteligentes</span>
                </div>
              </Link>
            </AnimatedWrapper>

            {/* Botão Retornar aos Apps - Desktop */}
            {isAuthenticated && (
              <button
                onClick={handleReturnToApps}
                className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-200 hover:shadow-sm"
                style={{ 
                  backgroundColor: '#F0EFEE',
                  color: '#3E3F40'
                }}
                title="Voltar aos aplicativos"
              >
                <LayoutGrid className="w-4 h-4" />
                <span className="text-sm font-medium">Apps</span>
              </button>
            )}
          </div>

          {/* Desktop Navigation */}
          <AnimatedWrapper type="slideRight" delay={200}>
            <nav className="hidden md:flex items-center space-x-4">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/history"
                    className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-neutral-700 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all duration-200 group"
                  >
                    <Clock className="w-4 h-4 transition-transform duration-200 group-hover:rotate-12" />
                    <span>Histórico</span>
                  </Link>
                  <div className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-neutral-700 bg-neutral-100 rounded-lg">
                    <div className="w-8 h-8 bg-gradient-primary rounded-full flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-semibold text-neutral-900">{user?.name}</span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-neutral-700 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-all duration-200 group"
                  >
                    <LogOut className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                    <span>Sair</span>
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  className="btn btn-primary hover:scale-105 active:scale-95 transition-transform duration-200"
                >
                  Entrar
                </Link>
              )}
            </nav>
          </AnimatedWrapper>

          {/* Mobile Menu Button */}
          <button
            onClick={toggleMobileMenu}
            className="md:hidden p-2 text-neutral-600 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all duration-200 active:scale-95"
            aria-label="Toggle mobile menu"
          >
            {isMobileMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>

        {/* Mobile Navigation Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-neutral-200 bg-white/95 backdrop-blur-md">
            <div className="px-4 py-4 space-y-3">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-primary-50 to-accent-50 rounded-xl border border-primary-100">
                    <div className="w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center shadow-md">
                      <User className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-neutral-900 truncate">{user?.name}</p>
                      <p className="text-sm text-neutral-600 truncate">{user?.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false)
                      handleReturnToApps()
                    }}
                    className="flex items-center gap-3 w-full p-3 text-neutral-700 font-medium rounded-lg transition-all duration-200 active:scale-98"
                    style={{ 
                      backgroundColor: '#F0EFEE',
                      color: '#3E3F40'
                    }}
                  >
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#E5E7EB' }}>
                      <LayoutGrid className="w-5 h-5" style={{ color: '#3E3F40' }} />
                    </div>
                    <span>Todos os Apps</span>
                  </button>
                  <Link
                    to="/history"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-3 w-full p-3 text-neutral-700 font-medium hover:bg-primary-50 hover:text-primary-600 rounded-lg transition-all duration-200 active:scale-98"
                  >
                    <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                      <Clock className="w-5 h-5 text-primary-600" />
                    </div>
                    <span>Histórico de Submissões</span>
                  </Link>
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false)
                      handleLogout()
                    }}
                    className="flex items-center gap-3 w-full p-3 text-neutral-700 font-medium hover:bg-danger-50 hover:text-danger-600 rounded-lg transition-all duration-200 active:scale-98"
                  >
                    <div className="w-10 h-10 bg-danger-100 rounded-lg flex items-center justify-center">
                      <LogOut className="w-5 h-5 text-danger-600" />
                    </div>
                    <span>Sair</span>
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="btn btn-gradient w-full justify-center text-base py-3"
                >
                  Entrar
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
