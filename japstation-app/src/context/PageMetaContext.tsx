import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from 'react';

interface PageMetaState {
  title: string | null;
  subtitle: string | null;
}

interface PageMetaContextValue {
  title: string | null;
  subtitle: string | null;
  setPageMeta: (title: string | null, subtitle?: string | null) => void;
}

const PageMetaContext = createContext<PageMetaContextValue | null>(null);

export function PageMetaProvider({ children }: { children: ReactNode }) {
  const [meta, setMeta] = useState<PageMetaState>({ title: null, subtitle: null });
  const setPageMeta = useCallback((title: string | null, subtitle: string | null = null) => {
    setMeta({ title, subtitle });
  }, []);
  
  const value = useMemo(() => ({
    ...meta,
    setPageMeta,
  }), [meta.title, meta.subtitle, setPageMeta]);
  
  return (
    <PageMetaContext.Provider value={value}>
      {children}
    </PageMetaContext.Provider>
  );
}

export function usePageMeta() {
  const ctx = useContext(PageMetaContext);
  return ctx;
}
