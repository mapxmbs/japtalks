import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckSquare, AlertCircle, Flag, UserPlus, MessageSquare, FileText } from 'lucide-react';
import clsx from 'clsx';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { notificationsService, type JapNotificationItem } from '@/services/notifications.service';
import { DesignTokens } from '@/constants/designTokens';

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
          'flex items-center', DesignTokens.spacing.gapSmall, 'w-full', DesignTokens.spacing.pxMedium, DesignTokens.spacing.py, DesignTokens.border.radiusSmall, DesignTokens.typography.bodySmall, 'font-medium', DesignTokens.animation.transition,
          'text-white/85 hover:bg-white/10 hover:text-white',
          collapsed && 'justify-center'
        )}
        aria-label="Notificações"
        aria-expanded={open}
      >
        <span className="relative flex-shrink-0">
          <Icon className="w-6 h-6" strokeWidth={2} />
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
          className={clsx('absolute left-full ml-1 top-0 z-[200] w-[360px] max-w-[calc(100vw-24px)]', DesignTokens.border.radius, 'border-0', DesignTokens.bg.primary, 'shadow-xl overflow-hidden')}
          role="dialog"
          aria-label="Painel de notificações"
        >
          <div className={clsx('flex items-center justify-between', DesignTokens.spacing.pxMedium, DesignTokens.spacing.py, 'bg-zinc-50/80')}>
            <h3 className={clsx('font-semibold', DesignTokens.text.primary)}>Notificações</h3>
            {count > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className={clsx(DesignTokens.typography.bodySmall, 'font-medium', DesignTokens.text.secondary, 'hover:text-zinc-900')}
              >
                Marcar todas como lidas
              </button>
            )}
          </div>
          <div className="max-h-[320px] overflow-y-auto">
            {loading ? (
              <div className={clsx(DesignTokens.spacing.pLarge, 'text-center', DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>Carregando...</div>
            ) : listError ? (
              <div className={clsx(DesignTokens.spacing.pMedium, 'text-center', DesignTokens.typography.bodySmall, DesignTokens.text.warning)}>{listError}</div>
            ) : list.length === 0 ? (
              <div className={clsx(DesignTokens.spacing.pLarge, 'text-center', DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>Nenhuma notificação</div>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {list.map((n) => {
                  const ItemIcon = ICON_BY_TIPO[n.tipo] ?? Bell;
                  return (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => handleItemClick(n)}
                        className={clsx('flex', DesignTokens.spacing.gapSmall, 'w-full', DesignTokens.spacing.pxMedium, DesignTokens.spacing.py, 'text-left hover:bg-zinc-50', DesignTokens.animation.transition)}
                      >
                        <span className={clsx('flex-shrink-0', DesignTokens.text.muted, 'mt-0.5')}>
                          <ItemIcon className="w-5 h-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.primary, 'line-clamp-2')}>{n.conteudo}</p>
                          <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mt-0.5')}>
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
          <div className={clsx('border-t border-zinc-100', DesignTokens.spacing.pxMedium, DesignTokens.spacing.py)}>
            <Link
              to="/notificacoes"
              onClick={() => setOpen(false)}
              className={clsx(DesignTokens.typography.bodySmall, 'font-medium', DesignTokens.text.secondary, 'hover:' + DesignTokens.text.primary)}
            >
              Ver todas →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
