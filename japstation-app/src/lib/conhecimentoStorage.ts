import type { ConhecimentoMaterial } from '@/types/conhecimento';

const STORAGE_KEY = 'japstation-conhecimento-v1';

function isValid(data: unknown): data is ConhecimentoMaterial[] {
  if (!Array.isArray(data)) return false;
  const cat = new Set(['guia', 'gravacao', 'pdf', 'link']);
  return data.every(
    (x) =>
      x &&
      typeof (x as ConhecimentoMaterial).id === 'string' &&
      cat.has((x as ConhecimentoMaterial).categoria) &&
      typeof (x as ConhecimentoMaterial).titulo === 'string' &&
      typeof (x as ConhecimentoMaterial).url === 'string'
  );
}

export function loadConhecimentoMateriais(fallback: ConhecimentoMaterial[]): ConhecimentoMaterial[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (!isValid(parsed)) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
}

export function saveConhecimentoMateriais(items: ConhecimentoMaterial[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}
