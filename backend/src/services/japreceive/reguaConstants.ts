/**
 * Régua de Cobrança — 17 etapas (D-7 a D+90).
 * Tipos: AUTO (Marketing Cloud), MANUAL (GoTo/cobrador), ADMIN (sem contato no dia).
 * Ref.: docs/REGUA_COBRANCA.md
 */

export const REGUA_TIPO = {
  AUTO: 'AUTO',
  MANUAL: 'MANUAL',
  ADMIN: 'ADMIN',
} as const;

export type ReguaTipo = (typeof REGUA_TIPO)[keyof typeof REGUA_TIPO];

export const REGUA_ETAPAS: ReadonlyArray<{
  code: string;
  diaOffset: number;
  tipo: ReguaTipo;
  nome: string;
  objetivo: string;
}> = [
  { code: 'D-7', diaOffset: -7, tipo: 'AUTO', nome: 'Lembrete antecipado', objetivo: 'Alertar vencimento em 7 dias' },
  { code: 'D-3', diaOffset: -3, tipo: 'AUTO', nome: 'Lembrete de proximidade', objetivo: 'Reforço amigável da proximidade' },
  { code: 'D0', diaOffset: 0, tipo: 'AUTO', nome: 'Vencimento hoje', objetivo: 'Aviso de vencimento hoje' },
  { code: 'D+1', diaOffset: 1, tipo: 'AUTO', nome: 'Pós-vencimento 1', objetivo: 'Primeira mensagem pós-vencimento' },
  { code: 'D+5', diaOffset: 5, tipo: 'AUTO', nome: 'Mensagem gentil', objetivo: 'Oferta de suporte' },
  // Regra nova: automação encerra em D+5. De D+10 em diante é humano.
  { code: 'D+10', diaOffset: 10, tipo: 'MANUAL', nome: 'Cobrança leve', objetivo: 'Buscar previsão de pagamento mantendo relacionamento' },
  { code: 'D+15', diaOffset: 15, tipo: 'MANUAL', nome: 'Reforço pessoal', objetivo: 'Cobrança humana, clara e acolhedora' },
  { code: 'D+20', diaOffset: 20, tipo: 'MANUAL', nome: 'Cuidado e proximidade', objetivo: 'Proximidade e cuidado com cliente' },
  { code: 'D+27', diaOffset: 27, tipo: 'MANUAL', nome: 'Aviso pré-Serasa/SPC', objetivo: 'Aviso crítico com transparência' },
  { code: 'D+30', diaOffset: 30, tipo: 'ADMIN', nome: 'Serasa/SPC - hibernação', objetivo: 'Envio para Serasa + início hibernação (18 dias)' },
  { code: 'D+33', diaOffset: 33, tipo: 'MANUAL', nome: 'Comunicação hibernação', objetivo: 'Informar status (hibernação) com cuidado' },
  { code: 'D+40', diaOffset: 40, tipo: 'MANUAL', nome: 'Reforço orientador', objetivo: 'Ainda há tempo; suporte disponível' },
  { code: 'D+47', diaOffset: 47, tipo: 'MANUAL', nome: 'Aviso final hibernação', objetivo: 'Último aviso antes da negativação' },
  { code: 'D+48', diaOffset: 48, tipo: 'ADMIN', nome: 'Negativação efetiva', objetivo: 'Negativação + bloqueio compras a prazo' },
  { code: 'D+60', diaOffset: 60, tipo: 'MANUAL', nome: 'Acompanhamento respeitoso', objetivo: 'Pós-negativação; postura colaborativa' },
  { code: 'D+75', diaOffset: 75, tipo: 'MANUAL', nome: 'Última tentativa', objetivo: 'Última oportunidade antes jurídico' },
  { code: 'D+90', diaOffset: 90, tipo: 'MANUAL', nome: 'Encaminhamento jurídico', objetivo: 'Encaminhar jurídico e manter canal aberto' },
];

/** Valor limite (em reais) para regra de canal: acima = WhatsApp, abaixo ou igual = E-mail */
export const REGUA_VALOR_LIMITE_CANAL = 20_000;

/** Status possíveis de ExecucaoEtapa */
export const EXECUCAO_ETAPA_STATUS = {
  PENDENTE: 'PENDENTE',
  DISPARADO: 'DISPARADO',
  ENTREGUE: 'ENTREGUE',
  FALHOU: 'FALHOU',
  CANCELADO: 'CANCELADO',
} as const;

/** Status de CicloCobranca */
export const CICLO_STATUS = {
  ATIVO: 'ATIVO',
  PAUSADO: 'PAUSADO',
  ENCERRADO: 'ENCERRADO',
} as const;

/** Origem da interação */
export const INTERACAO_ORIGEM = {
  AUTO: 'AUTO',
  MANUAL: 'MANUAL',
} as const;

/** Canal de contato */
export const INTERACAO_CANAL = {
  EMAIL: 'EMAIL',
  WHATSAPP: 'WHATSAPP',
  SMS: 'SMS',
  LIGACAO: 'LIGACAO',
} as const;

export function getEtapaByCode(code: string): (typeof REGUA_ETAPAS)[number] | undefined {
  return REGUA_ETAPAS.find((e) => e.code === code);
}

export function getEtapasByTipo(tipo: ReguaTipo): ReadonlyArray<(typeof REGUA_ETAPAS)[number]> {
  return REGUA_ETAPAS.filter((e) => e.tipo === tipo);
}
