import type { JapTreinamentoBloco } from '@/types/treinamentos';

const STORAGE_KEY = 'japstation-treinamentos-v1';

function isValidBlocks(data: unknown): data is JapTreinamentoBloco[] {
  return Array.isArray(data) && data.every((x) => x && typeof (x as JapTreinamentoBloco).id === 'string');
}

/** Garante campos novos em blocos já gravados no navegador. */
export function normalizeTreinamentoBloco(b: JapTreinamentoBloco): JapTreinamentoBloco {
  return {
    ...b,
    ministranteNome: typeof b.ministranteNome === 'string' ? b.ministranteNome : '',
  };
}

export function loadTreinamentosBlocos(fallback: JapTreinamentoBloco[]): JapTreinamentoBloco[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback.map(normalizeTreinamentoBloco);
    const parsed = JSON.parse(raw) as unknown;
    if (!isValidBlocks(parsed)) return fallback.map(normalizeTreinamentoBloco);
    return parsed.map(normalizeTreinamentoBloco);
  } catch {
    return fallback.map(normalizeTreinamentoBloco);
  }
}

export function saveTreinamentosBlocos(blocos: JapTreinamentoBloco[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(blocos));
}
