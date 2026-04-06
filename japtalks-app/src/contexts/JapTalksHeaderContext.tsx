import { createContext, useContext, type Dispatch, type SetStateAction } from 'react';

export type JapTalksHeaderOverride = { title: string; subtitle?: string } | null;

export const JapTalksHeaderOverrideContext = createContext<Dispatch<
  SetStateAction<JapTalksHeaderOverride>
> | null>(null);

export function useJapTalksHeaderOverride(): Dispatch<SetStateAction<JapTalksHeaderOverride>> {
  const v = useContext(JapTalksHeaderOverrideContext);
  if (!v) {
    throw new Error('useJapTalksHeaderOverride must be used within JapTalksLayout');
  }
  return v;
}
