/** Constantes compartilhadas entre ModalNovoProjeto e ModalEditarProjeto */

export const SETORES = [
  'LOGÍSTICA', 'FINANCEIRO', 'CONTABILIDADE', 'FISCAL', 'INFRAESTRUTURA',
  'COMPRAS', 'TI', 'INOVAÇÃO', 'MARKETING', 'COMERCIAL', 'DIRETORIA', 'RH/DP',
] as const;

export const CATEGORIAS = [
  { value: 'DESENVOLVIMENTO_DE_SISTEMA', label: 'Desenvolvimento de sistema' },
  { value: 'MELHORIA_EVOLUCAO_DE_SISTEMA', label: 'Melhoria/evolução de sistema' },
  { value: 'AUTOMACAO_DE_PROCESSO', label: 'Automação de processo' },
  { value: 'INTEGRACAO_DE_SISTEMAS', label: 'Integração de sistemas' },
  { value: 'APLICATIVO_MOBILE', label: 'Aplicativo mobile' },
  { value: 'SITE', label: 'Site' },
  { value: 'PESQUISA_TECNOLOGICA', label: 'Pesquisa tecnológica' },
  { value: 'INFRAESTRUTURA', label: 'Infraestrutura' },
  { value: 'CORRECAO_CRITICA', label: 'Correção crítica' },
] as const;

export const COMPLEXIDADE_OPCOES = [
  { value: 'baixo', label: 'Baixo' },
  { value: 'medio', label: 'Médio' },
  { value: 'alto', label: 'Alto' },
] as const;

export const CARD_COLORS = [
  { value: '', label: 'Sem cor' },
  { value: 'blue', label: 'Azul' },
  { value: 'violet', label: 'Violeta' },
  { value: 'emerald', label: 'Esmeralda' },
  { value: 'amber', label: 'Âmbar' },
  { value: 'red', label: 'Vermelho' },
  { value: 'orange', label: 'Laranja' },
  { value: 'slate', label: 'Slate' },
  { value: 'zinc', label: 'Zinc' },
] as const;

export const CARD_COLOR_BUTTON_CLASS: Record<string, string> = {
  blue: 'bg-blue-200 border-blue-400',
  violet: 'bg-violet-200 border-violet-400',
  emerald: 'bg-emerald-200 border-emerald-400',
  amber: 'bg-amber-200 border-amber-400',
  red: 'bg-red-200 border-red-400',
  orange: 'bg-orange-200 border-orange-400',
  slate: 'bg-slate-200 border-slate-400',
  zinc: 'bg-zinc-200 border-zinc-400',
};

export const RISCOS_NIVEL = ['baixo', 'médio', 'alto'] as const;

export const MAX_DESCRICAO = 120;
