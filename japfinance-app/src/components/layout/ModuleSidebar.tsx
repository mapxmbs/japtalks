import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import clsx from 'clsx';
import { useModuleSidebar } from '../../hooks/useModuleSidebar';
import { ModuleSidebarContent } from './ModuleSidebarContent';

export const ModuleSidebar = () => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const sidebarData = useModuleSidebar();
  const location = useLocation();

  // Prevenir scroll do body quando sidebar mobile está aberta
  // E fechar sidebar com tecla ESC
  useEffect(() => {
    if (isMobileOpen) {
      // Prevenir scroll do body
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      // Fechar com ESC
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setIsMobileOpen(false);
        }
      };

      document.addEventListener('keydown', handleEscape);

      return () => {
        document.body.style.overflow = originalOverflow;
        document.removeEventListener('keydown', handleEscape);
      };
    }
  }, [isMobileOpen]);

  // Fechar sidebar mobile automaticamente quando a rota mudar
  useEffect(() => {
    if (isMobileOpen && window.innerWidth < 1024) {
      setIsMobileOpen(false);
    }
  }, [location.pathname, isMobileOpen]);

  const handleCloseSidebar = useCallback(() => {
    // Só fechar se estiver em mobile (lg breakpoint = 1024px)
    if (window.innerWidth < 1024) {
      setIsMobileOpen(false);
    }
  }, []);

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2.5 rounded-lg bg-white border border-neutral-200 shadow-md hover:shadow-lg hover:bg-japhub-gray-light transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2 active:scale-95"
        aria-label={isMobileOpen ? "Fechar menu" : "Abrir menu"}
        aria-expanded={isMobileOpen}
      >
        {isMobileOpen ? (
          <X className="h-5 w-5 text-japhub-black" aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5 text-japhub-black" aria-hidden="true" />
        )}
      </button>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40 animate-fade-in"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={clsx(
          'w-64 sm:w-72 lg:w-80 shrink-0 border-r border-neutral-200 bg-gradient-to-b from-white via-white to-japhub-gray-light/40',
          'fixed lg:static inset-y-0 left-0 z-40',
          'transform transition-transform duration-300 ease-in-out',
          'shadow-lg lg:shadow-none',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
        aria-label="Navegação principal"
      >
        <ModuleSidebarContent
          activeModule={sidebarData.activeModule}
          currentModule={sidebarData.currentModule as any}
          filteredModules={sidebarData.filteredModules}
          filteredRoutes={sidebarData.filteredRoutes}
          getFirstAvailableRoute={sidebarData.getFirstAvailableRoute}
          getModuleRoutes={sidebarData.getModuleRoutes}
          jappay={sidebarData.jappay}
          japfinance={sidebarData.japfinance}
          isLoading={sidebarData.isLoading}
          onNavigate={handleCloseSidebar}
        />
      </aside>
    </>
  );
};

