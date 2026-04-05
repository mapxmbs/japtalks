import { useEffect, useState, useRef } from 'react';
import { Bell } from 'lucide-react';
import type { Notification } from '../../types/vehicle';
import { vehicleApi } from '../../services/vehicleApi';

interface NotificationPanelProps {
  onNavigate?: (path: string) => void;
}

export function NotificationPanel({ onNavigate }: NotificationPanelProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const list = await vehicleApi.listNotifications({ limit: 30 });
      setNotifications(list);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const count = await vehicleApi.getNotificationsUnreadCount();
      setUnreadCount(count);
    } catch {
      setUnreadCount(0);
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    if (open) fetchNotifications();
  }, [open]);

  const handleMarkRead = async (id: string) => {
    try {
      await vehicleApi.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await vehicleApi.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleClick = (n: Notification) => {
    if (!n.isRead) handleMarkRead(n.id);
    const url = n.data?.actionUrl;
    setOpen(false);
    if (url && onNavigate) onNavigate(url);
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 rounded-full hover:bg-neutral-100 text-neutral-600"
        aria-label={unreadCount > 0 ? `${unreadCount} notificações não lidas` : 'Notificações'}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-medium text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>
      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            aria-hidden
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-full z-50 mt-1 w-80 max-h-[24rem] overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-neutral-200 px-3 py-2">
              <span className="font-medium text-sm text-neutral-800">Notificações</span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-xs text-blue-600 hover:underline"
                >
                  Marcar todas como lidas
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto">
              {loading ? (
                <p className="p-4 text-sm text-neutral-500">Carregando...</p>
              ) : notifications.length === 0 ? (
                <p className="p-4 text-sm text-neutral-500">Nenhuma notificação.</p>
              ) : (
                <ul className="divide-y divide-neutral-100">
                  {notifications.map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => handleClick(n)}
                        className={`w-full text-left px-3 py-2 hover:bg-neutral-50 ${!n.isRead ? 'bg-blue-50/50' : ''}`}
                      >
                        <p className="text-sm font-medium text-neutral-900 truncate">{n.title}</p>
                        <p className="text-xs text-neutral-600 line-clamp-2">{n.message}</p>
                        <p className="text-xs text-neutral-400 mt-0.5">
                          {new Date(n.createdAt).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
