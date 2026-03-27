/**
 * Dados fictícios do dashboard (Início) — substituir por API depois.
 */

export const MOCK_SPARKLINE_DATA = [2, 3, 2, 4, 3, 5, 4, 5, 4, 5, 5, 4, 5, 5, 5, 4, 5, 5, 5, 5, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5];

/** Bloqueios / pendências — tarefas bloqueadas ou aguardando */
export const MOCK_BLOQUEIOS = [
  { nome: 'Integração API externa', projeto: 'Portal do Cliente' },
  { nome: 'Aprovação de layout', projeto: 'App Mobile V2' },
  { nome: 'Dependência do time de infra', projeto: 'API de Pagamentos' },
];

export const MOCK_PROJETO_ATRASADO = { nome: 'API de Pagamentos', diasAtraso: 2 };

export const MOCK_TAREFAS_VENCIDAS = [
  { nome: 'Setup DB', diasAtraso: 1 },
  { nome: 'Mockups Checkout', diasAtraso: 2 },
  { nome: 'Autenticação', diasAtraso: 2 },
];

export const MOCK_SOBRECARREGADOS = [
  { nome: 'Ana', capacidade: 110 },
  { nome: 'Carlos', capacidade: 105 },
];

export const MOCK_STATUS_BARS = [
  { label: 'On Track', value: 18, color: 'bg-violet-500' },
  { label: 'At Risk', value: 2, color: 'bg-amber-500' },
  { label: 'Overdue', value: 1, color: 'bg-red-500' },
  { label: 'Completed', value: 5, color: 'bg-emerald-500' },
];

/** Próximas entregas do mês vigente - tarefas, projetos e módulos */
export const MOCK_PROXIMAS_ENTREGAS = [
  { nome: 'Implementar autenticação JWT', projeto: 'API de Pagamentos', data: '15/03/2026' },
  { nome: 'Portal do Cliente V2', projeto: '', data: '20/03/2026' },
  { nome: 'Módulo de Dashboard', projeto: 'App Mobile V2', data: '25/03/2026' },
  { nome: 'Deploy produção', projeto: 'API de Pagamentos', data: '28/03/2026' },
];
