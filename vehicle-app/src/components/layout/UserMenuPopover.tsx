import React, { useRef, useEffect, useLayoutEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import { LogOut, Bell, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiUrl, getToken } from '@japhub/shared';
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

interface UserMenuPopoverProps {
  anchorRef: React.RefObject<HTMLElement>;
  user: { id: string; name?: string; email?: string; picture?: string; slackNotify?: boolean; slackUserId?: string | null } | null;
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClose: () => void;
  onLogout: () => void;
  onNavigate?: (path: string) => void;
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
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ bottom: number; left: number }>({ bottom: 0, left: 0 });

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
  const [slackNotify, setSlackNotify] = useState(user?.slackNotify ?? false);
  const [slackUserId, setSlackUserId] = useState<string | null>(user?.slackUserId ?? null);
  const [slackTogglingLoading, setSlackTogglingLoading] = useState(false);

  // Fetch current Slack status on mount
  useEffect(() => {
    const token = getToken();
    fetch(apiUrl.build('/api/slack-org/me'), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => r.json())
      .then((j: { success: boolean; data?: { slackNotify: boolean; slackUserId: string | null } }) => {
        if (j.success && j.data) {
          setSlackNotify(j.data.slackNotify);
          setSlackUserId(j.data.slackUserId ?? null);
        }
      })
      .catch(() => undefined);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSlackToggle = async () => {
    setSlackTogglingLoading(true);
    try {
      const token = getToken();
      const res = await fetch(apiUrl.build('/api/slack-org/me/notify'), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ slackNotify: !slackNotify }),
      });
      const json = await res.json() as { success: boolean; data?: { slackNotify: boolean } };
      if (json.success && json.data) {
        setSlackNotify(json.data.slackNotify);
        toast.success(json.data.slackNotify ? 'Notificações Slack ativadas' : 'Notificações Slack desativadas');
      }
    } catch {
      toast.error('Erro ao atualizar configuração Slack');
    } finally {
      setSlackTogglingLoading(false);
    }
  };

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
      className="fixed z-[200] rounded-xl border border-neutral-200 bg-white shadow-xl overflow-y-auto max-h-[min(80vh,520px)]"
      style={{
        width: POPOVER_WIDTH,
        bottom: position.bottom,
        left: position.left,
      }}
    >
      {/* User info header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-neutral-100 bg-neutral-50">
        <div className="h-9 w-9 rounded-full bg-japhub-gray-dark text-white text-sm font-semibold flex items-center justify-center flex-shrink-0 overflow-hidden">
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
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-japhub-black truncate">{user?.name ?? 'Usuário'}</p>
          <p className="text-xs text-japhub-gray-medium truncate">{user?.email ?? ''}</p>
        </div>
      </div>

      {/* Notifications */}
      <div className="border-b border-neutral-100">
        <div className="flex items-center justify-between px-4 py-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            Notificações
          </span>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs text-blue-600 hover:underline"
            >
              Marcar todas como lidas
            </button>
          )}
        </div>
        <div className="max-h-52 overflow-y-auto">
          {loading ? (
            <p className="px-4 py-3 text-xs text-neutral-400">Carregando...</p>
          ) : recent.length === 0 ? (
            <div className="px-4 py-5 flex flex-col items-center gap-1.5">
              <Bell className="h-6 w-6 text-neutral-300" />
              <p className="text-xs text-neutral-400">Nenhuma notificação</p>
            </div>
          ) : (
            <ul>
              {recent.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => handleNotificationClick(n)}
                    className={`w-full text-left px-4 py-2.5 hover:bg-neutral-50 transition-colors ${
                      !n.isRead ? 'bg-blue-50/60' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full ${
                          !n.isRead ? (TYPE_DOT[n.type] ?? TYPE_DOT['info']) : 'bg-neutral-300'
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-neutral-900 truncate">{n.title}</p>
                        <p className="text-xs text-neutral-500 line-clamp-1 mt-0.5">{n.message}</p>
                        <p className="text-[10px] text-neutral-400 mt-0.5">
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

      {/* Actions */}
      <div className="p-2 space-y-0.5">
        {/* Slack DM toggle */}
        <button
          type="button"
          onClick={handleSlackToggle}
          disabled={slackTogglingLoading}
          className="w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-sm text-neutral-700 hover:bg-neutral-50 transition-colors disabled:opacity-50"
        >
          <span className="flex items-center gap-2.5">
            <MessageSquare className="h-4 w-4 flex-shrink-0 text-neutral-500" />
            Notificações via Slack
          </span>
          <span
            className={`inline-flex h-5 w-9 items-center rounded-full transition-colors ${
              slackNotify ? 'bg-green-500' : 'bg-neutral-200'
            }`}
          >
            <span
              className={`h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                slackNotify ? 'translate-x-4' : 'translate-x-0.5'
              }`}
            />
          </span>
        </button>
        {slackNotify && (
          <button
            type="button"
            onClick={async () => {
              const token = getToken();
              try {
                const res = await fetch(apiUrl.build('/api/slack-org/test-dm'), {
                  method: 'POST',
                  headers: token ? { Authorization: `Bearer ${token}` } : {},
                });
                const json = await res.json() as { success: boolean; message?: string };
                if (json.success) toast.success('DM de teste enviada no Slack!');
                else toast.error(json.message ?? 'Falha ao enviar DM');
              } catch {
                toast.error('Erro ao conectar com o servidor');
              }
            }}
            className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs text-neutral-500 hover:bg-neutral-50 transition-colors"
          >
            <MessageSquare className="h-3.5 w-3.5 flex-shrink-0" />
            Enviar DM de teste
          </button>
        )}

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="h-4 w-4 flex-shrink-0" />
          Sair da conta
        </button>
      </div>
    </div>
  );

  return ReactDOM.createPortal(popoverContent, document.body);
};
