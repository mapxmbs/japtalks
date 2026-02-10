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

  useEffect(() => {
    if (isMobileOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setIsMobileOpen(false);
      };
      document.addEventListener('keydown', handleEscape);
      return () => {
        document.body.style.overflow = originalOverflow;
        document.removeEventListener('keydown', handleEscape);
      };
    }
  }, [isMobileOpen]);

  useEffect(() => {
    if (isMobileOpen && window.innerWidth < 1024) setIsMobileOpen(false);
  }, [location.pathname, isMobileOpen]);

  const handleCloseSidebar = useCallback(() => {
    if (window.innerWidth < 1024) setIsMobileOpen(false);
  }, []);

  return (
    <>
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2.5 rounded-lg bg-white border border-neutral-200 shadow-md hover:shadow-lg"
        aria-label={isMobileOpen ? 'Fechar menu' : 'Abrir menu'}
        aria-expanded={isMobileOpen}
      >
        {isMobileOpen ? <X className="h-5 w-5 text-japhub-black" /> : <Menu className="h-5 w-5 text-japhub-black" />}
      </button>
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}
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
          currentModule={sidebarData.currentModule}
          filteredModules={sidebarData.filteredModules}
          filteredRoutes={sidebarData.filteredRoutes}
          getFirstAvailableRoute={sidebarData.getFirstAvailableRoute}
          getModuleRoutes={sidebarData.getModuleRoutes}
          onNavigate={handleCloseSidebar}
        />
      </aside>
    </>
  );
};
