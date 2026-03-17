import { type ReactNode } from 'react';
import { Sidebar } from './Sidebar';

interface AppShellProps {
  children: ReactNode;
  user: { id: string; name?: string; email?: string; picture?: string } | null;
  unreadNotificationsCount?: number;
}

const HEADER_HEIGHT = '128px';

export function AppShell({ children, user, unreadNotificationsCount, ...rest }: AppShellProps) {
  return (
    <div
      className="flex h-screen min-h-0 w-full overflow-hidden"
      style={{ ['--header-height' as string]: HEADER_HEIGHT }}
      {...rest}
    >
      <Sidebar user={user} unreadNotificationsCount={unreadNotificationsCount} />
      <div className="flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden bg-japhub-gray-light">
        {children}
      </div>
    </div>
  );
}
