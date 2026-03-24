import type { ConhecimentoMaterial } from '@/types/conhecimento';

export function buildSeedConhecimento(): ConhecimentoMaterial[] {
  return [
    {
      id: 'bc-guia-1',
      categoria: 'guia',
      titulo: 'Guia rápido JapStation para novos usuários',
      resumo: 'Projetos, tarefas, time e relatórios em uma página — passo a passo para começar.',
      url: '#',
      atualizadoEm: '2026-03-20T15:30:00Z',
      tags: ['Onboarding', 'JapStation'],
    },
    {
      id: 'bc-guia-2',
      categoria: 'guia',
      titulo: 'Playbook de discovery (Inovação)',
      resumo: 'Entrevistas, mapa de stakeholders e critérios de priorização.',
      url: '#',
      atualizadoEm: '2026-03-01T12:00:00Z',
      tags: ['Discovery', 'Inovação'],
    },
    {
      id: 'bc-grav-1',
      categoria: 'gravacao',
      titulo: 'Gravação: OKRs no varejo',
      resumo: 'Sessão gravada com exemplos de metas trimestrais por loja.',
      url: '#',
      atualizadoEm: '2026-02-18T09:00:00Z',
      tags: ['Estratégia', 'Lojas'],
    },
    {
      id: 'bc-pdf-1',
      categoria: 'pdf',
      titulo: 'Política de uso de ferramentas de IA',
      resumo: 'O que é permitido, revisão humana obrigatória e registro de prompts sensíveis.',
      url: '#',
      atualizadoEm: '2026-01-05T10:00:00Z',
      tags: ['Compliance', 'IA'],
    },
    {
      id: 'bc-link-1',
      categoria: 'link',
      titulo: 'Portal de documentação técnica',
      resumo: 'Links para repositórios, wiki e padrões de código do time.',
      url: '#',
      atualizadoEm: '2026-03-10T08:00:00Z',
      tags: ['Engenharia', 'Docs'],
    },
  ];
}
