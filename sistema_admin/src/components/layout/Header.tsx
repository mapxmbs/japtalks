import React, { useState } from 'react';
import { Menu, Bell, Search, User, Moon, Sun, Monitor, Settings, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

interface HeaderProps {
  onMenuClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleThemeChange = () => {
    const themes = ['light', 'dark', 'system'] as const;
    const currentIndex = themes.indexOf(theme);
    const nextIndex = (currentIndex + 1) % themes.length;
    setTheme(themes[nextIndex]);
  };

  const getThemeIcon = () => {
    if (theme === 'system') return Monitor;
    return resolvedTheme === 'dark' ? Sun : Moon;
  };

  const ThemeIcon = getThemeIcon();

  return (
    <header className="bg-white border-b border-gray-200 px-1.5rem py-1rem page-header center-vertical">
      <div className="flex-layout items-center justify-between w-full">
        {/* Left side - Logo e Menu */}
        <div className="flex-layout items-center spacing-md">
          <button
            onClick={onMenuClick}
            className="p-0.5rem rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 lg:hidden transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
          
          {/* Logo JAPHub */}
          <div className="flex-layout items-center spacing-sm">
            <div className="h-8 w-8 bg-black rounded-lg center-content">
              <span className="text-white font-bold text-sm">J</span>
            </div>
            <h1 className="text-xl font-bold text-black hidden sm:block">JAPHub</h1>
          </div>
          
          {/* Breadcrumb/Navegação */}
          <div className="hidden lg:block ml-2rem">
            <nav className="flex-layout items-center spacing-sm text-sm">
              <span className="text-gray-500">Dashboard</span>
              <span className="text-gray-300">/</span>
              <span className="text-black font-medium">Início</span>
            </nav>
          </div>
        </div>

        {/* Right side - Ações e Perfil */}
        <div className="flex-layout items-center spacing-sm">
          {/* Busca Global */}
          <div className="hidden md:block">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-0.75rem center-vertical pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Buscar..."
                className="block w-15rem pl-2.5rem pr-0.75rem py-0.5rem border border-gray-200 rounded-lg leading-5 bg-gray-50 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-black focus:border-transparent sm:text-sm transition-all"
              />
            </div>
          </div>

          {/* Theme toggle */}
          <button
            onClick={handleThemeChange}
            className="p-0.5rem rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            title={`Tema atual: ${theme === 'system' ? 'Sistema' : theme === 'dark' ? 'Escuro' : 'Claro'}`}
          >
            <ThemeIcon className="h-5 w-5" />
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-0.5rem rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 relative transition-colors"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-0.25rem right-0.25rem h-0.5rem w-0.5rem bg-red-500 rounded-full"></span>
            </button>
            
            {showNotifications && (
              <div className="absolute right-0 mt-0.5rem w-20rem bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                <div className="p-1rem border-b border-gray-200">
                  <h3 className="text-sm font-medium text-gray-900">Notificações</h3>
                </div>
                <div className="p-1rem">
                  <p className="text-sm text-gray-500">Nenhuma notificação nova</p>
                </div>
              </div>
            )}
          </div>

          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex-layout items-center spacing-sm p-0.5rem rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <div className="h-2rem w-2rem bg-black rounded-full center-content">
                <span className="text-sm font-medium text-white">
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="hidden lg:block text-left flex-layout flex-col spacing-xs">
                <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
              </div>
            </button>
            
            {showUserMenu && (
              <div className="absolute right-0 mt-0.5rem w-12rem bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                <div className="py-0.25rem">
                  <button
                    className="flex-layout items-center px-1rem py-0.5rem text-sm text-gray-700 hover:bg-gray-100 w-full text-left spacing-sm transition-colors"
                  >
                    <User className="h-4 w-4" />
                    Meu Perfil
                  </button>
                  <button
                    className="flex-layout items-center px-1rem py-0.5rem text-sm text-gray-700 hover:bg-gray-100 w-full text-left spacing-sm transition-colors"
                  >
                    <Settings className="h-4 w-4" />
                    Configurações
                  </button>
                  <hr className="my-0.25rem" />
                  <button
                    onClick={logout}
                    className="flex-layout items-center px-1rem py-0.5rem text-sm text-red-600 hover:bg-red-50 w-full text-left spacing-sm transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Sair
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
