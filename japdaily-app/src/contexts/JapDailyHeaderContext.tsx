import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type JapDailyHeaderOverride = { title: string; subtitle: string };

type JapDailyHeaderContextValue = {
  override: JapDailyHeaderOverride | null;
  setHeader: (title: string | null, subtitle?: string | null) => void;
  /** Quando true, o rodapé global (HubArosFooter) é oculto — ex.: quadro com papel de parede. */
  hideFooter: boolean;
  setHideFooter: (hide: boolean) => void;
  /** Quando true, o Topbar (faixa de título) não é renderizado — ex.: quadro com papel de parede. */
  hideTopbar: boolean;
  setHideTopbar: (hide: boolean) => void;
};

const JapDailyHeaderContext = createContext<JapDailyHeaderContextValue | null>(null);

export function JapDailyHeaderProvider({ children }: { children: ReactNode }) {
  const [override, setOverride] = useState<JapDailyHeaderOverride | null>(null);
  const [hideFooter, setHideFooter] = useState(false);
  const [hideTopbar, setHideTopbar] = useState(false);

  const setHeader = useCallback((title: string | null, subtitle?: string | null) => {
    if (title == null || title === '') {
      setOverride(null);
      return;
    }
    setOverride({ title, subtitle: subtitle ?? '' });
  }, []);

  const value = useMemo(
    () => ({ override, setHeader, hideFooter, setHideFooter, hideTopbar, setHideTopbar }),
    [override, hideFooter, hideTopbar, setHeader],
  );

  return <JapDailyHeaderContext.Provider value={value}>{children}</JapDailyHeaderContext.Provider>;
}

export function useJapDailyHeader(): JapDailyHeaderContextValue {
  const ctx = useContext(JapDailyHeaderContext);
  if (!ctx) {
    throw new Error('useJapDailyHeader must be used within JapDailyHeaderProvider');
  }
  return ctx;
}
