/** 11 áreas operacionais do MVP (documento JapDaily v1.0) */
export const JAPDAILY_AREAS = [
  { id: 'financeiro', label: 'Financeiro', gestorTipo: 'Diretoria' as const },
  { id: 'administrativo', label: 'Administrativo', gestorTipo: 'Gestão' as const },
  { id: 'contabil', label: 'Contábil', gestorTipo: 'Gestão' as const },
  { id: 'fiscal', label: 'Fiscal', gestorTipo: 'Gestão' as const },
  { id: 'marketing', label: 'Marketing', gestorTipo: 'Gestão' as const },
  { id: 'depto-pessoal', label: 'Departamento Pessoal', gestorTipo: 'Gestão' as const },
  { id: 'rh', label: 'Recursos Humanos', gestorTipo: 'Diretoria' as const },
  { id: 'comercial', label: 'Comercial', gestorTipo: 'Diretoria' as const },
  { id: 'logistica', label: 'Logística', gestorTipo: 'Gestão' as const },
  { id: 'importacao', label: 'Importação', gestorTipo: 'Gestão' as const },
  { id: 'licitacao', label: 'Licitação', gestorTipo: 'Gestão' as const },
] as const;

/** Fluxo de status (referência UX — backend validará na Fase 2) */
export const JAPDAILY_TASK_STATUSES = [
  'ABERTA',
  'EM_ANDAMENTO',
  'BLOQUEADA',
  'AGUARDANDO_APROVACAO',
  'APROVADA',
  'DEVOLVIDA',
  'CONCLUIDA',
  'CANCELADA',
] as const;
