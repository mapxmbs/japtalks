import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckSquare, AlertCircle, Flag, UserPlus, MessageSquare, FileText } from 'lucide-react';
import clsx from 'clsx';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { notificationsService, type JapNotificationItem } from '@/services/notifications.service';

const ICON_BY_TIPO: Record<string, React.ComponentType<{ className?: string }>> = {
  tarefa: CheckSquare,
  atraso: AlertCircle,
  marco: Flag,
  atribuicao: UserPlus,
  mencao: MessageSquare,
  projeto: FileText,
};

function getNotificationLink(n: JapNotificationItem): string {
  if (n.projetoId) return `/projetos/${n.projetoId}`;
  if (n.referenciaTipo === 'task' && n.referenciaId && n.projetoId) return `/projetos/${n.projetoId}`;
  return '/notificacoes';
}

interface NotificationBellProps {
  collapsed?: boolean;
  className?: string;
}

export function NotificationBell({ collapsed, className }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [list, setList] = useState<JapNotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const fetchCount = useCallback(() => {
    notificationsService.unreadCount().then((res) => {
      const c = (res.data as { data?: { count?: number } })?.data?.count ?? 0;
      setCount(c);
    }).catch(() => setCount(0));
  }, []);

  const fetchList = useCallback(() => {
    setLoading(true);
    setListError(null);
    notificationsService
      .list({ page: 1 })
      .then((res) => {
        const data = (res.data as { data?: JapNotificationItem[] })?.data ?? [];
        setList(Array.isArray(data) ? data.slice(0, 10) : []);
      })
      .catch(() => {
        setList([]);
        setListError('Não foi possível carregar. Acesse a página Notificações para mais detalhes.');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchCount();
    const interval = setInterval(fetchCount, 30 * 1000);
    return () => clearInterval(interval);
  }, [fetchCount]);

  useEffect(() => {
    if (open) fetchList();
  }, [open, fetchList]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const handleMarkAllRead = () => {
    notificationsService.markAllRead().then(() => {
      setCount(0);
      fetchList();
    }).catch(() => {});
  };

  const handleItemClick = (n: JapNotificationItem) => {
    if (!n.lida) {
      notificationsService.markRead(n.id).then(() => {
        setCount((c) => Math.max(0, c - 1));
        setList((prev) => prev.map((x) => (x.id === n.id ? { ...x, lida: true } : x)));
      }).catch(() => {});
    }
    setOpen(false);
    navigate(getNotificationLink(n));
  };

  const Icon = Bell;

  return (
    <div ref={containerRef} className={clsx('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={clsx(
          'flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg text-sm font-medium transition-colors',
          'text-white/85 hover:bg-white/10 hover:text-white',
          collapsed && 'justify-center'
        )}
        aria-label="Notificações"
        aria-expanded={open}
      >
        <span className="relative flex-shrink-0">
          <Icon className="w-5 h-5" strokeWidth={2} />
          {count > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1">
              {count > 99 ? '99+' : count}
            </span>
          )}
        </span>
        {!collapsed && <span className="truncate flex-1 text-left">Notificações</span>}
      </button>

      {open && (
        <div
          className="absolute left-full ml-1 top-0 z-[200] w-[360px] max-w-[calc(100vw-24px)] rounded-xl border border-zinc-200 bg-white shadow-xl overflow-hidden"
          role="dialog"
          aria-label="Painel de notificações"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-100">
            <h3 className="font-semibold text-zinc-900">Notificações</h3>
            {count > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs font-medium text-zinc-600 hover:text-zinc-900"
              >
                Marcar todas como lidas
              </button>
            )}
          </div>
          <div className="max-h-[320px] overflow-y-auto">
            {loading ? (
              <div className="p-6 text-center text-sm text-zinc-500">Carregando...</div>
            ) : listError ? (
              <div className="p-4 text-center text-sm text-amber-700">{listError}</div>
            ) : list.length === 0 ? (
              <div className="p-6 text-center text-sm text-zinc-500">Nenhuma notificação</div>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {list.map((n) => {
                  const ItemIcon = ICON_BY_TIPO[n.tipo] ?? Bell;
                  return (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => handleItemClick(n)}
                        className="flex gap-3 w-full px-4 py-3 text-left hover:bg-zinc-50 transition-colors"
                      >
                        <span className="flex-shrink-0 text-zinc-400 mt-0.5">
                          <ItemIcon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-zinc-900 line-clamp-2">{n.conteudo}</p>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            {formatDistanceToNow(new Date(n.criadoEm), { addSuffix: true, locale: ptBR })}
                          </p>
                        </div>
                        {!n.lida && (
                          <span className="flex-shrink-0 w-2 h-2 rounded-full bg-blue-500 mt-2" aria-hidden />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="border-t border-zinc-100 px-4 py-2">
            <Link
              to="/notificacoes"
              onClick={() => setOpen(false)}
              className="text-sm font-medium text-zinc-600 hover:text-zinc-900"
            >
              Ver todas →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
