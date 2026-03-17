import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { notificationsService } from '@/services/notifications.service';

/**
 * Retorna a contagem de notificações não lidas para o badge do sino.
 * Só faz requisição quando enabled é true (ex.: usuário logado).
 * Atualiza ao entrar na página de notificações (para refletir marcação como lida).
 */
export function useUnreadNotificationsCount(enabled: boolean = true): number {
  const [count, setCount] = useState(0);
  const location = useLocation();

  const fetchCount = useCallback(() => {
    if (!enabled) return;
    notificationsService
      .unreadCount()
      .then((res) => {
        const data = (res.data as { data?: { count?: number } })?.data;
        setCount(typeof data?.count === 'number' ? data.count : 0);
      })
      .catch(() => setCount(0));
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setCount(0);
      return;
    }
    fetchCount();
  }, [enabled, fetchCount]);

  // Refetch ao visitar a página de notificações (ex.: após marcar como lida)
  useEffect(() => {
    if (enabled && location.pathname === '/notificacoes') {
      fetchCount();
    }
  }, [enabled, location.pathname, fetchCount]);

  return count;
}
