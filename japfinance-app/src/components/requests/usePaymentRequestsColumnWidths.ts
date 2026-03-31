import { useCallback, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'jappay-payment-requests-column-widths-v1';

/** Larguras padrão em px (espelha a grade anterior da tabela). */
export const DEFAULT_PAYMENT_REQUEST_COLUMN_WIDTHS: Record<string, number> = {
  id: 88,
  requester: 200,
  createdAt: 118,
  type: 140,
  status: 168,
  amount: 124,
  dueDate: 124,
  supplier: 220,
  costCenter: 140,
  attachments: 72,
};

const MIN_W = 56;
const MAX_W = 520;

function clampW(n: number): number {
  return Math.min(MAX_W, Math.max(MIN_W, Math.round(n)));
}

function loadWidths(): Record<string, number> {
  const merged = { ...DEFAULT_PAYMENT_REQUEST_COLUMN_WIDTHS };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return merged;
    const saved = JSON.parse(raw) as Record<string, unknown>;
    for (const key of Object.keys(DEFAULT_PAYMENT_REQUEST_COLUMN_WIDTHS)) {
      const v = saved[key];
      if (typeof v === 'number' && Number.isFinite(v)) {
        merged[key] = clampW(v);
      }
    }
  } catch {
    /* ignore */
  }
  return merged;
}

export function usePaymentRequestsColumnWidths() {
  const [widths, setWidths] = useState<Record<string, number>>(loadWidths);
  const widthsRef = useRef(widths);
  useEffect(() => {
    widthsRef.current = widths;
  }, [widths]);

  const [activeResize, setActiveResize] = useState<{
    colId: string;
    startX: number;
    startW: number;
  } | null>(null);

  useEffect(() => {
    if (!activeResize) return;

    const onMove = (e: PointerEvent) => {
      e.preventDefault();
      const { colId, startX, startW } = activeResize;
      const next = clampW(startW + e.clientX - startX);
      setWidths((w) => ({ ...w, [colId]: next }));
    };

    const finish = () => {
      const latest = widthsRef.current;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(latest));
      } catch {
        /* ignore */
      }
      setActiveResize(null);
      document.body.style.removeProperty('cursor');
      document.body.style.removeProperty('user-select');
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', finish, true);
    window.addEventListener('pointercancel', finish, true);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish, true);
      window.removeEventListener('pointercancel', finish, true);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(widthsRef.current));
      } catch {
        /* ignore */
      }
      document.body.style.removeProperty('cursor');
      document.body.style.removeProperty('user-select');
    };
  }, [activeResize]);

  const beginResize = useCallback((colId: string, clientX: number) => {
    const startW =
      widthsRef.current[colId] ?? DEFAULT_PAYMENT_REQUEST_COLUMN_WIDTHS[colId] ?? 120;
    setActiveResize({ colId, startX: clientX, startW });
  }, []);

  return { columnWidths: widths, beginColumnResize: beginResize };
}
