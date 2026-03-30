import { type ReactNode } from 'react';
import { MobileNavProvider } from '@/context/MobileNavContext';
import { Sidebar } from './Sidebar';

interface AppShellProps {
  children: ReactNode;
  user: { id: string; name?: string; email?: string; picture?: string } | null;
  unreadNotificationsCount?: number;
}

const HEADER_HEIGHT = '160px';
/** Altura da faixa do topbar (HubMainHeaderShell) — o triângulo da sidebar alinha ao centro disto, não ao bloco da marca (160px). */
const TOPBAR_STRIP_HEIGHT = '96px';

export function AppShell({ children, user, unreadNotificationsCount, ...rest }: AppShellProps) {
  return (
    <MobileNavProvider>
      <div
        className="flex h-screen min-h-0 w-full overflow-hidden"
        style={{
          ['--header-height' as string]: HEADER_HEIGHT,
          ['--hub-topbar-strip-height' as string]: TOPBAR_STRIP_HEIGHT,
        }}
        {...rest}
      >
        <Sidebar unreadNotificationsCount={unreadNotificationsCount} />
        <div className="relative z-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-japhub-gray-light">
          {children}
        </div>
      </div>
    </MobileNavProvider>
  );
}
