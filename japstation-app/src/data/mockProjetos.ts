/**
 * Dados fictícios de projetos para protótipo — sem chamadas à API.
 * Hierarquia exemplo: Macro JapHub → projeto JapLog → módulos JapFleet, JapDock.
 */
import type { JapProject, JapProjectStatus, JapProjectSaude, JapTask, JapProjectMember } from '@/types/japstation';

const now = new Date();
const iso = (d: Date) => d.toISOString();
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 24 * 60 * 60 * 1000);

export type ProjectWithCount = JapProject & {
  _count?: { tarefas: number; milestones: number };
  pm?: { id: string; name: string | null; email: string | null };
  progressMock?: number;
  favorito?: boolean;
  pinned?: boolean;
  arquivado?: boolean;
  atrasado?: boolean;
};

type MockDef = {
  id: string;
  nome: string;
  codigo: string;
  status: JapProjectStatus;
  saude: JapProjectSaude;
  progressPct: number;
  totalTasks: number;
  pmName: string;
  prazoDays: number;
  favorito?: boolean;
  arquivado?: boolean;
  corCard?: string | null;
  projetoPaiId?: string | null;
  projetoMacroId?: string | null;
  ehProjetoMacro?: boolean;
};

const MOCK_DEFS: MockDef[] = [
  {
    id: 'mock-macro-japhub',
    nome: 'JapHub',
    codigo: 'MACRO-JAPHUB',
    status: 'DESENVOLVIMENTO',
    saude: 'NO_TRILHO',
    progressPct: 55,
    totalTasks: 8,
    pmName: 'Helena Head',
    prazoDays: 400,
    corCard: 'violet',
    ehProjetoMacro: true,
  },
  {
    id: 'mock-pl-japlog',
    nome: 'JapLog',
    codigo: 'PRJ-JLOG',
    status: 'DESENVOLVIMENTO',
    saude: 'NO_TRILHO',
    progressPct: 48,
    totalTasks: 10,
    pmName: 'Maria Silva',
    prazoDays: 120,
    corCard: 'blue',
    projetoMacroId: 'mock-macro-japhub',
  },
  {
    id: 'mock-mod-fleet',
    nome: 'JapFleet',
    codigo: 'MOD-FLEET',
    status: 'DESENVOLVIMENTO',
    saude: 'NO_TRILHO',
    progressPct: 40,
    totalTasks: 6,
    pmName: 'Marcos Backend',
    prazoDays: 90,
    corCard: 'emerald',
    projetoPaiId: 'mock-pl-japlog',
    projetoMacroId: 'mock-macro-japhub',
  },
  {
    id: 'mock-mod-dock',
    nome: 'JapDock',
    codigo: 'MOD-DOCK',
    status: 'PLANEJAMENTO_TECNICO',
    saude: 'ATENCAO',
    progressPct: 15,
    totalTasks: 5,
    pmName: 'Paulo Fullstack',
    prazoDays: 100,
    corCard: 'amber',
    projetoPaiId: 'mock-pl-japlog',
    projetoMacroId: 'mock-macro-japhub',
  },
  { id: 'mock-p1', nome: 'Portal do Cliente', codigo: 'PRJ-001', status: 'DESENVOLVIMENTO', saude: 'NO_TRILHO', progressPct: 60, totalTasks: 20, pmName: 'Maria Silva', prazoDays: 45, favorito: true, corCard: 'blue' },
  { id: 'mock-p2', nome: 'App Mobile V2', codigo: 'PRJ-002', status: 'DESENVOLVIMENTO', saude: 'ATENCAO', progressPct: 36, totalTasks: 14, pmName: 'João Santos', prazoDays: 30, favorito: true, corCard: 'violet' },
  { id: 'mock-p3', nome: 'API de Pagamentos', codigo: 'PRJ-003', status: 'DESENVOLVIMENTO', saude: 'EM_RISCO', progressPct: 35, totalTasks: 12, pmName: 'Administrador JAPHub', prazoDays: -2, corCard: 'red' },
  { id: 'mock-p4', nome: 'Integração ERP', codigo: 'PRJ-004', status: 'PLANEJAMENTO_TECNICO', saude: 'NO_TRILHO', progressPct: 0, totalTasks: 8, pmName: 'Ana Costa', prazoDays: 60, corCard: 'emerald' },
  { id: 'mock-p5', nome: 'Dashboard Executivo', codigo: 'PRJ-005', status: 'CODE_REVIEW', saude: 'NO_TRILHO', progressPct: 100, totalTasks: 18, pmName: 'Pedro Lima', prazoDays: 15, arquivado: true, corCard: 'slate' },
  { id: 'mock-p6', nome: 'API de Relatórios', codigo: 'PRJ-006', status: 'BACKLOG_IDEIAS', saude: 'NO_TRILHO', progressPct: 0, totalTasks: 6, pmName: 'Carla Mendes', prazoDays: 90, corCard: 'amber' },
];

function resolveProjetoMacro(macroId: string | null | undefined): JapProject['projetoMacro'] {
  if (!macroId) return null;
  const m = MOCK_DEFS.find((d) => d.id === macroId);
  if (!m) return null;
  return { id: m.id, nome: m.nome, codigoInterno: m.codigo };
}

function resolveProjetoPai(paiId: string | null | undefined): JapProject['projetoPai'] {
  if (!paiId) return null;
  const p = MOCK_DEFS.find((d) => d.id === paiId);
  if (!p) return null;
  return { id: p.id, nome: p.nome, codigoInterno: p.codigo };
}

function baseProject(def: MockDef): JapProject {
  const doneCount = Math.round((def.progressPct / 100) * def.totalTasks);
  const tarefas: JapTask[] = Array.from({ length: def.totalTasks }, (_, i) => ({
    id: `t-${def.id}-${i}`,
    titulo: `Tarefa ${i + 1}`,
    descricao: null,
    projetoId: def.id,
    milestoneId: null,
    responsavelId: null,
    revisadoPorId: null,
    especialidadeRequerida: null,
    status: i < doneCount ? 'CONCLUIDA' : 'EM_ANDAMENTO',
    prioridade: 'MEDIA',
    dataInicio: null,
    prazo: null,
    estimativaHoras: null,
    horasRealizadas: null,
    checklist: null,
    camposCustomizados: null,
    tags: [],
    taskPaiId: null,
    criadoEm: iso(now),
    atualizadoEm: iso(now),
  }));
  const membros: JapProjectMember[] = [
    { projetoId: def.id, userId: 'u-pm', role: 'GERENTE', user: { id: 'u-pm', name: def.pmName, email: `${def.pmName.toLowerCase().replace(/\s/g, '.')}@empresa.com` } },
    { projetoId: def.id, userId: 'u2', role: 'MEMBRO', user: { id: 'u2', name: 'Carlos Front', email: null } },
    { projetoId: def.id, userId: 'u3', role: 'MEMBRO', user: { id: 'u3', name: 'Bruno Back', email: null } },
  ];
  const projetoMacroId = def.projetoMacroId ?? null;
  const projetoPaiId = def.projetoPaiId ?? null;
  return {
    id: def.id,
    codigoInterno: def.codigo,
    nome: def.nome,
    descricaoCurta: `Projeto de exemplo: ${def.nome}.`,
    descricaoCompleta: null,
    status: def.status,
    saude: def.saude,
    prioridade: 'MEDIA',
    visibilidade: 'TIME',
    dataInicio: iso(now),
    dataTerminoPlanejada: iso(addDays(now, 90)),
    prazoHard: def.prazoDays > 0 ? iso(addDays(now, def.prazoDays)) : null,
    categoria: null,
    tags: [],
    setores: [],
    complexidade: null,
    ferramentas: [],
    stakeholders: [],
    orcamentoLancamento: null,
    custoManutencao: null,
    objetivo: null,
    criteriosSucesso: [],
    riscos: null,
    orcamentoEstimado: null,
    orcamentoRealizado: null,
    clienteInterno: null,
    camposCustomizados: null,
    templateOrigemId: null,
    corCard: def.corCard ?? null,
    pmId: 'pm-1',
    ehProjetoMacro: def.ehProjetoMacro ?? false,
    projetoMacroId,
    projetoMacro: resolveProjetoMacro(projetoMacroId),
    projetoPaiId,
    projetoPai: resolveProjetoPai(projetoPaiId),
    criadoEm: iso(addDays(now, -30)),
    atualizadoEm: iso(now),
    pm: { id: 'pm-1', name: def.pmName, email: `${def.pmName.toLowerCase().replace(/\s/g, '.')}@empresa.com` },
    tarefas,
    membros,
  };
}

/** Lista de macros para selects (criar/editar projeto). */
export function getMockMacroOptions(): { id: string; nome: string; codigoInterno: string }[] {
  return MOCK_DEFS.filter((d) => d.ehProjetoMacro).map((d) => ({ id: d.id, nome: d.nome, codigoInterno: d.codigo }));
}

export function getMockProjectById(id: string): JapProject | null {
  const def = MOCK_DEFS.find((d) => d.id === id);
  return def ? baseProject(def) : null;
}

export function buildMockProjects(): ProjectWithCount[] {
  return MOCK_DEFS.map((def) => {
    const p = baseProject(def);
    return {
      ...p,
      _count: { tarefas: def.totalTasks, milestones: 2 },
      progressMock: def.progressPct,
      favorito: def.favorito ?? false,
      pinned: false,
      arquivado: def.arquivado ?? false,
      atrasado: def.prazoDays < 0,
    };
  });
}

export function isMockProjectId(id: string): boolean {
  return id.startsWith('mock-');
}
