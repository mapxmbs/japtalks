import type { JapTreinamentoBloco } from '@/types/treinamentos';
import { MOCK_MEMBERS } from '@/data/mockConfiguracoes';

export const MOCK_LOJAS_TREINAMENTO = [
  'Loja Centro',
  'Loja Norte',
  'Loja Sul',
  'CD Matriz',
  'E-commerce',
  'Filial Leste',
] as const;

export const SUGESTAO_GRUPOS = [
  'Time de Inovação',
  'Líderes de loja',
  'Operações',
  'TI / Produto',
  'Onboarding novos colaboradores',
];

function participantesFromMemberIds(ids: string[]): JapTreinamentoBloco['participantes'] {
  return ids.map((id) => {
    const m = MOCK_MEMBERS.find((x) => x.id === id);
    return {
      userId: id,
      name: m?.name ?? id,
      email: m?.email,
      presente: null as boolean | null,
    };
  });
}

/** Dados iniciais antes de qualquer persistência em localStorage */
export function buildSeedTreinamentos(): JapTreinamentoBloco[] {
  const now = Date.now();
  return [
    {
      id: 'tr-seed-1',
      titulo: 'Treinamento de Claude (IA generativa)',
      descricao:
        'Boas práticas de prompting, limites de segurança e fluxos aprovados para uso de IA no dia a dia das lojas e do escritório.',
      ministranteNome: 'Ana Costa',
      dataInicio: new Date(now + 5 * 24 * 60 * 60 * 1000).toISOString(),
      dataFim: new Date(now + 5 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000).toISOString(),
      linkGravacao: 'https://example.com/gravacoes/claude-intro',
      gruposConvidados: ['Time de Inovação', 'Líderes de loja'],
      lojas: ['Loja Centro', 'Loja Norte', 'CD Matriz'],
      participantes: participantesFromMemberIds(['m2', 'm3', 'm4']),
      status: 'AGENDADO',
      criadoPorNome: 'Time Inovação',
      criadoEm: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'tr-seed-2',
      titulo: 'Cultura de experimentação',
      descricao: 'Como registrar hipóteses, métricas e retrospectivas rápidas nos projetos JapStation.',
      ministranteNome: 'Maria Silva',
      dataInicio: new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString(),
      dataFim: new Date(now - 10 * 24 * 60 * 60 * 1000 + 90 * 60 * 1000).toISOString(),
      linkGravacao: 'https://example.com/gravacoes/cultura-exp',
      gruposConvidados: ['Operações', 'TI / Produto'],
      lojas: ['E-commerce', 'Loja Sul'],
      participantes: [
        { userId: 'm2', name: 'Maria Silva', email: 'maria.silva@empresa.com', presente: true },
        { userId: 'm3', name: 'João Santos', email: 'joao.santos@empresa.com', presente: false },
        { userId: 'm4', name: 'Ana Costa', email: 'ana.costa@empresa.com', presente: true },
        { userId: 'm5', name: 'Pedro Lima', email: 'pedro.lima@empresa.com', presente: false },
      ],
      status: 'REALIZADO',
      criadoPorNome: 'Maria Silva',
      criadoEm: new Date(now - 14 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'tr-seed-3',
      titulo: 'Segurança da informação — trimestral',
      descricao: 'Phishing, MFA e política de dados em PDV e sistemas internos.',
      ministranteNome: 'Time Inovação (Carlos Mendes)',
      dataInicio: new Date(now - 45 * 24 * 60 * 60 * 1000).toISOString(),
      dataFim: null,
      linkGravacao: '',
      gruposConvidados: ['Onboarding novos colaboradores'],
      lojas: ['Filial Leste', 'Loja Centro'],
      participantes: [
        { userId: 'm3', name: 'João Santos', email: 'joao.santos@empresa.com', presente: true },
        { userId: 'm4', name: 'Ana Costa', email: 'ana.costa@empresa.com', presente: true },
      ],
      status: 'REALIZADO',
      criadoPorNome: 'Time Inovação',
      criadoEm: new Date(now - 50 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];
}

export { MOCK_MEMBERS as MOCK_MEMBERS_TREINAMENTO };
