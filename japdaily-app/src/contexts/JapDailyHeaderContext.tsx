import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type JapDailyHeaderOverride = { title: string; subtitle: string };

type JapDailyHeaderContextValue = {
  override: JapDailyHeaderOverride | null;
  setHeader: (title: string | null, subtitle?: string | null) => void;
};

const JapDailyHeaderContext = createContext<JapDailyHeaderContextValue | null>(null);

export function JapDailyHeaderProvider({ children }: { children: ReactNode }) {
  const [override, setOverride] = useState<JapDailyHeaderOverride | null>(null);

  const setHeader = useCallback((title: string | null, subtitle?: string | null) => {
    if (title == null || title === '') {
      setOverride(null);
      return;
    }
    setOverride({ title, subtitle: subtitle ?? '' });
  }, []);

  const value = useMemo(() => ({ override, setHeader }), [override, setHeader]);

  return <JapDailyHeaderContext.Provider value={value}>{children}</JapDailyHeaderContext.Provider>;
}

export function useJapDailyHeader(): JapDailyHeaderContextValue {
  const ctx = useContext(JapDailyHeaderContext);
  if (!ctx) {
    throw new Error('useJapDailyHeader must be used within JapDailyHeaderProvider');
  }
  return ctx;
}
