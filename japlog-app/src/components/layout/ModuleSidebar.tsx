import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import clsx from 'clsx';
import { useModuleSidebar } from '../../hooks/useModuleSidebar';
import { ModuleSidebarContent } from './ModuleSidebarContent';
import { icons } from '../../config/icons';

const SIDEBAR_COLLAPSED_KEY = 'japhub-japlog-sidebar-collapsed';

interface ModuleSidebarProps {
  user: { id: string; name?: string; email?: string; picture?: string } | null;
}

export const ModuleSidebar = ({ user }: ModuleSidebarProps) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const sidebarData = useModuleSidebar({ userId: user?.id, userRole: (user as any)?.role });
  const location = useLocation();

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
    } catch {}
  }, [collapsed]);

  useEffect(() => {
    document.documentElement.style.setProperty('--sidebar-width', collapsed ? '4.5rem' : '18rem');
    return () => {
      document.documentElement.style.removeProperty('--sidebar-width');
    };
  }, [collapsed]);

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

  const toggleCollapsed = () => setCollapsed((c) => !c);

  return (
    <>
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="p-3 rounded-xl bg-[#ffffff] border border-gray-200 shadow-card hover:bg-japhub-gray-light transition-colors"
          aria-label={isMobileOpen ? 'Fechar menu' : 'Abrir menu'}
        >
          <Menu className="w-5 h-5 text-japhub-text" />
        </button>
      </div>

      <aside
        className={clsx(
          'fixed top-0 left-0 bottom-0 z-40 flex flex-col overflow-visible transform transition-[transform,width] duration-200 ease-out h-screen',
          'lg:relative lg:z-10 lg:h-full',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          collapsed ? 'lg:w-[4.5rem]' : 'lg:w-72',
          'w-full max-w-[18rem]'
        )}
        aria-label="Navegação principal"
      >
        <div
          className="relative flex flex-col h-full min-h-0 w-full flex-shrink-0 bg-japhub-sidebar shadow-xl"
          style={{
            borderRight: '1px solid rgba(255,255,255,0.12)',
            backgroundColor: '#202121',
            overflow: 'visible',
          }}
        >
          {/* Textura de fundo — padrão JAPHub */}
          <div
            className="absolute inset-0 pointer-events-none z-0"
            aria-hidden
            style={{
              backgroundImage: `url(${icons.circuloJapurabilidade})`,
              backgroundRepeat: 'repeat',
              backgroundSize: '420px',
              opacity: 0.16,
            }}
          />
          <div className="relative z-10 flex flex-col h-full min-h-0">
            <ModuleSidebarContent
              activeModule={sidebarData.activeModule}
              currentModule={sidebarData.currentModule}
              filteredModules={sidebarData.filteredModules}
              filteredRoutes={sidebarData.filteredRoutes}
              getFirstAvailableRoute={sidebarData.getFirstAvailableRoute}
              getModuleRoutes={sidebarData.getModuleRoutes}
              onNavigate={handleCloseSidebar}
              isCollapsed={collapsed}
              onToggleCollapse={toggleCollapsed}
              isLoading={sidebarData.isLoading}
            />
          </div>
        </div>
      </aside>

      {isMobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
};
