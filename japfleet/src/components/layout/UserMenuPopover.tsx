import React, { useRef, useEffect, useLayoutEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import clsx from 'clsx';
import { LogOut, Bell } from 'lucide-react';
import { DesignTokens } from '@japhub/shared';
import type { Notification } from '../../types/vehicle';

const TYPE_DOT: Record<string, string> = {
  info: 'bg-blue-500',
  success: 'bg-green-500',
  warning: 'bg-amber-500',
  error: 'bg-red-500',
  action: 'bg-purple-500',
};

const getInitials = (name?: string) => {
  if (!name) return 'JL';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

const POPOVER_WIDTH = 320;

export type UserMenuPopoverVariant = 'full' | 'notifications-only';

interface UserMenuPopoverProps {
  anchorRef: React.RefObject<HTMLElement>;
  user: { id: string; name?: string; email?: string; picture?: string } | null;
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClose: () => void;
  onLogout: () => void;
  onNavigate?: (path: string) => void;
  /** Só notificações (perfil e sair ficam no HubTopbar). */
  variant?: UserMenuPopoverVariant;
}

export const UserMenuPopover: React.FC<UserMenuPopoverProps> = ({
  anchorRef,
  user,
  notifications,
  unreadCount,
  loading,
  onMarkRead,
  onMarkAllRead,
  onClose,
  onLogout,
  onNavigate,
  variant = 'full',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ bottom: number; left: number }>({ bottom: 0, left: 0 });
  const notificationsOnly = variant === 'notifications-only';

  useLayoutEffect(() => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const bottom = window.innerHeight - rect.top + 8;
    let left = rect.left;
    const minLeft = 8;
    const maxLeft = window.innerWidth - POPOVER_WIDTH - 8;
    left = Math.max(minLeft, Math.min(left, maxLeft));
    setPosition({ bottom, left });
  }, [anchorRef]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (ref.current && !ref.current.contains(target) && anchorRef.current && !anchorRef.current.contains(target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose, anchorRef]);

  const handleNotificationClick = (n: Notification) => {
    if (!n.isRead) onMarkRead(n.id);
    const url = n.data?.actionUrl;
    if (url) {
      onClose();
      onNavigate?.(url);
    }
  };

  const recent = notifications.slice(0, 6);

  const popoverContent = (
    <div
      ref={ref}
      className="fixed z-[200] max-h-[min(80vh,520px)] overflow-y-auto rounded-xl border border-neutral-200 bg-white shadow-xl"
      style={{
        width: POPOVER_WIDTH,
        bottom: position.bottom,
        left: position.left,
      }}
    >
      {!notificationsOnly ? (
        <div className="flex items-center gap-3 border-b border-neutral-100 bg-neutral-50 px-4 py-3">
          <div
            className={clsx(
              'flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-japhub-gray-dark text-white',
              DesignTokens.typography.label,
            )}
          >
            {user?.picture ? (
              <img
                src={user.picture}
                alt={user.name ?? 'Usuário'}
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span>{getInitials(user?.name)}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className={clsx(DesignTokens.typography.label, 'truncate text-japhub-black')}>
              {user?.name ?? 'Usuário'}
            </p>
            <p className={clsx(DesignTokens.typography.bodySmall, 'truncate text-japhub-gray-medium')}>
              {user?.email ?? ''}
            </p>
          </div>
        </div>
      ) : null}

      <div className={notificationsOnly ? '' : 'border-b border-neutral-100'}>
        <div className="flex items-center justify-between px-4 py-2">
          <span className={clsx(DesignTokens.typography.mainHeaderSubtitle, 'text-neutral-400')}>
            Notificações
          </span>
          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={onMarkAllRead}
              className={clsx(DesignTokens.typography.label, '!text-blue-600 hover:underline')}
            >
              Marcar todas como lidas
            </button>
          ) : null}
        </div>
        <div className="max-h-52 overflow-y-auto">
          {loading ? (
            <p className={clsx('px-4 py-3', DesignTokens.typography.bodySmall, 'text-neutral-400')}>Carregando...</p>
          ) : recent.length === 0 ? (
            <div className="flex flex-col items-center gap-1.5 px-4 py-5">
              <Bell className="h-6 w-6 text-neutral-300" />
              <p className={clsx(DesignTokens.typography.bodySmall, 'text-neutral-400')}>Nenhuma notificação</p>
            </div>
          ) : (
            <ul>
              {recent.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => handleNotificationClick(n)}
                    className={clsx(
                      'w-full px-4 py-2.5 text-left transition-colors hover:bg-neutral-50',
                      !n.isRead ? 'bg-blue-50/60' : '',
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={clsx(
                          'mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full',
                          !n.isRead ? TYPE_DOT[n.type] ?? TYPE_DOT.info : 'bg-neutral-300',
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p className={clsx(DesignTokens.typography.label, 'truncate text-neutral-900')}>{n.title}</p>
                        <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5 line-clamp-1 text-neutral-500')}>
                          {n.message}
                        </p>
                        <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5 text-neutral-400')}>
                          {new Date(n.createdAt).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {!notificationsOnly ? (
        <div className="space-y-0.5 p-2">
          <button
            type="button"
            onClick={onLogout}
            className={clsx(
              DesignTokens.typography.label,
              'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-red-600 transition-colors hover:bg-red-50',
            )}
          >
            <LogOut className="h-4 w-4 flex-shrink-0" />
            Sair da conta
          </button>
        </div>
      ) : null}
    </div>
  );

  return ReactDOM.createPortal(popoverContent, document.body);
};
