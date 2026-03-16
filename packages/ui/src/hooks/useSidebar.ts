import { useState, useCallback } from 'react';

export interface UseSidebarReturn {
  collapsed: boolean;
  setCollapsed: (value: boolean) => void;
  toggle: () => void;
}

export function useSidebar(initialCollapsed = false): UseSidebarReturn {
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const toggle = useCallback(() => setCollapsed((c) => !c), []);
  return { collapsed, setCollapsed, toggle };
}
