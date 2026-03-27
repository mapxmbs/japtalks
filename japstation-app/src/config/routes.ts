/**
 * Meta das rotas para PageHeader (título e subtítulo).
 * Rotas mais específicas primeiro; fallback por prefixo.
 */
export const ROUTE_META: Record<string, { title: string; subtitle?: string }> = {
  '/inicio': { title: 'Início', subtitle: 'Dashboard consolidado' },
  '/inicio/logs': { title: 'Log de atividades', subtitle: 'O que cada usuário fez no módulo' },
  '/': { title: 'Início', subtitle: 'Dashboard consolidado' },
  '/projetos': { title: 'Projetos', subtitle: 'Todos · Meus · Favoritos · Arquivo' },
  '/projetos/novo': { title: 'Novo projeto', subtitle: 'Criar novo projeto' },
  '/tarefas': { title: 'Tarefas', subtitle: 'Minhas · Delegadas · Board geral' },
  '/time': { title: 'Time', subtitle: 'Visão geral · Carga de trabalho' },
  '/treinamentos': { title: 'Treinamentos', subtitle: 'Blocos ao vivo · Base de conhecimento' },
  '/treinamentos/conhecimento': { title: 'Treinamentos', subtitle: 'Base de conhecimento — materiais e gravações' },
  '/relatorios': { title: 'Relatórios', subtitle: 'Executivo · Por projeto · Desempenho' },
  '/configuracoes': { title: 'Configurações', subtitle: 'Membros, permissões e campos customizados' },
  '/configuracoes/permissoes': { title: 'Permissões', subtitle: 'Perfis Admin, Gerente, Membro, Visualizador' },
  '/configuracoes/membros': { title: 'Membros', subtitle: 'Gestão de membros do módulo' },
  '/configuracoes/campos': { title: 'Campos customizados globais', subtitle: 'Apenas Admin' },
  '/configuracoes/integracoes': { title: 'Integrações', subtitle: 'Slack, Google Calendar, Google Drive' },
  '/configuracoes/perfil': { title: 'Meu Perfil', subtitle: 'Editar informações pessoais e status' },
};

function normalizePath(pathname: string): string {
  const p = pathname.replace(/\/$/, '') || '/';
  return p === '' ? '/' : p;
}

export function getMetaForPath(pathname: string): { title: string; subtitle?: string } {
  const p = normalizePath(pathname);
  if (ROUTE_META[p]) return ROUTE_META[p];
  if (p.startsWith('/projetos/') && !p.startsWith('/projetos/novo')) {
    return { title: 'Projeto', subtitle: 'Visão geral, plano, tarefas, time e mais' };
  }
  return { title: 'JapStation', subtitle: 'Gestão de Projetos de Inovação' };
}
