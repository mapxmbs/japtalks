import React, { useState } from 'react';

import { HubArosFooter } from '@japhub/shared';

import { Sidebar } from './Sidebar';

import { AppHeader } from './AppHeader';

import { icons } from '../../config/icons';

export interface AppLayoutProps {
  children: React.ReactNode;
  headerTitle?: string;
  headerSubtitle?: string;
  /** Fundo do miolo rolável: branco (telas tipo dashboard) ou cinza padrão JAPHub */
  contentBackground?: 'gray' | 'white';
}

/**
 * Layout padrão JAPHub: sidebar + topbar fixos; só o miolo rola; rodapé Aros sempre visível (igual JAPFinance).
 */
export const AppLayout: React.FC<AppLayoutProps> = ({
  children,
  headerTitle,
  headerSubtitle,
  contentBackground = 'gray',
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div
      className="flex h-screen min-h-screen overflow-hidden bg-japhub-gray-light"
      style={{
        ['--header-height' as string]: '160px',
        ['--hub-topbar-strip-height' as string]: '96px',
        ['--sidebar-brand-height' as string]: '160px',
      }}
    >
      <Sidebar isOpen={sidebarOpen} onToggle={setSidebarOpen} />

      <div className="relative z-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <AppHeader
          title={headerTitle}
          subtitle={headerSubtitle}
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
        />
        <main
          className={
            contentBackground === 'white'
              ? 'main-scroll-clean min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-white'
              : 'main-scroll-clean min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-japhub-gray-light'
          }
          data-main-content
        >
          <div className="main-container mx-auto flex min-h-full w-full max-w-6xl min-w-0 flex-col px-6 pb-6 pt-3 lg:px-8 lg:pb-8 lg:pt-4 xl:px-10">
            {children}
          </div>
        </main>

        <HubArosFooter maskImageSrc={icons.arosPlus1975} />
      </div>
    </div>
  );
};
