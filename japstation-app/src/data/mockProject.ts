import type { Project, ActivityLogEntry, ProjectNote, ProjectAttachment } from '@/types/project';

export const MOCK_PROJECTS: Project[] = [
  {
    id: '1',
    name: 'JAPURA PNEUS S/A',
    code: 'JAP-2026-001',
    status: 'em_andamento',
    health: 'atencao',
    progressPercent: 91,
    completedTasks: 49,
    totalTasks: 54,
    startDate: '2025-10-01',
    plannedEndDate: '2026-01-15',
    forecastEndDate: '2026-02-01',
    hardDeadline: '2026-02-15',
    elapsedDays: 108,
    remainingDays: -75,
    isOverdue: true,
    activeMilestones: ['Finalização', 'Serviços Adicionais'],
    clientLabel: 'Japura Pneus Cliente',
    supplierLabel: 'GoTo - NA/APAC Fornecedor',
    pmId: 'pm1',
    pmName: 'Marilia Ymaê',
    pmContact: '+55 11 4858-8089',
    pmNote: 'Acompanhar testes de portabilidade na próxima semana.',
    members: [
      {
        id: 'pm1',
        name: 'Marilia Ymaê',
        email: 'marilia@empresa.com',
        role: 'GoTo - NA/APAC',
        especialidadePrincipal: 'Product Manager / PO',
        activeTasks: 21,
        totalActive: 23,
        overdue: 2,
        planned: 0,
        overviewEmails: false,
        taskEmails: false,
        projectView: 'full',
      },
      {
        id: 'm2',
        name: 'Marcus Nery',
        email: 'marcus@empresa.com',
        role: 'GoTo - NA/APAC',
        especialidadePrincipal: 'Backend Developer',
        activeTasks: 18,
        totalActive: 18,
        overdue: 2,
        planned: 0,
        overviewEmails: true,
        taskEmails: true,
        projectView: 'full',
      },
      {
        id: 'm3',
        name: 'Maite Santos',
        email: 'maite@empresa.com',
        role: 'Japura Pneus',
        especialidadePrincipal: 'QA / Tester',
        activeTasks: 1,
        totalActive: 1,
        overdue: 0,
        planned: 0,
        projectView: 'full',
      },
      {
        id: 'm4',
        name: 'Renan Amorim',
        email: 'renan@empresa.com',
        role: 'Japura Pneus',
        activeTasks: 0,
        totalActive: 0,
        overdue: 0,
        planned: 0,
        projectView: 'full',
      },
    ],
  },
];

export const MOCK_ACTIVITY: ActivityLogEntry[] = [
  {
    id: 'a1',
    authorId: 'pm1',
    authorName: 'Marilia Ymaê',
    action: "alterou o status do projeto para 'Concluído'",
    createdAt: '2026-01-26T14:30:00',
    refType: 'project',
  },
  {
    id: 'a2',
    authorId: 'm2',
    authorName: 'Marcus Nery',
    action: "concluiu a tarefa 'Testar linhas portadas' para JAPURA PNEUS S/A 1 dia antes do prazo.",
    createdAt: '2026-01-22T10:01:00',
    refType: 'task',
    dueDateContext: '1 dia antes do prazo',
  },
  {
    id: 'a3',
    authorId: 'm3',
    authorName: 'Maite Santos',
    action: "fez uma nota 'Foi um prazer trabalhar com a equipe...' no projeto.",
    createdAt: '2026-01-20T09:15:00',
    refType: 'note',
  },
  {
    id: 'a4',
    authorId: 'pm1',
    authorName: 'Marilia Ymaê',
    action: "concluiu a tarefa 'Enviar documentos de portabilidade' 7 dias após o prazo.",
    createdAt: '2026-01-18T16:00:00',
    refType: 'task',
    dueDateContext: '7 dias após o prazo',
  },
];

export const MOCK_NOTES: ProjectNote[] = [
  {
    id: 'n1',
    authorId: 'm3',
    authorName: 'Maite Santos',
    content: 'Reunião de alinhamento: @Marilia Ymaê e @Marcus Nery combinaram priorizar os testes de rede na próxima sprint.',
    createdAt: '2026-01-26T11:00:00',
    visibility: 'all',
    type: 'meeting',
    attachments: [
      { id: 'f1', name: 'JAPURA PNEUS LTDA - Ata.pdf', url: '#' },
      { id: 'f2', name: '1.17ª ATA DE ASSEMBLEIA.pdf', url: '#' },
    ],
  },
  {
    id: 'n2',
    authorId: 'pm1',
    authorName: 'Marilia Ymaê',
    content: 'Decisão: seguir com o cronograma de portabilidade conforme aprovado pelo cliente.',
    createdAt: '2026-01-25T14:30:00',
    visibility: 'team',
    type: 'decision',
  },
];

export const MOCK_ATTACHMENTS: ProjectAttachment[] = [
  { id: 'at1', name: 'ATA DE ASSEMBLEIA.pdf', milestoneName: 'Portabilidade', taskName: 'Enviar documentos de portabilidade', addedAt: '09/01/2026', uploadedById: 'm3', uploadedByName: 'Maite Santos' },
  { id: 'at2', name: 'Planilha de usuários.xlsx', milestoneName: 'Ramais', taskName: 'Enviar planilha de usuários', addedAt: '08/01/2026', uploadedById: 'pm1', uploadedByName: 'Marilia Ymaê' },
  { id: 'at3', name: 'Registro de Ativação.docx', milestoneName: 'Finalização', taskName: 'Finalizar implantação', addedAt: '10/01/2026', uploadedById: 'm2', uploadedByName: 'Marcus Nery' },
];

export const MOCK_MILESTONES = [
  { id: 'ms1', name: 'Inicialização', order: 1, completedTasks: 3, totalTasks: 3, status: 'concluido' as const, startDate: '31 Dec', endDate: '8 Jan', tasks: [{ id: 't1', title: 'Validar Proposta', status: 'concluida' as const }, { id: 't2', title: 'Validar processo inicial', status: 'concluida' as const }, { id: 't3', title: 'Reunião de kick-off', status: 'concluida' as const }] },
  { id: 'ms2', name: 'PABX', order: 2, completedTasks: 2, totalTasks: 2, status: 'concluido' as const, startDate: '9 Jan', endDate: '15 Jan' },
  { id: 'ms3', name: 'Portabilidade', order: 3, completedTasks: 4, totalTasks: 5, status: 'aberto' as const, startDate: '16 Jan', endDate: '25 Jan' },
  { id: 'ms4', name: 'Finalização', order: 4, completedTasks: 1, totalTasks: 3, status: 'aberto' as const, startDate: '26 Jan', endDate: '5 Feb' },
];

export function getProjectById(id: string): Project | undefined {
  return MOCK_PROJECTS.find((p) => p.id === id);
}
