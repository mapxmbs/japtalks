/**
 * Título e subtítulo do Topbar por `?section=` — alinhados aos rótulos da sidebar.
 * Fonte única para JapDailyLayout e para telas que sobrescrevem o header (ex.: PersonalBoard).
 */
export const JAPDAILY_SECTION_METADATA: Record<string, { title: string; subtitle: string }> = {
  executive: {
    title: 'Dashboard',
    subtitle: 'Indicadores do seu setor ou visão consolidada (gestores/diretoria).',
  },
  'area-detail': {
    title: 'Detalhe da área',
    subtitle: 'Visão completa do setor: time, tarefas, alertas e logs.',
  },
  'my-day': {
    title: 'Minhas listas',
    subtitle: 'Delegações e listas locais no seu espaço pessoal.',
  },
  tasks: {
    title: 'Tarefas',
    subtitle: 'Lista e fluxo de status por setor.',
  },
  'recurring-tasks': {
    title: 'Tarefas recorrentes',
    subtitle: 'Regras de checklist ao criar cards nas listas dos quadros.',
  },
  organizer: {
    title: 'Quadros',
    subtitle: 'Quadros, listas e cards do seu setor.',
  },
  team: {
    title: 'Time',
    subtitle: 'Acompanhamento do time e aprovações.',
  },
  meetings: {
    title: 'Reuniões',
    subtitle: 'Reuniões, transcrição e atas.',
  },
  board: {
    title: 'Área de diretoria',
    subtitle: 'Deliberações, votações e governança.',
  },
  alerts: {
    title: 'Alertas',
    subtitle: 'Central de alertas e notificações.',
  },
  settings: {
    title: 'Configurações',
    subtitle: 'Preferências e perfil da sua conta.',
  },
};

export const JAPDAILY_HOME_METADATA = {
  title: 'JapDaily',
  subtitle: 'Tarefas, produtividade, reuniões e governança.',
} as const;
