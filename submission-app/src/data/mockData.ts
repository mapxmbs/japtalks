/**
 * Dados fictícios para usar a Submission-App sem backend.
 * Estados (AM, PA, RO, RR, AC, AP), setores e formulários por setor.
 */

import { Form } from '../types/form'

const now = new Date().toISOString()

const baseFormSchema = {
  fields: [
    { id: 'f1', type: 'text' as const, label: 'Nome completo', name: 'nome', required: true },
    { id: 'f2', type: 'email' as const, label: 'E-mail', name: 'email', required: true },
    { id: 'f3', type: 'textarea' as const, label: 'Observações', name: 'obs', required: false, properties: { rows: 3 } },
  ],
  settings: {
    allowMultipleSubmissions: true,
    requireAuthentication: false,
    submitButtonText: 'Enviar',
    successMessage: 'Formulário enviado com sucesso.',
  },
}

function createMockForm(
  id: string,
  title: string,
  description: string,
  sector: { id: string; name: string; color: string; icon: string }
): Form {
  return {
    id,
    title,
    description,
    formSchema: baseFormSchema,
    isPublished: true,
    isActive: true,
    createdAt: now,
    updatedAt: now,
    createdBy: { id: 'sys', name: 'Sistema', email: 'sistema@local.dev' },
    sector,
  }
}

/** Estados para seleção (siglas: AC Acre, AP Amapá, AM Amazonas, PA Pará, RO Rondônia, RR Roraima) */
export const MOCK_STATES = [
  { id: 'AC', name: 'Acre' },
  { id: 'AP', name: 'Amapá' },
  { id: 'AM', name: 'Amazonas' },
  { id: 'PA', name: 'Pará' },
  { id: 'RO', name: 'Rondônia' },
  { id: 'RR', name: 'Roraima' },
]

/** Setores (sem Geral) — inclui diretórios principais como no print (BOA VISTA, Financeiro, etc.) */
export const MOCK_SECTORS = [
  { id: 'boa-vista', name: 'BOA VISTA', description: 'BOA VISTA', color: '#202121', icon: 'folder' },
  { id: 'financeiro', name: 'Financeiro', description: 'Financeiro', color: '#202121', icon: 'dollar' },
  { id: 'infraestrutura', name: 'Infraestrutura', description: 'Infraestrutura', color: '#202121', icon: 'settings' },
  { id: 'logistica', name: 'Logística', description: 'Logística', color: '#202121', icon: 'truck' },
  { id: 'tecnologia', name: 'Tecnologia', description: 'Tecnologia', color: '#202121', icon: 'folder' },
  { id: 'recursos-humanos', name: 'Recursos Humanos', description: 'RH', color: '#202121', icon: 'users' },
  { id: 'departamento-pessoal', name: 'Departamento Pessoal', description: 'DP', color: '#202121', icon: 'users' },
  { id: 'inovacao', name: 'Inovação', description: 'Inovação', color: '#202121', icon: 'clipboard' },
  { id: 'marketing', name: 'Marketing', description: 'Marketing', color: '#202121', icon: 'megaphone' },
  { id: 'comercial', name: 'Comercial', description: 'Comercial', color: '#202121', icon: 'building' },
]

/** Formulários por setor — dados fictícios */
const formsLogistica = [
  'Pedido de transferência',
  'Transferência interna',
  'Reposição',
  'Solicitação de veículo',
  'Controle de estoque',
]
const formsRH = [
  'Admissão',
  'Férias',
  'Afastamento',
  'Pesquisa de clima',
  'Solicitação de benefício',
]
const formsDP = [
  'Folha de ponto',
  'Alteração de dados cadastrais',
  'Comprovante de residência',
  'Dependentes',
]
const formsInfra = [
  'Solicitação de equipamento',
  'Manutenção predial',
  'Acesso a sistema',
  'Suporte técnico',
]
const formsInovacao = [
  'Sugestão de melhoria',
  'Projeto piloto',
  'Ideia inovadora',
]
const formsMarketing = [
  'Briefing de campanha',
  'Material de divulgação',
  'Evento interno',
]
const formsComercial = [
  'Pedido de venda',
  'Proposta comercial',
  'Visita a cliente',
]
const formsFinanceiro = [
  'Reembolso',
  'Pagamento a fornecedor',
  'Prestação de contas',
  'Solicitação de orçamento',
]
const formsBoaVista = ['Solicitação BOA VISTA', 'Cadastro geral']
const formsTecnologia = ['Solicitação de acesso', 'Suporte TI']

function buildFormsForSector(
  sector: (typeof MOCK_SECTORS)[0],
  titles: string[],
  prefix: string
): Form[] {
  return titles.map((title, i) =>
    createMockForm(`${prefix}-${i + 1}`, title, `Formulário: ${title}`, sector)
  )
}

const sectorById = (id: string) => MOCK_SECTORS.find((s) => s.id === id)!

export const MOCK_FORMS: Form[] = [
  ...buildFormsForSector(sectorById('boa-vista'), formsBoaVista, 'bv'),
  ...buildFormsForSector(sectorById('financeiro'), formsFinanceiro, 'fin'),
  ...buildFormsForSector(sectorById('infraestrutura'), formsInfra, 'infra'),
  ...buildFormsForSector(sectorById('logistica'), formsLogistica, 'log'),
  ...buildFormsForSector(sectorById('tecnologia'), formsTecnologia, 'tec'),
  ...buildFormsForSector(sectorById('recursos-humanos'), formsRH, 'rh'),
  ...buildFormsForSector(sectorById('departamento-pessoal'), formsDP, 'dp'),
  ...buildFormsForSector(sectorById('inovacao'), formsInovacao, 'inov'),
  ...buildFormsForSector(sectorById('marketing'), formsMarketing, 'mkt'),
  ...buildFormsForSector(sectorById('comercial'), formsComercial, 'com'),
]

export const MOCK_FORM_IDS = MOCK_FORMS.map((f) => f.id)

export function getMockFormById(id: string): Form | null {
  return MOCK_FORMS.find((f) => f.id === id) ?? null
}
