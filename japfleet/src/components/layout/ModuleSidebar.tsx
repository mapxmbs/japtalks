import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import clsx from 'clsx';
import { useModuleSidebar } from '../../hooks/useModuleSidebar';
import { ModuleSidebarContent } from './ModuleSidebarContent';

interface ModuleSidebarProps {
  user: { id: string; name?: string; email?: string; picture?: string } | null;
}

export const ModuleSidebar = ({ user }: ModuleSidebarProps) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem('japfleet_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const sidebarData = useModuleSidebar({ userId: user?.id, userRole: (user as any)?.role });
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
    if (window.innerWidth < 1280) setIsMobileOpen(false);
  }, [location.pathname]);

  const handleCloseSidebar = useCallback(() => {
    if (window.innerWidth < 1280) setIsMobileOpen(false);
  }, []);

  const handleToggleCollapse = useCallback(() => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem('japfleet_sidebar_collapsed', String(next)); } catch {}
      return next;
    });
  }, []);

  const mobileMenuLayer =
    typeof document !== 'undefined' && document.body
      ? createPortal(
          <>
            <button
              type="button"
              onClick={() => setIsMobileOpen(!isMobileOpen)}
              className="xl:hidden fixed z-[100] min-h-[44px] min-w-[44px] p-2.5 rounded-lg bg-white border border-neutral-200 shadow-lg hover:shadow-xl active:scale-95 transition-transform touch-manipulation cursor-pointer"
              style={{
                top: 'max(1rem, env(safe-area-inset-top, 1rem))',
                right: 'max(1rem, env(safe-area-inset-right, 1rem))',
              }}
              aria-label={isMobileOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={isMobileOpen}
            >
              {isMobileOpen ? <X className="h-5 w-5 text-japhub-black" /> : <Menu className="h-5 w-5 text-japhub-black" />}
            </button>
            {isMobileOpen && (
              <div
                className="xl:hidden fixed inset-0 bg-black/50 z-[90]"
                onClick={() => setIsMobileOpen(false)}
                aria-hidden="true"
              />
            )}
            {isMobileOpen && (
              <aside
                className={clsx(
                  'xl:hidden fixed inset-y-0 left-0 z-[95] w-64 sm:w-72 max-w-[85vw]',
                  'bg-japhub-gray-dark border-r border-white/10 shadow-xl',
                  'transform transition-transform duration-300 ease-in-out translate-x-0',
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
                  isCollapsed={false}
                  onToggleCollapse={handleToggleCollapse}
                  user={user}
                />
              </aside>
            )}
          </>,
          document.body,
        )
      : null;

  return (
    <>
      {mobileMenuLayer}
      {/* Desktop: sidebar sempre visível no layout */}
      <aside
        className={clsx(
          'relative z-20 shrink-0 border-r border-white/10 bg-japhub-gray-dark hidden xl:block',
          'inset-y-0 left-0',
          'transition-[width] duration-300 ease-in-out',
          'shadow-none',
          'w-64 sm:w-72',
          isCollapsed ? 'xl:w-14' : 'xl:w-56',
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
          isCollapsed={isCollapsed}
          onToggleCollapse={handleToggleCollapse}
          user={user}
        />
      </aside>
    </>
  );
};
