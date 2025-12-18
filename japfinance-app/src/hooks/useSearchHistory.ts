import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY_PREFIX = 'japfinance_search_history_';

export const useSearchHistory = (key: string = 'payment_requests') => {
  const storageKey = `${STORAGE_KEY_PREFIX}${key}`;
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed);
        }
      }
    } catch (error) {
      console.warn('Erro ao carregar histórico de buscas:', error);
    }
  }, [storageKey]);

  const addSearch = useCallback(
    (query: string) => {
      if (!query.trim()) return;

      setRecentSearches((prev) => {
        // Remove duplicatas e adiciona no início
        const filtered = prev.filter((search) => search.toLowerCase() !== query.toLowerCase());
        const newHistory = [query, ...filtered].slice(0, 10); // Manter apenas 10 buscas

        try {
          localStorage.setItem(storageKey, JSON.stringify(newHistory));
        } catch (error) {
          console.warn('Erro ao salvar histórico de buscas:', error);
        }

        return newHistory;
      });
    },
    [storageKey],
  );

  const clearHistory = useCallback(() => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(storageKey);
    } catch (error) {
      console.warn('Erro ao limpar histórico de buscas:', error);
    }
  }, [storageKey]);

  const removeSearch = useCallback(
    (query: string) => {
      setRecentSearches((prev) => {
        const filtered = prev.filter((search) => search !== query);
        try {
          localStorage.setItem(storageKey, JSON.stringify(filtered));
        } catch (error) {
          console.warn('Erro ao remover busca do histórico:', error);
        }
        return filtered;
      });
    },
    [storageKey],
  );

  return {
    recentSearches,
    addSearch,
    clearHistory,
    removeSearch,
  };
};













