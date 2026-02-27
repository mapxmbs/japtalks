import { useState } from 'react';
import {
  ArrowLeft,
  FileText,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Bell,
  Clock,
  UserPlus,
  History,
  Mail,
  MessageCircle,
  Filter,
  Search,
  Info,
  AlertTriangle,
  Phone,
  MessageSquare,
  User,
  Eye,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Building2,
  DollarSign,
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import { JAPRECEIVE_PAGE_BG } from '../theme';

interface CollectionRulerPanelProps {
  onBack: () => void;
}

type RegraAtual = 'D-7' | 'D-3' | 'D-0' | 'D+1' | 'D+5' | 'D+10';
type CanalEnvio = 'Email' | 'WhatsApp';
type StatusEnvio = 'Enviado' | 'Pendente' | 'Erro';
type SituacaoTitulo = 'normal' | 'spc';

interface ReguaTitulo {
  id: string;
  cliente: string;
  cpfCnpj: string;
  valor: number;
  vencimento: string;
  empresa: string;
  estabelecimento: string;
  regraAtual: RegraAtual;
  canalEnvio: CanalEnvio;
  statusEnvio: StatusEnvio;
  dataUltimoEnvio: string;
  situacaoTitulo: SituacaoTitulo;
}

// Paleta igual à Fila do Cobrador e ao designer
const palette = {
  bg: JAPRECEIVE_PAGE_BG,
  card: 'bg-white border border-[#E5E5E5]',
  text: 'text-[#000000]',
  muted: 'text-[#6B7280]',
  tabActive: 'bg-[#000000] text-white',
};

const mockTitulosRegua: ReguaTitulo[] = [
  { id: '1', cliente: 'Ambev', cpfCnpj: '07.526.557/0001-00', valor: 45800, vencimento: '2026-03-05', empresa: 'Bebidas', estabelecimento: 'Ambev Centro de Distribuição SP', regraAtual: 'D-7', canalEnvio: 'WhatsApp', statusEnvio: 'Enviado', dataUltimoEnvio: '2026-02-26T09:00:00', situacaoTitulo: 'normal' },
  { id: '2', cliente: 'Carrefour', cpfCnpj: '45.543.915/0001-81', valor: 18500, vencimento: '2026-03-01', empresa: 'Varejo', estabelecimento: 'Carrefour Shopping Iguatemi', regraAtual: 'D-3', canalEnvio: 'Email', statusEnvio: 'Enviado', dataUltimoEnvio: '2026-02-26T10:30:00', situacaoTitulo: 'normal' },
  { id: '3', cliente: 'Natura', cpfCnpj: '71.673.990/0001-77', valor: 32400, vencimento: '2026-02-26', empresa: 'Cosméticos', estabelecimento: 'Natura Centro Administrativo', regraAtual: 'D-0', canalEnvio: 'WhatsApp', statusEnvio: 'Enviado', dataUltimoEnvio: '2026-02-26T08:00:00', situacaoTitulo: 'normal' },
  { id: '4', cliente: 'Pão de Açúcar', cpfCnpj: '47.508.411/0001-56', valor: 15200, vencimento: '2026-02-25', empresa: 'Varejo', estabelecimento: 'Pão de Açúcar Morumbi', regraAtual: 'D+1', canalEnvio: 'Email', statusEnvio: 'Enviado', dataUltimoEnvio: '2026-02-26T07:00:00', situacaoTitulo: 'normal' },
  { id: '5', cliente: 'Extra Hipermercados', cpfCnpj: '75.315.333/0001-09', valor: 28700, vencimento: '2026-02-21', empresa: 'Varejo', estabelecimento: 'Extra Hiper Tatuapé', regraAtual: 'D+5', canalEnvio: 'WhatsApp', statusEnvio: 'Enviado', dataUltimoEnvio: '2026-02-26T11:00:00', situacaoTitulo: 'normal' },
  { id: '6', cliente: 'Lojas Americanas', cpfCnpj: '33.014.556/0001-96', valor: 9850, vencimento: '2026-02-16', empresa: 'Varejo', estabelecimento: 'Lojas Americanas Praça da República', regraAtual: 'D+10', canalEnvio: 'Email', statusEnvio: 'Enviado', dataUltimoEnvio: '2026-02-26T14:00:00', situacaoTitulo: 'normal' },
  { id: '7', cliente: 'Renner', cpfCnpj: '92.754.738/0001-62', valor: 21900, vencimento: '2026-03-02', empresa: 'Moda', estabelecimento: 'Renner Shopping Ibirapuera', regraAtual: 'D-3', canalEnvio: 'WhatsApp', statusEnvio: 'Pendente', dataUltimoEnvio: '2026-02-26T09:30:00', situacaoTitulo: 'spc' },
  { id: '8', cliente: 'C&A', cpfCnpj: '45.242.914/0001-05', valor: 16300, vencimento: '2026-02-17', empresa: 'Moda', estabelecimento: 'C&A Center Norte', regraAtual: 'D+10', canalEnvio: 'Email', statusEnvio: 'Erro', dataUltimoEnvio: '2026-02-26T13:00:00', situacaoTitulo: 'spc' },
];

const regrasInfo: Record<RegraAtual, { nome: string; descricao: string }> = {
  'D-7': { nome: 'D-7 - Lembrete Antecipado', descricao: 'Lembrete automático 7 dias antes do vencimento' },
  'D-3': { nome: 'D-3 - Lembrete de Proximidade', descricao: 'Alerta de vencimento próximo (3 dias)' },
  'D-0': { nome: 'D-0 - Vencimento Hoje', descricao: 'Aviso de vencimento no dia atual' },
  'D+1': { nome: 'D+1 - Primeira Mensagem Pós-Vencimento', descricao: 'Primeiro contato após vencimento' },
  'D+5': { nome: 'D+5 - Mensagem Gentil', descricao: '5 dias após vencimento com oferta de suporte' },
  'D+10': { nome: 'D+10 - Cobrança Automática Leve', descricao: 'Última mensagem automática antes da cobrança manual' },
};

// Mock Cobranças Semanais (designer CobrancasList + CobrancaModal)
interface CobrancaSemanal {
  id: string;
  cliente: string;
  empresa: string;
  valor: number;
  vencimento: string;
  diasAtraso: number;
  telefone?: string;
  emissao?: string;
  situacaoTitulo?: 'normal' | 'spc';
  estabelecimento?: string;
  cpfCnpj?: string;
}
const mockCobrancasSemanais: CobrancaSemanal[] = [
  { id: 'c1', cliente: 'Bemol', empresa: 'Varejo', valor: 45000, vencimento: '2026-02-09', diasAtraso: 16, telefone: '(92) 3234-5678', estabelecimento: 'Bemol Manaus Shopping', cpfCnpj: '04.149.079/0001-34' },
  { id: 'c2', cliente: 'Riachuelo', empresa: 'Moda', valor: 32500, vencimento: '2026-02-14', diasAtraso: 11, telefone: '(11) 3456-7890', situacaoTitulo: 'normal' },
  { id: 'c3', cliente: 'Magazine Luiza', empresa: 'Varejo', valor: 78900, vencimento: '2026-02-04', diasAtraso: 21, estabelecimento: 'Magalu Centro', cpfCnpj: '47.960.950/0001-21' },
  { id: 'c4', cliente: 'Casas Bahia', empresa: 'Varejo', valor: 52100, vencimento: '2026-02-11', diasAtraso: 14, telefone: '(11) 2345-6789', situacaoTitulo: 'spc' },
];

// Mock Ligações Reativas (designer LigacoesReativasList)
type StatusReativa = 'pendente' | 'atendido' | 'resolvido' | 'fila-espera';
interface LigacaoReativa {
  id: string;
  cliente: string;
  cpfCnpj?: string;
  dataLigacao: string;
  tipoSolicitacao: string;
  status: StatusReativa;
  descricao: string;
}
const tipoSolicitacaoMap: Record<string, string> = {
  boleto: 'Solicitação de Boleto',
  'spc-serasa': 'SPC/SERASA',
  negociacao: 'Negociação',
  'informacao-divida': 'Informação sobre Dívida',
  reclamacao: 'Reclamação',
  comprovante: 'Comprovante de Pagamento',
  outros: 'Outros',
};
const statusReativaMap: Record<StatusReativa, { label: string; color: string }> = {
  pendente: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  atendido: { label: 'Atendido', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  resolvido: { label: 'Resolvido', color: 'bg-green-100 text-green-800 border-green-200' },
  'fila-espera': { label: 'Fila de Espera', color: 'bg-orange-100 text-orange-800 border-orange-200' },
};

// Atribuir Títulos – cobradores e títulos (designer AtribuirTitulosInterface)
interface CobradorCard {
  id: string;
  nome: string;
  nivel: string;
  cobrancasAtivas: number;
  taxaSucesso: number;
  valorRecuperado: number;
}
interface TituloAtribuir {
  id: string;
  cliente: string;
  cpfCnpj: string;
  valor: number;
  vencimento: string;
  diasAtraso: number;
  empresa: string;
  estabelecimento: string;
  situacaoTitulo: 'normal' | 'spc';
  regraCobranca: string;
  atribuido: boolean;
  cobradorId?: string;
}
const mockCobradores: CobradorCard[] = [
  { id: '1', nome: 'João Silva', nivel: 'Senior', cobrancasAtivas: 8, taxaSucesso: 78, valorRecuperado: 125400 },
  { id: '2', nome: 'Maria Santos', nivel: 'Pleno', cobrancasAtivas: 6, taxaSucesso: 82, valorRecuperado: 98200 },
  { id: '3', nome: 'Pedro Costa', nivel: 'Junior', cobrancasAtivas: 5, taxaSucesso: 65, valorRecuperado: 67800 },
  { id: '4', nome: 'Ana Oliveira', nivel: 'Pleno', cobrancasAtivas: 7, taxaSucesso: 75, valorRecuperado: 89500 },
];
const mockTitulosDisponiveis: TituloAtribuir[] = [
  { id: 'T1', cliente: 'Samsung Eletrônica', cpfCnpj: '00.280.273/0001-37', valor: 52100, vencimento: '2026-02-12', diasAtraso: 14, empresa: 'Eletrônicos', estabelecimento: 'Samsung Centro SP', situacaoTitulo: 'normal', regraCobranca: 'D+15', atribuido: false },
  { id: 'T2', cliente: 'LG Electronics', cpfCnpj: '01.166.372/0001-51', valor: 35800, vencimento: '2026-02-10', diasAtraso: 16, empresa: 'Eletrônicos', estabelecimento: 'LG Matriz Brasil', situacaoTitulo: 'spc', regraCobranca: 'D+20', atribuido: false },
  { id: 'T3', cliente: 'Tok&Stok', cpfCnpj: '72.506.554/0001-52', valor: 28300, vencimento: '2026-02-08', diasAtraso: 18, empresa: 'Móveis', estabelecimento: 'Tok&Stok JK', situacaoTitulo: 'spc', regraCobranca: 'D+20', atribuido: false },
  { id: 'T4', cliente: 'Panasonic do Brasil', cpfCnpj: '44.026.140/0001-85', valor: 41900, vencimento: '2026-02-15', diasAtraso: 11, empresa: 'Eletrônicos', estabelecimento: 'Panasonic Industrial', situacaoTitulo: 'normal', regraCobranca: 'D+15', atribuido: false },
  { id: 'T5', cliente: 'Leroy Merlin', cpfCnpj: '01.438.784/0001-75', valor: 67200, vencimento: '2026-02-05', diasAtraso: 21, empresa: 'Construção', estabelecimento: 'Leroy Merlin Marginal', situacaoTitulo: 'spc', regraCobranca: 'D+27', atribuido: false },
  { id: 'T6', cliente: 'Telhanorte', cpfCnpj: '60.501.448/0001-06', valor: 19800, vencimento: '2026-02-18', diasAtraso: 8, empresa: 'Construção', estabelecimento: 'Telhanorte Centro', situacaoTitulo: 'normal', regraCobranca: 'D+15', atribuido: false },
  { id: 'T7', cliente: 'Philips', cpfCnpj: '59.748.988/0001-52', valor: 38500, vencimento: '2026-02-07', diasAtraso: 19, empresa: 'Eletrônicos', estabelecimento: 'Philips Brasil', situacaoTitulo: 'normal', regraCobranca: 'D+20', atribuido: false },
  { id: 'T8', cliente: 'Etna', cpfCnpj: '61.100.840/0001-50', valor: 12400, vencimento: '2026-02-20', diasAtraso: 6, empresa: 'Móveis', estabelecimento: 'Etna Loja Centro', situacaoTitulo: 'normal', regraCobranca: 'D+15', atribuido: false },
  { id: 'T9', cliente: 'Dicico', cpfCnpj: '43.283.811/0001-04', valor: 54700, vencimento: '2026-02-03', diasAtraso: 23, empresa: 'Construção', estabelecimento: 'Dicico Vila Olímpia', situacaoTitulo: 'spc', regraCobranca: 'D+27', atribuido: false },
  { id: 'T10', cliente: 'Sony Brasil', cpfCnpj: '04.970.955/0001-04', valor: 73200, vencimento: '2026-02-01', diasAtraso: 25, empresa: 'Eletrônicos', estabelecimento: 'Sony Centro de Distribuição', situacaoTitulo: 'spc', regraCobranca: 'D+27', atribuido: false },
];

// Mock Históricos – regras de negócio e interface do HistoricosInterface (designer)
type StatusCobrancaHist = 'Em Andamento' | 'Pago' | 'Negativado' | 'Juridico' | 'Aguardando';
interface HistoricoTitulo {
  id: string;
  cliente: string;
  cpfCnpj: string;
  valor: number;
  vencimento: string;
  diasAtraso: number;
  empresa: string;
  estabelecimento: string;
  situacaoTitulo: 'normal' | 'spc';
  statusCobranca: StatusCobrancaHist;
  cobrador: string;
  cobradorId: string;
  ultimaAcao: string;
  dataUltimaAcao: string;
  reguaAtual: string;
  tentativasContato: number;
  canalUltimoContato: string;
}
const mockHistoricos: HistoricoTitulo[] = [
  { id: 'H1', cliente: 'Bemol', cpfCnpj: '04.149.079/0001-34', valor: 45000, vencimento: '2026-02-10', diasAtraso: 16, empresa: 'Varejo', estabelecimento: 'Bemol Manaus Shopping', situacaoTitulo: 'normal', statusCobranca: 'Em Andamento', cobrador: 'João Silva', cobradorId: '1', ultimaAcao: 'Ligação realizada - Cliente prometeu pagamento', dataUltimaAcao: '2026-02-26T14:30:00', reguaAtual: 'D+15', tentativasContato: 3, canalUltimoContato: 'Telefone' },
  { id: 'H2', cliente: 'Riachuelo', cpfCnpj: '44.842.651/0001-40', valor: 32500, vencimento: '2026-02-15', diasAtraso: 11, empresa: 'Moda', estabelecimento: 'Riachuelo Shopping Morumbi', situacaoTitulo: 'spc', statusCobranca: 'Negativado', cobrador: 'Maria Santos', cobradorId: '2', ultimaAcao: 'Título negativado no SPC/Serasa', dataUltimaAcao: '2026-02-25T16:00:00', reguaAtual: 'D+48', tentativasContato: 8, canalUltimoContato: 'WhatsApp' },
  { id: 'H3', cliente: 'Magazine Luiza', cpfCnpj: '47.960.950/0001-21', valor: 78900, vencimento: '2026-02-05', diasAtraso: 21, empresa: 'Varejo', estabelecimento: 'Magalu Centro Distribuição', situacaoTitulo: 'spc', statusCobranca: 'Pago', cobrador: 'Pedro Costa', cobradorId: '3', ultimaAcao: 'Pagamento confirmado', dataUltimaAcao: '2026-02-24T10:15:00', reguaAtual: 'Finalizado', tentativasContato: 5, canalUltimoContato: 'Telefone' },
  { id: 'H4', cliente: 'Casas Bahia', cpfCnpj: '59.291.534/0001-43', valor: 52100, vencimento: '2026-02-12', diasAtraso: 14, empresa: 'Varejo', estabelecimento: 'Casas Bahia Matriz SP', situacaoTitulo: 'normal', statusCobranca: 'Em Andamento', cobrador: 'Ana Oliveira', cobradorId: '4', ultimaAcao: 'WhatsApp enviado - Aguardando retorno', dataUltimaAcao: '2026-02-26T11:00:00', reguaAtual: 'D+15', tentativasContato: 2, canalUltimoContato: 'WhatsApp' },
  { id: 'H5', cliente: 'Samsung Eletrônica', cpfCnpj: '00.280.273/0001-37', valor: 52100, vencimento: '2025-12-15', diasAtraso: 73, empresa: 'Eletrônicos', estabelecimento: 'Samsung Centro SP', situacaoTitulo: 'spc', statusCobranca: 'Juridico', cobrador: 'João Silva', cobradorId: '1', ultimaAcao: 'Encaminhado para departamento jurídico', dataUltimaAcao: '2026-02-20T09:00:00', reguaAtual: 'D+90', tentativasContato: 12, canalUltimoContato: 'E-mail' },
  { id: 'H6', cliente: 'LG Electronics', cpfCnpj: '01.166.372/0001-51', valor: 35800, vencimento: '2026-02-10', diasAtraso: 16, empresa: 'Eletrônicos', estabelecimento: 'LG Matriz Brasil', situacaoTitulo: 'spc', statusCobranca: 'Em Andamento', cobrador: 'Maria Santos', cobradorId: '2', ultimaAcao: 'Negociação em andamento - 3 parcelas', dataUltimaAcao: '2026-02-26T15:45:00', reguaAtual: 'D+20', tentativasContato: 4, canalUltimoContato: 'Telefone' },
  { id: 'H7', cliente: 'Tok&Stok', cpfCnpj: '72.506.554/0001-52', valor: 28300, vencimento: '2026-02-08', diasAtraso: 18, empresa: 'Móveis', estabelecimento: 'Tok&Stok JK', situacaoTitulo: 'spc', statusCobranca: 'Aguardando', cobrador: 'Pedro Costa', cobradorId: '3', ultimaAcao: 'Cliente solicitou 48h para retorno', dataUltimaAcao: '2026-02-25T13:20:00', reguaAtual: 'D+20', tentativasContato: 3, canalUltimoContato: 'WhatsApp' },
  { id: 'H8', cliente: 'Panasonic do Brasil', cpfCnpj: '44.026.140/0001-85', valor: 41900, vencimento: '2026-01-20', diasAtraso: 37, empresa: 'Eletrônicos', estabelecimento: 'Panasonic Industrial', situacaoTitulo: 'spc', statusCobranca: 'Negativado', cobrador: 'Ana Oliveira', cobradorId: '4', ultimaAcao: 'Período de hibernação ativo', dataUltimaAcao: '2026-02-26T08:30:00', reguaAtual: 'D+33', tentativasContato: 7, canalUltimoContato: 'WhatsApp' },
  { id: 'H9', cliente: 'Leroy Merlin', cpfCnpj: '01.438.784/0001-75', valor: 67200, vencimento: '2026-02-05', diasAtraso: 21, empresa: 'Construção', estabelecimento: 'Leroy Merlin Marginal', situacaoTitulo: 'spc', statusCobranca: 'Em Andamento', cobrador: 'João Silva', cobradorId: '1', ultimaAcao: 'Aviso pré-Serasa enviado', dataUltimaAcao: '2026-02-26T16:00:00', reguaAtual: 'D+27', tentativasContato: 6, canalUltimoContato: 'Telefone' },
  { id: 'H10', cliente: 'Sony Brasil', cpfCnpj: '04.970.955/0001-04', valor: 73200, vencimento: '2026-01-05', diasAtraso: 52, empresa: 'Eletrônicos', estabelecimento: 'Sony Centro de Distribuição', situacaoTitulo: 'spc', statusCobranca: 'Negativado', cobrador: 'Maria Santos', cobradorId: '2', ultimaAcao: 'Acompanhamento pós-negativação', dataUltimaAcao: '2026-02-26T10:00:00', reguaAtual: 'D+60', tentativasContato: 10, canalUltimoContato: 'E-mail' },
];

const mockLigacoesReativasInicial: LigacaoReativa[] = [
  { id: 'L1', cliente: 'José Silva Comércio LTDA', cpfCnpj: '12.345.678/0001-90', dataLigacao: '2026-02-26T10:30:00', tipoSolicitacao: 'boleto', status: 'pendente', descricao: 'Cliente solicitou segunda via de boleto vencido.' },
  { id: 'L2', cliente: 'Maria Santos', cpfCnpj: '123.456.789-00', dataLigacao: '2026-02-26T09:15:00', tipoSolicitacao: 'spc-serasa', status: 'fila-espera', descricao: 'Cliente questionou sobre negativação no SPC e solicitou prazo para quitação.' },
  { id: 'L3', cliente: 'Supermercado Central', cpfCnpj: '98.765.432/0001-10', dataLigacao: '2026-02-25T16:45:00', tipoSolicitacao: 'negociacao', status: 'resolvido', descricao: 'Negociação realizada com sucesso. Cliente irá pagar em 3 parcelas.' },
];

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 }).format(value);
}

function formatDateBR(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR');
}

function formatDateTimeBR(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

type TabValue = 'cobrancas-semanais' | 'ligacoes-reativas' | 'regua-automatica' | 'atribuir-titulos' | 'historicos';

export function CollectionRulerPanel({ onBack }: CollectionRulerPanelProps) {
  const [titulos] = useState<ReguaTitulo[]>(mockTitulosRegua);
  const [activeTab, setActiveTab] = useState<TabValue>('regua-automatica');
  const [filtroRegra, setFiltroRegra] = useState<string>('todos');
  const [filtroCanal, setFiltroCanal] = useState<string>('todos');
  const [filtroStatus, setFiltroStatus] = useState<string>('todos');
  const [filtroSituacaoTitulo, setFiltroSituacaoTitulo] = useState<string>('todos');
  const [busca, setBusca] = useState('');

  const titulosFiltrados = titulos.filter((titulo) => {
    const matchBusca = !busca.trim() ||
      titulo.cliente.toLowerCase().includes(busca.toLowerCase()) ||
      titulo.cpfCnpj.includes(busca);
    const matchRegra = filtroRegra === 'todos' || titulo.regraAtual === filtroRegra;
    const matchCanal = filtroCanal === 'todos' || titulo.canalEnvio === filtroCanal;
    const matchStatus = filtroStatus === 'todos' || titulo.statusEnvio === filtroStatus;
    const matchSituacaoTitulo = filtroSituacaoTitulo === 'todos' || titulo.situacaoTitulo === filtroSituacaoTitulo;
    return matchBusca && matchRegra && matchCanal && matchStatus && matchSituacaoTitulo;
  });

  const [ligacoesReativas, setLigacoesReativas] = useState<LigacaoReativa[]>(mockLigacoesReativasInicial);
  const [ligacaoSelecionada, setLigacaoSelecionada] = useState<LigacaoReativa | null>(null);
  const [modalLigacaoViewOpen, setModalLigacaoViewOpen] = useState(false);
  const [modalNovaLigacaoOpen, setModalNovaLigacaoOpen] = useState(false);
  const [cobrancaSelecionada, setCobrancaSelecionada] = useState<CobrancaSemanal | null>(null);
  const [modalCobrancaOpen, setModalCobrancaOpen] = useState(false);
  const [cobrancaModalTab, setCobrancaModalTab] = useState<'contato' | 'informacoes'>('contato');
  const [telefoneManual, setTelefoneManual] = useState('');
  const [mostrarAlertaTelefone, setMostrarAlertaTelefone] = useState(false);
  const [exibirMaisDetalhes, setExibirMaisDetalhes] = useState(false);
  const [formCobranca, setFormCobranca] = useState({ telefoneAtualizado: '', tipoCobranca: '', situacao: '', valorRecuperado: '', dataCobranca: '', historico: '', dataPrevisao: '' });
  const [formNovaLigacao, setFormNovaLigacao] = useState({ dataLigacao: '', nomeCliente: '', cpfCnpj: '', email: '', tipoSolicitacao: '', descricao: '' });
  const [resumoModalOpen, setResumoModalOpen] = useState(false);
  const [tipoResumo, setTipoResumo] = useState<'semanais' | 'resgatar' | 'realizadas' | 'pendentes' | null>(null);

  const cobrancasSemanais = mockCobrancasSemanais.length;
  const valorAResgatar = titulos.reduce((s, t) => s + t.valor, 0);
  const cobrancasRealizadas = 12;
  const cobrancasPendentes = titulos.filter((t) => t.statusEnvio === 'Pendente' || t.statusEnvio === 'Erro').length;
  const notificacoesReativas = ligacoesReativas.filter((l) => l.status === 'pendente' || l.status === 'fila-espera').length;

  const handleAbrirNovaLigacao = () => setModalNovaLigacaoOpen(true);
  const handleSalvarNovaLigacao = () => {
    if (!formNovaLigacao.nomeCliente.trim() || !formNovaLigacao.tipoSolicitacao) return;
    const nova: LigacaoReativa = {
      id: `L${Date.now()}`,
      cliente: formNovaLigacao.nomeCliente,
      cpfCnpj: formNovaLigacao.cpfCnpj || undefined,
      dataLigacao: formNovaLigacao.dataLigacao ? new Date(formNovaLigacao.dataLigacao).toISOString() : new Date().toISOString(),
      tipoSolicitacao: formNovaLigacao.tipoSolicitacao,
      status: 'pendente',
      descricao: formNovaLigacao.descricao || 'Sem descrição.',
    };
    setLigacoesReativas((prev) => [nova, ...prev]);
    setFormNovaLigacao({ dataLigacao: '', nomeCliente: '', cpfCnpj: '', email: '', tipoSolicitacao: '', descricao: '' });
    setModalNovaLigacaoOpen(false);
  };
  const handleColocarNaFila = (id: string) => {
    setLigacoesReativas((prev) => prev.map((l) => (l.id === id ? { ...l, status: 'fila-espera' as StatusReativa } : l)));
    setModalLigacaoViewOpen(false);
    setLigacaoSelecionada(null);
  };
  const handleRetornarOuAtenderLigacao = (id: string) => {
    setLigacoesReativas((prev) => prev.map((l) => (l.id === id ? { ...l, status: 'atendido' as StatusReativa } : l)));
    setModalLigacaoViewOpen(false);
    setLigacaoSelecionada(null);
  };
  const openModalCobranca = (c: CobrancaSemanal) => {
    setCobrancaSelecionada(c);
    setModalCobrancaOpen(true);
    setCobrancaModalTab('contato');
    setTelefoneManual('');
    setMostrarAlertaTelefone(false);
    setExibirMaisDetalhes(false);
    setFormCobranca({ telefoneAtualizado: '', tipoCobranca: '', situacao: '', valorRecuperado: '', dataCobranca: '', historico: '', dataPrevisao: '' });
  };
  const handleSalvarInformacoesCobranca = () => {
    setModalCobrancaOpen(false);
    setCobrancaSelecionada(null);
  };

  // Históricos – filtros e regras de negócio (HistoricosInterface)
  const [historicos] = useState<HistoricoTitulo[]>(mockHistoricos);
  const [buscaHist, setBuscaHist] = useState('');
  const [filtroStatusHist, setFiltroStatusHist] = useState<string>('todos');
  const [filtroCobradorHist, setFiltroCobradorHist] = useState<string>('todos');
  const [filtroSituacaoHist, setFiltroSituacaoHist] = useState<string>('todos');
  const [filtroReguaHist, setFiltroReguaHist] = useState<string>('todos');
  const [filtroValorHist, setFiltroValorHist] = useState<string>('todos');
  const [dataInicioHist, setDataInicioHist] = useState('');
  const [dataFimHist, setDataFimHist] = useState('');

  const historicosFiltrados = historicos.filter((historico) => {
    const matchBusca = !buscaHist.trim() ||
      historico.cliente.toLowerCase().includes(buscaHist.toLowerCase()) ||
      historico.cpfCnpj.includes(buscaHist);
    const matchStatus = filtroStatusHist === 'todos' || historico.statusCobranca === filtroStatusHist;
    const matchCobrador = filtroCobradorHist === 'todos' || historico.cobrador === filtroCobradorHist;
    const matchSituacao = filtroSituacaoHist === 'todos' || historico.situacaoTitulo === filtroSituacaoHist;
    const matchRegua = filtroReguaHist === 'todos' || historico.reguaAtual === filtroReguaHist;
    let matchValor = true;
    if (filtroValorHist === 'acima20k') matchValor = historico.valor >= 20000;
    else if (filtroValorHist === 'abaixo20k') matchValor = historico.valor < 20000;
    let matchData = true;
    const dataAcao = new Date(historico.dataUltimaAcao);
    if (dataInicioHist) {
      const inicio = new Date(dataInicioHist);
      inicio.setHours(0, 0, 0, 0);
      matchData = matchData && dataAcao >= inicio;
    }
    if (dataFimHist) {
      const fim = new Date(dataFimHist);
      fim.setHours(23, 59, 59, 999);
      matchData = matchData && dataAcao <= fim;
    }
    return matchBusca && matchStatus && matchCobrador && matchSituacao && matchRegua && matchValor && matchData;
  });

  const cobradoresHist = Array.from(new Set(historicos.map((h) => h.cobrador)));

  const getStatusColorHist = (status: string) => {
    const colors: Record<string, string> = {
      'Em Andamento': 'bg-blue-100 text-blue-800 border-blue-200',
      'Pago': 'bg-green-100 text-green-800 border-green-200',
      'Negativado': 'bg-red-100 text-red-800 border-red-200',
      'Juridico': 'bg-purple-100 text-purple-800 border-purple-200',
      'Aguardando': 'bg-yellow-100 text-yellow-800 border-yellow-200',
    };
    return colors[status] || 'bg-[#F9FAFB] text-[#6B7280] border-[#E5E5E5]';
  };

  const handleLimparFiltrosHist = () => {
    setBuscaHist('');
    setFiltroStatusHist('todos');
    setFiltroCobradorHist('todos');
    setFiltroSituacaoHist('todos');
    setFiltroReguaHist('todos');
    setFiltroValorHist('todos');
    setDataInicioHist('');
    setDataFimHist('');
  };

  // Atribuir Títulos – segunda tela (cobrador selecionado + títulos em lote)
  const [cobradorSelecionado, setCobradorSelecionado] = useState<CobradorCard | null>(null);
  const [titulosAtribuir, setTitulosAtribuir] = useState<TituloAtribuir[]>(mockTitulosDisponiveis);
  const [titulosSelecionados, setTitulosSelecionados] = useState<string[]>([]);
  const [buscaAtrib, setBuscaAtrib] = useState('');
  const [filtroValorAtrib, setFiltroValorAtrib] = useState<string>('todos');
  const [filtroSituacaoAtrib, setFiltroSituacaoAtrib] = useState<string>('todos');
  const [filtroRegraAtrib, setFiltroRegraAtrib] = useState<string>('todos');

  const titulosDisponiveisAtrib = titulosAtribuir.filter((t) => !t.atribuido);
  const titulosFiltradosAtrib = titulosDisponiveisAtrib.filter((titulo) => {
    const matchBusca = !buscaAtrib.trim() || titulo.cliente.toLowerCase().includes(buscaAtrib.toLowerCase()) || titulo.cpfCnpj.includes(buscaAtrib);
    let matchValor = true;
    if (filtroValorAtrib === 'acima20k') matchValor = titulo.valor >= 20000;
    else if (filtroValorAtrib === 'abaixo20k') matchValor = titulo.valor < 20000;
    const matchSituacao = filtroSituacaoAtrib === 'todos' || titulo.situacaoTitulo === filtroSituacaoAtrib;
    const matchRegra = filtroRegraAtrib === 'todos' || titulo.regraCobranca === filtroRegraAtrib;
    return matchBusca && matchValor && matchSituacao && matchRegra;
  });

  const handleToggleTituloAtrib = (tituloId: string) => {
    setTitulosSelecionados((prev) => (prev.includes(tituloId) ? prev.filter((id) => id !== tituloId) : [...prev, tituloId]));
  };
  const handleToggleTodosAtrib = () => {
    if (titulosSelecionados.length === titulosFiltradosAtrib.length) setTitulosSelecionados([]);
    else setTitulosSelecionados(titulosFiltradosAtrib.map((t) => t.id));
  };
  const handleAtribuirTitulos = () => {
    if (!cobradorSelecionado || titulosSelecionados.length === 0) return;
    setTitulosAtribuir((prev) =>
      prev.map((t) => (titulosSelecionados.includes(t.id) ? { ...t, atribuido: true, cobradorId: cobradorSelecionado.id } : t))
    );
    setTitulosSelecionados([]);
  };
  const handleVoltarCobrador = () => {
    setCobradorSelecionado(null);
    setTitulosSelecionados([]);
  };
  const handleLimparFiltrosAtrib = () => {
    setBuscaAtrib('');
    setFiltroValorAtrib('todos');
    setFiltroSituacaoAtrib('todos');
    setFiltroRegraAtrib('todos');
  };

  const getRegraColor = (regra: string) => {
    const colors: Record<string, string> = {
      'D-7': 'bg-blue-100 text-blue-800 border-blue-200',
      'D-3': 'bg-cyan-100 text-cyan-800 border-cyan-200',
      'D-0': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'D+1': 'bg-orange-100 text-orange-800 border-orange-200',
      'D+5': 'bg-red-100 text-red-800 border-red-200',
      'D+10': 'bg-purple-100 text-purple-800 border-purple-200',
    };
    return colors[regra] || 'bg-[#F9FAFB] text-[#6B7280] border-[#E5E5E5]';
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      Enviado: 'bg-green-100 text-green-800 border-green-200',
      Pendente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      Erro: 'bg-red-100 text-red-800 border-red-200',
    };
    return colors[status] || 'bg-[#F9FAFB] text-[#6B7280] border-[#E5E5E5]';
  };

  const handleClearFilters = () => {
    setBusca('');
    setFiltroRegra('todos');
    setFiltroCanal('todos');
    setFiltroStatus('todos');
    setFiltroSituacaoTitulo('todos');
  };

  return (
    <div className={`min-h-screen ${palette.bg} p-4 sm:p-6 lg:p-8`}>
      {/* Cabeçalho – igual Fila do Cobrador */}
      <div className="mb-6 flex items-center gap-4">
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg p-2 transition-colors hover:bg-white/80"
          aria-label="Voltar"
        >
          <ArrowLeft className="h-6 w-6 text-[#000000]" />
        </button>
        <div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#000000]">Régua de Cobrança</h2>
          <p className="mt-1 text-sm text-[#6B7280]">Resumo, réguas automáticas e gestão de títulos</p>
        </div>
      </div>

      {/* Summary Cards – 4 cards clicáveis abrem ResumoModal (designer) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-6 sm:mb-8">
        <button type="button" onClick={() => { setTipoResumo('semanais'); setResumoModalOpen(true); }} className={`${palette.card} shadow-sm hover:shadow-md transition-all cursor-pointer hover:scale-[1.02] text-left rounded-lg p-4 sm:p-6`}>
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="rounded-lg bg-[#000000] p-2 sm:p-3">
              <FileText className="size-4 sm:size-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-xs sm:text-sm ${palette.muted}`}>Cobranças Semanais</p>
              <p className="text-xl sm:text-2xl lg:text-3xl font-semibold text-[#000000] mt-1">{cobrancasSemanais}</p>
            </div>
          </div>
        </button>
        <button type="button" onClick={() => { setTipoResumo('resgatar'); setResumoModalOpen(true); }} className={`${palette.card} shadow-sm hover:shadow-md transition-all cursor-pointer hover:scale-[1.02] text-left rounded-lg p-4 sm:p-6`}>
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="rounded-lg bg-[#000000] p-2 sm:p-3">
              <TrendingUp className="size-4 sm:size-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-xs sm:text-sm ${palette.muted}`}>Valor a Resgatar</p>
              <p className="text-xl sm:text-2xl font-semibold text-[#000000] mt-1 truncate">{formatCurrency(valorAResgatar)}</p>
            </div>
          </div>
        </button>
        <button type="button" onClick={() => { setTipoResumo('realizadas'); setResumoModalOpen(true); }} className={`${palette.card} shadow-sm hover:shadow-md transition-all cursor-pointer hover:scale-[1.02] text-left rounded-lg p-4 sm:p-6`}>
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="rounded-lg bg-[#000000] p-2 sm:p-3">
              <CheckCircle className="size-4 sm:size-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-xs sm:text-sm ${palette.muted}`}>Cobranças Realizadas</p>
              <p className="text-xl sm:text-2xl lg:text-3xl font-semibold text-green-600 mt-1">{cobrancasRealizadas}</p>
            </div>
          </div>
        </button>
        <button type="button" onClick={() => { setTipoResumo('pendentes'); setResumoModalOpen(true); }} className={`${palette.card} shadow-sm hover:shadow-md transition-all cursor-pointer hover:scale-[1.02] text-left rounded-lg p-4 sm:p-6`}>
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="rounded-lg bg-[#000000] p-2 sm:p-3">
              <AlertCircle className="size-4 sm:size-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-xs sm:text-sm ${palette.muted}`}>Cobranças Pendentes</p>
              <p className="text-xl sm:text-2xl lg:text-3xl font-semibold text-red-600 mt-1">{cobrancasPendentes}</p>
            </div>
          </div>
        </button>
      </div>

      {/* Tabs – 5 abas como na imagem (designer) */}
      <div className={`${palette.card} rounded-lg p-1 shadow-sm w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1 mb-4`}>
        <button
          type="button"
          onClick={() => setActiveTab('cobrancas-semanais')}
          className={`flex items-center justify-center gap-1 sm:gap-2 py-2.5 px-3 rounded-md text-xs sm:text-sm font-medium transition-colors ${
            activeTab === 'cobrancas-semanais' ? palette.tabActive : 'text-[#6B7280] hover:bg-[#F3F4F6]'
          }`}
        >
          <FileText className="size-3 sm:size-4" />
          <span className="hidden sm:inline">Cobranças Semanais</span>
          <span className="sm:hidden">Cobranças</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('ligacoes-reativas')}
          className={`flex items-center justify-center gap-1 sm:gap-2 py-2.5 px-3 rounded-md text-xs sm:text-sm font-medium transition-colors relative ${
            activeTab === 'ligacoes-reativas' ? palette.tabActive : 'text-[#6B7280] hover:bg-[#F3F4F6]'
          }`}
        >
          <Bell className="size-3 sm:size-4" />
          <span className="hidden sm:inline">Ligações Reativas</span>
          <span className="sm:hidden">Ligações</span>
          {notificacoesReativas > 0 && (
            <span className="ml-1 bg-red-600 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center">
              {notificacoesReativas}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('regua-automatica')}
          className={`flex items-center justify-center gap-1 sm:gap-2 py-2.5 px-3 rounded-md text-xs sm:text-sm font-medium transition-colors ${
            activeTab === 'regua-automatica' ? palette.tabActive : 'text-[#6B7280] hover:bg-[#F3F4F6]'
          }`}
        >
          <Clock className="size-3 sm:size-4" />
          <span className="hidden sm:inline">Régua Automática</span>
          <span className="sm:hidden">Régua</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('atribuir-titulos')}
          className={`flex items-center justify-center gap-1 sm:gap-2 py-2.5 px-3 rounded-md text-xs sm:text-sm font-medium transition-colors ${
            activeTab === 'atribuir-titulos' ? palette.tabActive : 'text-[#6B7280] hover:bg-[#F3F4F6]'
          }`}
        >
          <UserPlus className="size-3 sm:size-4" />
          <span className="hidden sm:inline">Atribuir Títulos</span>
          <span className="sm:hidden">Atribuir</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('historicos')}
          className={`flex items-center justify-center gap-1 sm:gap-2 py-2.5 px-3 rounded-md text-xs sm:text-sm font-medium transition-colors ${
            activeTab === 'historicos' ? palette.tabActive : 'text-[#6B7280] hover:bg-[#F3F4F6]'
          }`}
        >
          <History className="size-3 sm:size-4" />
          <span className="hidden sm:inline">Históricos</span>
          <span className="sm:hidden">Histórico</span>
        </button>
      </div>

      {/* Conteúdo: Cobranças Semanais – lista em cards (designer CobrancasList) */}
      {activeTab === 'cobrancas-semanais' && (
        <div className={`${palette.card} rounded-lg p-4 sm:p-6 shadow-sm`}>
          <div className="mb-4 pb-3 border-b border-[#E5E5E5] bg-gradient-to-r from-[#F9FAFB] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4">
            <h2 className="text-lg sm:text-xl font-semibold text-[#000000]">Títulos para Cobrança</h2>
            <p className="text-xs sm:text-sm text-[#6B7280] mt-1">Lista de clientes atribuídos para cobrança esta semana</p>
          </div>
          <div className="space-y-3">
            {mockCobrancasSemanais.map((c) => (
              <div
                key={c.id}
                role="button"
                tabIndex={0}
                onClick={() => openModalCobranca(c)}
                onKeyDown={(e) => e.key === 'Enter' && openModalCobranca(c)}
                className="border border-[#E5E5E5] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                  <div className="rounded-lg bg-[#F3F4F6] p-2.5 flex-shrink-0">
                    <FileText className="size-5 text-[#6B7280]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-[#000000]">{c.cliente}</h3>
                    <span className="inline-flex mt-1 rounded-full bg-[#F3F4F6] px-2 py-0.5 text-xs text-[#6B7280]">{c.empresa}</span>
                    <p className="text-sm text-[#6B7280] mt-1">
                      Vencimento: {formatDateBR(c.vencimento)}
                      <span className="text-red-600 font-medium ml-1">• {c.diasAtraso} dias em atraso</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="font-semibold text-[#000000]">{formatCurrency(c.valor)}</span>
                  <div className="flex gap-2">
                    <button type="button" className="p-2 rounded-lg border border-[#E5E5E5] hover:bg-[#F9FAFB]" aria-label="Ligar" onClick={(e) => { e.stopPropagation(); openModalCobranca(c); }}>
                      <Phone className="size-4 text-[#6B7280]" />
                    </button>
                    <button type="button" className="p-2 rounded-lg border border-[#E5E5E5] hover:bg-[#F9FAFB]" aria-label="Mensagem" onClick={(e) => { e.stopPropagation(); openModalCobranca(c); }}>
                      <MessageSquare className="size-4 text-[#6B7280]" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Conteúdo: Ligações Reativas – lista em cards (designer LigacoesReativasList) */}
      {activeTab === 'ligacoes-reativas' && (
        <div className={`${palette.card} rounded-lg p-4 sm:p-6 shadow-sm`}>
          <div className="mb-4 pb-3 border-b border-[#E5E5E5] bg-gradient-to-r from-[#F9FAFB] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-[#000000]">Ligações Reativas</h2>
              <p className="text-xs sm:text-sm text-[#6B7280] mt-1">Clientes que entraram em contato solicitando atendimento</p>
            </div>
            <Button className="bg-[#000000] hover:bg-[#3F3F40] text-white flex-shrink-0" onClick={handleAbrirNovaLigacao}>
              <Bell className="size-4 mr-2" />
              Simular Nova Ligação
            </Button>
          </div>
          <div className="space-y-3">
            {ligacoesReativas.map((ligacao) => (
              <div
                key={ligacao.id}
                role="button"
                tabIndex={0}
                onClick={() => { setLigacaoSelecionada(ligacao); setModalLigacaoViewOpen(true); }}
                onKeyDown={(e) => e.key === 'Enter' && (setLigacaoSelecionada(ligacao), setModalLigacaoViewOpen(true))}
                className="border border-[#E5E5E5] rounded-lg p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="rounded-lg bg-[#D1D5DB] p-2 flex-shrink-0">
                    <Phone className="size-4 text-[#000000]" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1">
                      <h3 className="font-semibold text-[#000000]">{ligacao.cliente}</h3>
                      {ligacao.cpfCnpj && <span className="text-xs text-[#6B7280]">• {ligacao.cpfCnpj}</span>}
                    </div>
                    <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
                      {new Date(ligacao.dataLigacao).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      {' • '}{tipoSolicitacaoMap[ligacao.tipoSolicitacao] || ligacao.tipoSolicitacao}
                    </p>
                    <p className="text-sm text-[#6B7280] mt-2 line-clamp-2">{ligacao.descricao}</p>
                  </div>
                </div>
                <span className={`self-start lg:self-center inline-flex items-center rounded-md border px-2 py-1 text-xs font-medium ${statusReativaMap[ligacao.status]?.color || 'bg-[#F9FAFB] text-[#6B7280]'}`}>
                  {statusReativaMap[ligacao.status]?.label || ligacao.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Conteúdo: Régua Automática – interface completa do designer */}
      {activeTab === 'regua-automatica' && (
        <div className={`${palette.card} rounded-lg p-4 sm:p-6 shadow-sm`}>
          <div className="mb-4 pb-3 border-b border-[#E5E5E5] bg-gradient-to-r from-[#F9FAFB] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4 shadow-sm">
            <h2 className="text-lg sm:text-xl font-semibold text-[#000000]">Régua Automática de Cobrança</h2>
            <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
              Visualização de títulos em cobrança automática (D-7 até D+10) via Marketing Cloud
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[#6B7280]" />
              <input
                type="text"
                placeholder="Buscar cliente..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-[#E5E5E5] focus:ring-2 focus:ring-[#000000] focus:border-transparent text-sm bg-white"
              />
            </div>
            <select
              value={filtroRegra}
              onChange={(e) => setFiltroRegra(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm focus:ring-2 focus:ring-[#000000] focus:border-transparent text-[#000000]"
            >
              <option value="todos">Todas as Réguas</option>
              {(['D-7', 'D-3', 'D-0', 'D+1', 'D+5', 'D+10'] as const).map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <select
              value={filtroCanal}
              onChange={(e) => setFiltroCanal(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm focus:ring-2 focus:ring-[#000000] focus:border-transparent text-[#000000]"
            >
              <option value="todos">Todos os Canais</option>
              <option value="Email">Email</option>
              <option value="WhatsApp">WhatsApp</option>
            </select>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm focus:ring-2 focus:ring-[#000000] focus:border-transparent text-[#000000]"
            >
              <option value="todos">Todos os Status</option>
              <option value="Enviado">Enviado</option>
              <option value="Pendente">Pendente</option>
              <option value="Erro">Erro</option>
            </select>
            <select
              value={filtroSituacaoTitulo}
              onChange={(e) => setFiltroSituacaoTitulo(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm focus:ring-2 focus:ring-[#000000] focus:border-transparent text-[#000000]"
            >
              <option value="todos">Situação Título</option>
              <option value="normal">Normal</option>
              <option value="spc">SPC / Negativado</option>
            </select>
            <Button variant="outline" className="w-full border-[#E5E5E5] text-[#6B7280]" onClick={handleClearFilters}>
              <Filter className="size-4 mr-2" />
              Limpar Filtros
            </Button>
          </div>

          <div className="space-y-3">
            {titulosFiltrados.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-[#6B7280]">Nenhum título encontrado com os filtros aplicados</p>
              </div>
            ) : (
              titulosFiltrados.map((titulo) => (
                <div key={titulo.id} className="border border-[#E5E5E5] rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-[#000000]">{titulo.cliente}</h3>
                      <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${getRegraColor(titulo.regraAtual)}`}>
                        {titulo.regraAtual}
                      </span>
                      <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${getStatusColor(titulo.statusEnvio)}`}>
                        {titulo.statusEnvio}
                      </span>
                      {titulo.situacaoTitulo === 'spc' && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-800">
                          <AlertTriangle className="size-3" />
                          SPC
                        </span>
                      )}
                      {titulo.canalEnvio === 'WhatsApp' ? (
                        <div className="flex items-center gap-1 text-xs text-green-600">
                          <MessageCircle className="size-3" />
                          WhatsApp
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-xs text-blue-600">
                          <Mail className="size-3" />
                          Email
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-sm">
                      <div><span className="text-[#6B7280]">CPF/CNPJ: </span><span className="text-[#000000] font-medium">{titulo.cpfCnpj}</span></div>
                      <div><span className="text-[#6B7280]">Valor: </span><span className="text-[#000000] font-semibold">{formatCurrency(titulo.valor)}</span></div>
                      <div><span className="text-[#6B7280]">Vencimento: </span><span className="text-[#000000]">{formatDateBR(titulo.vencimento)}</span></div>
                      <div><span className="text-[#6B7280]">Último Envio: </span><span className="text-[#000000]">{formatDateTimeBR(titulo.dataUltimoEnvio)}</span></div>
                    </div>
                    <div className="text-xs text-[#6B7280]">
                      <span className="font-medium">{titulo.estabelecimento}</span> • {titulo.empresa}
                    </div>
                    <div className="flex items-start gap-2 bg-[#F9FAFB] p-2 rounded border border-[#E5E5E5]">
                      <Info className="size-4 text-[#6B7280] mt-0.5 flex-shrink-0" />
                      <div className="text-xs">
                        <p className="font-medium text-[#000000]">{regrasInfo[titulo.regraAtual].nome}</p>
                        <p className="text-[#6B7280]">{regrasInfo[titulo.regraAtual].descricao}</p>
                        <p className="text-[#6B7280] mt-1">
                          <strong>Critério de Canal:</strong>{' '}
                          {titulo.valor >= 20000 ? 'Valor ≥ R$ 20.000 → WhatsApp' : 'Valor < R$ 20.000 → Email'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-[#E5E5E5]">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div className="bg-[#F9FAFB] rounded-lg p-3">
                <p className="text-2xl font-bold text-[#000000]">{titulosFiltrados.length}</p>
                <p className="text-xs text-[#6B7280]">Títulos Total</p>
              </div>
              <div className="bg-[#F9FAFB] rounded-lg p-3">
                <p className="text-2xl font-bold text-green-600">{titulosFiltrados.filter((t) => t.statusEnvio === 'Enviado').length}</p>
                <p className="text-xs text-[#6B7280]">Enviados</p>
              </div>
              <div className="bg-[#F9FAFB] rounded-lg p-3">
                <p className="text-2xl font-bold text-[#000000]">{formatCurrency(titulosFiltrados.reduce((sum, t) => sum + t.valor, 0))}</p>
                <p className="text-xs text-[#6B7280]">Valor Total</p>
              </div>
              <div className="bg-[#F9FAFB] rounded-lg p-3">
                <p className="text-2xl font-bold text-blue-600">{titulosFiltrados.filter((t) => t.canalEnvio === 'WhatsApp').length}</p>
                <p className="text-xs text-[#6B7280]">Via WhatsApp</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo: Atribuir Títulos – duas telas (designer AtribuirTitulosInterface) */}
      {activeTab === 'atribuir-titulos' && (
        <div className={`${palette.card} rounded-lg p-4 sm:p-6 shadow-sm`}>
          {!cobradorSelecionado ? (
            <>
              <div className="mb-4 pb-3 border-b border-[#E5E5E5] bg-gradient-to-r from-[#F9FAFB] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4">
                <h2 className="text-lg sm:text-xl font-semibold text-[#000000]">Atribuir Títulos aos Cobradores</h2>
                <p className="text-xs sm:text-sm text-[#6B7280] mt-1">Selecione um cobrador para atribuir títulos em lote</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {mockCobradores.map((cob) => (
                  <div
                    key={cob.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setCobradorSelecionado(cob)}
                    onKeyDown={(e) => e.key === 'Enter' && setCobradorSelecionado(cob)}
                    className="border border-[#E5E5E5] rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="size-12 rounded-full bg-[#D1D5DB] flex items-center justify-center flex-shrink-0">
                        <User className="size-6 text-[#6B7280]" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-[#000000]">{cob.nome}</h3>
                        <p className="text-xs text-[#6B7280]">Cobrador {cob.nivel}</p>
                      </div>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-[#6B7280]">Cobranças Ativas:</span>
                        <span className="font-semibold text-[#000000]">{cob.cobrancasAtivas}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6B7280]">Taxa Sucesso:</span>
                        <span className="font-semibold text-green-600">{cob.taxaSucesso}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6B7280]">Recuperado:</span>
                        <span className="font-semibold text-[#000000]">{formatCurrency(cob.valorRecuperado)}</span>
                      </div>
                    </div>
                    <Button className="w-full mt-3 bg-[#000000] hover:bg-[#3F3F40] text-white" size="sm" onClick={(e) => { e.stopPropagation(); setCobradorSelecionado(cob); }}>
                      Atribuir Títulos
                    </Button>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="mb-4 pb-3 border-b border-[#E5E5E5] bg-gradient-to-r from-[#F9FAFB] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h2 className="text-lg sm:text-xl font-semibold text-[#000000]">Atribuir Títulos para {cobradorSelecionado.nome}</h2>
                    <p className="text-xs sm:text-sm text-[#6B7280] mt-1">Selecione os títulos em lote para atribuição</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleVoltarCobrador} className="border-[#E5E5E5] text-[#6B7280]">
                    <ArrowLeft className="size-4 mr-2" />
                    Voltar
                  </Button>
                </div>
              </div>

              {/* Filtros */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[#6B7280]" />
                  <input
                    type="text"
                    placeholder="Buscar cliente..."
                    value={buscaAtrib}
                    onChange={(e) => setBuscaAtrib(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 rounded-lg border border-[#E5E5E5] focus:ring-2 focus:ring-[#000000] focus:border-transparent text-sm bg-white"
                  />
                </div>
                <select value={filtroValorAtrib} onChange={(e) => setFiltroValorAtrib(e.target.value)} className="px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm focus:ring-2 focus:ring-[#000000] text-[#000000]">
                  <option value="todos">Todos os Valores</option>
                  <option value="acima20k">Acima de R$ 20.000</option>
                  <option value="abaixo20k">Abaixo de R$ 20.000</option>
                </select>
                <select value={filtroSituacaoAtrib} onChange={(e) => setFiltroSituacaoAtrib(e.target.value)} className="px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm focus:ring-2 focus:ring-[#000000] text-[#000000]">
                  <option value="todos">Todas as Situações</option>
                  <option value="normal">Normal</option>
                  <option value="spc">SPC</option>
                </select>
                <select value={filtroRegraAtrib} onChange={(e) => setFiltroRegraAtrib(e.target.value)} className="px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm focus:ring-2 focus:ring-[#000000] text-[#000000]">
                  <option value="todos">Todas as Réguas</option>
                  <option value="D+15">D+15</option>
                  <option value="D+20">D+20</option>
                  <option value="D+27">D+27</option>
                </select>
                <Button variant="outline" className="border-[#E5E5E5] text-[#6B7280]" onClick={handleLimparFiltrosAtrib}>
                  <Filter className="size-4 mr-2" />
                  Limpar Filtros
                </Button>
              </div>

              {/* Ações em lote */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4 p-3 bg-[#F9FAFB] rounded-lg border border-[#E5E5E5]">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="select-all-atrib"
                    checked={titulosFiltradosAtrib.length > 0 && titulosSelecionados.length === titulosFiltradosAtrib.length}
                    onChange={handleToggleTodosAtrib}
                    className="rounded border-[#E5E5E5] text-[#000000] focus:ring-[#000000]"
                  />
                  <label htmlFor="select-all-atrib" className="text-sm font-medium text-[#000000] cursor-pointer">
                    Selecionar Todos ({titulosFiltradosAtrib.length})
                  </label>
                  {titulosSelecionados.length > 0 && (
                    <span className="inline-flex items-center rounded-md bg-[#000000] px-2 py-0.5 text-xs font-medium text-white">
                      {titulosSelecionados.length} selecionado(s)
                    </span>
                  )}
                </div>
                <Button
                  onClick={handleAtribuirTitulos}
                  disabled={titulosSelecionados.length === 0}
                  className="bg-[#000000] hover:bg-[#3F3F40] text-white"
                  size="sm"
                >
                  <Check className="size-4 mr-2" />
                  Atribuir Títulos ({titulosSelecionados.length})
                </Button>
              </div>

              {/* Lista de títulos */}
              <div className="space-y-3">
                {titulosFiltradosAtrib.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-[#6B7280]">Nenhum título disponível para atribuição</p>
                  </div>
                ) : (
                  titulosFiltradosAtrib.map((titulo) => (
                    <div
                      key={titulo.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleToggleTituloAtrib(titulo.id)}
                      onKeyDown={(e) => e.key === 'Enter' && handleToggleTituloAtrib(titulo.id)}
                      className={`border rounded-lg p-4 transition-all cursor-pointer ${
                        titulosSelecionados.includes(titulo.id) ? 'border-[#000000] bg-[#F9FAFB] shadow-md' : 'border-[#E5E5E5] hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={titulosSelecionados.includes(titulo.id)}
                          onChange={() => handleToggleTituloAtrib(titulo.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-1 rounded border-[#E5E5E5] text-[#000000] focus:ring-[#000000]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-2">
                            <h3 className="font-semibold text-[#000000]">{titulo.cliente}</h3>
                            <span className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${titulo.situacaoTitulo === 'spc' ? 'bg-red-100 text-red-800 border-red-200' : 'bg-green-100 text-green-800 border-green-200'}`}>
                              {titulo.situacaoTitulo === 'spc' ? 'SPC' : 'Normal'}
                            </span>
                            <span className="inline-flex rounded-md border px-2 py-0.5 text-xs font-medium bg-purple-100 text-purple-800 border-purple-200">
                              {titulo.regraCobranca}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-sm">
                            <div><span className="text-[#6B7280]">CPF/CNPJ: </span><span className="text-[#000000] font-medium">{titulo.cpfCnpj}</span></div>
                            <div><span className="text-[#6B7280]">Valor: </span><span className="text-[#000000] font-semibold">{formatCurrency(titulo.valor)}</span></div>
                            <div><span className="text-[#6B7280]">Dias Atraso: </span><span className="text-red-600 font-semibold">{titulo.diasAtraso} dias</span></div>
                            <div><span className="text-[#6B7280]">Vencimento: </span><span className="text-[#000000]">{formatDateBR(titulo.vencimento)}</span></div>
                          </div>
                          <div className="text-xs text-[#6B7280] mt-2">
                            <span className="font-medium">{titulo.estabelecimento}</span> • {titulo.empresa}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Resumo */}
              <div className="mt-6 pt-4 border-t border-[#E5E5E5]">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                  <div className="bg-[#F9FAFB] rounded-lg p-3">
                    <p className="text-2xl font-bold text-[#000000]">{titulosDisponiveisAtrib.length}</p>
                    <p className="text-xs text-[#6B7280]">Disponíveis</p>
                  </div>
                  <div className="bg-[#F9FAFB] rounded-lg p-3">
                    <p className="text-2xl font-bold text-blue-600">{titulosSelecionados.length}</p>
                    <p className="text-xs text-[#6B7280]">Selecionados</p>
                  </div>
                  <div className="bg-[#F9FAFB] rounded-lg p-3">
                    <p className="text-2xl font-bold text-[#000000]">
                      {formatCurrency(titulosFiltradosAtrib.filter((t) => titulosSelecionados.includes(t.id)).reduce((sum, t) => sum + t.valor, 0))}
                    </p>
                    <p className="text-xs text-[#6B7280]">Valor Selecionado</p>
                  </div>
                  <div className="bg-[#F9FAFB] rounded-lg p-3">
                    <p className="text-2xl font-bold text-green-600">{titulosAtribuir.filter((t) => t.atribuido).length}</p>
                    <p className="text-xs text-[#6B7280]">Já Atribuídos</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Conteúdo: Históricos – regras de negócio e interface (HistoricosInterface) */}
      {activeTab === 'historicos' && (
        <div className={`${palette.card} rounded-lg p-4 sm:p-6 shadow-sm`}>
          <div className="mb-4 pb-3 border-b border-[#E5E5E5] bg-gradient-to-r from-[#F9FAFB] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4">
            <h2 className="text-lg sm:text-xl font-semibold text-[#000000]">Histórico de Cobranças</h2>
            <p className="text-xs sm:text-sm text-[#6B7280] mt-1">Visualize todos os títulos e histórico de ações de cada cobrador</p>
          </div>

          {/* Filtros */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 mb-4">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[#6B7280]" />
              <input
                type="text"
                placeholder="Buscar cliente ou CPF/CNPJ..."
                value={buscaHist}
                onChange={(e) => setBuscaHist(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-[#E5E5E5] focus:ring-2 focus:ring-[#000000] focus:border-transparent text-sm bg-white"
              />
            </div>
            <select value={filtroStatusHist} onChange={(e) => setFiltroStatusHist(e.target.value)} className="px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm focus:ring-2 focus:ring-[#000000] text-[#000000]">
              <option value="todos">Todos os Status</option>
              <option value="Em Andamento">Em Andamento</option>
              <option value="Pago">Pago</option>
              <option value="Negativado">Negativado</option>
              <option value="Juridico">Jurídico</option>
              <option value="Aguardando">Aguardando</option>
            </select>
            <select value={filtroCobradorHist} onChange={(e) => setFiltroCobradorHist(e.target.value)} className="px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm focus:ring-2 focus:ring-[#000000] text-[#000000]">
              <option value="todos">Todos os Cobradores</option>
              {cobradoresHist.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select value={filtroSituacaoHist} onChange={(e) => setFiltroSituacaoHist(e.target.value)} className="px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm focus:ring-2 focus:ring-[#000000] text-[#000000]">
              <option value="todos">Todas as Situações</option>
              <option value="normal">Normal</option>
              <option value="spc">SPC</option>
            </select>
            <Button variant="outline" className="border-[#E5E5E5] text-[#6B7280]" onClick={handleLimparFiltrosHist}>
              <Filter className="size-4 mr-2" />
              Limpar
            </Button>
          </div>

          {/* Filtros adicionais: Régua e Valor */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <select value={filtroReguaHist} onChange={(e) => setFiltroReguaHist(e.target.value)} className="px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm focus:ring-2 focus:ring-[#000000] text-[#000000]">
              <option value="todos">Todas as Réguas</option>
              <option value="D+15">D+15</option>
              <option value="D+20">D+20</option>
              <option value="D+27">D+27</option>
              <option value="D+33">D+33</option>
              <option value="D+48">D+48</option>
              <option value="D+60">D+60</option>
              <option value="D+90">D+90</option>
              <option value="Finalizado">Finalizado</option>
            </select>
            <select value={filtroValorHist} onChange={(e) => setFiltroValorHist(e.target.value)} className="px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm focus:ring-2 focus:ring-[#000000] text-[#000000]">
              <option value="todos">Todos os Valores</option>
              <option value="acima20k">Acima de R$ 20.000</option>
              <option value="abaixo20k">Abaixo de R$ 20.000</option>
            </select>
          </div>

          {/* Filtros de data */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div>
              <label className="text-xs font-medium text-[#6B7280] mb-1 block">Data Início</label>
              <input type="date" value={dataInicioHist} onChange={(e) => setDataInicioHist(e.target.value)} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm focus:ring-2 focus:ring-[#000000] text-[#000000]" />
            </div>
            <div>
              <label className="text-xs font-medium text-[#6B7280] mb-1 block">Data Fim</label>
              <input type="date" value={dataFimHist} onChange={(e) => setDataFimHist(e.target.value)} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm focus:ring-2 focus:ring-[#000000] text-[#000000]" />
            </div>
          </div>

          {/* Lista de históricos em cards */}
          <div className="space-y-3">
            {historicosFiltrados.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-[#6B7280]">Nenhum histórico encontrado com os filtros aplicados</p>
              </div>
            ) : (
              historicosFiltrados.map((historico) => (
                <div key={historico.id} className="border border-[#E5E5E5] rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-[#000000]">{historico.cliente}</h3>
                        <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${getStatusColorHist(historico.statusCobranca)}`}>
                          {historico.statusCobranca}
                        </span>
                        <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${historico.situacaoTitulo === 'spc' ? 'bg-red-100 text-red-800 border-red-200' : 'bg-green-100 text-green-800 border-green-200'}`}>
                          {historico.situacaoTitulo === 'spc' ? 'SPC' : 'Normal'}
                        </span>
                        <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium bg-purple-100 text-purple-800 border-purple-200">
                          {historico.reguaAtual}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-sm">
                        <div><span className="text-[#6B7280]">CPF/CNPJ: </span><span className="text-[#000000] font-medium">{historico.cpfCnpj}</span></div>
                        <div><span className="text-[#6B7280]">Valor: </span><span className="text-[#000000] font-semibold">{formatCurrency(historico.valor)}</span></div>
                        <div><span className="text-[#6B7280]">Dias Atraso: </span><span className="text-red-600 font-semibold">{historico.diasAtraso} dias</span></div>
                        <div><span className="text-[#6B7280]">Vencimento: </span><span className="text-[#000000]">{formatDateBR(historico.vencimento)}</span></div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-sm">
                        <div><span className="text-[#6B7280]">Cobrador: </span><span className="text-[#000000] font-medium">{historico.cobrador}</span></div>
                        <div><span className="text-[#6B7280]">Tentativas: </span><span className="text-[#000000] font-medium">{historico.tentativasContato}x</span></div>
                        <div><span className="text-[#6B7280]">Último Canal: </span><span className="text-[#000000] font-medium">{historico.canalUltimoContato}</span></div>
                      </div>
                      <div className="text-xs text-[#6B7280]">
                        <span className="font-medium">{historico.estabelecimento}</span> • {historico.empresa}
                      </div>
                      <div className="flex items-start gap-2 bg-[#F9FAFB] p-2 rounded border border-[#E5E5E5]">
                        <Calendar className="size-4 text-[#6B7280] mt-0.5 flex-shrink-0" />
                        <div className="text-xs flex-1">
                          <p className="font-medium text-[#000000]">Última Ação:</p>
                          <p className="text-[#6B7280]">{historico.ultimaAcao}</p>
                          <p className="text-[#6B7280] mt-1">
                            {new Date(historico.dataUltimaAcao).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <Button variant="outline" size="sm" className="border-[#E5E5E5] text-[#6B7280]">
                          <Eye className="size-4 mr-1" />
                          Detalhes
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Resumo */}
          <div className="mt-6 pt-4 border-t border-[#E5E5E5]">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 text-center">
              <div className="bg-[#F9FAFB] rounded-lg p-3">
                <p className="text-2xl font-bold text-[#000000]">{historicosFiltrados.length}</p>
                <p className="text-xs text-[#6B7280]">Total</p>
              </div>
              <div className="bg-[#F9FAFB] rounded-lg p-3">
                <p className="text-2xl font-bold text-blue-600">{historicosFiltrados.filter((h) => h.statusCobranca === 'Em Andamento').length}</p>
                <p className="text-xs text-[#6B7280]">Em Andamento</p>
              </div>
              <div className="bg-[#F9FAFB] rounded-lg p-3">
                <p className="text-2xl font-bold text-green-600">{historicosFiltrados.filter((h) => h.statusCobranca === 'Pago').length}</p>
                <p className="text-xs text-[#6B7280]">Pagos</p>
              </div>
              <div className="bg-[#F9FAFB] rounded-lg p-3">
                <p className="text-2xl font-bold text-red-600">{historicosFiltrados.filter((h) => h.statusCobranca === 'Negativado').length}</p>
                <p className="text-xs text-[#6B7280]">Negativados</p>
              </div>
              <div className="bg-[#F9FAFB] rounded-lg p-3">
                <p className="text-2xl font-bold text-purple-600">{historicosFiltrados.filter((h) => h.statusCobranca === 'Juridico').length}</p>
                <p className="text-xs text-[#6B7280]">Jurídico</p>
              </div>
              <div className="bg-[#F9FAFB] rounded-lg p-3">
                <p className="text-2xl font-bold text-[#000000]">{formatCurrency(historicosFiltrados.reduce((sum, h) => sum + h.valor, 0))}</p>
                <p className="text-xs text-[#6B7280]">Valor Total</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Detalhes da Ligação Reativa (LigacaoReativaViewModal) */}
      <OverlayModal
        isOpen={modalLigacaoViewOpen && !!ligacaoSelecionada}
        onClose={() => { setModalLigacaoViewOpen(false); setLigacaoSelecionada(null); }}
        title="Detalhes da Ligação Reativa"
        description="Cliente entrou em contato solicitando atendimento"
        size="lg"
      >
        {ligacaoSelecionada && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <span className={`inline-flex rounded-md border px-2 py-1 text-sm font-medium ${statusReativaMap[ligacaoSelecionada.status]?.color || ''}`}>
                {statusReativaMap[ligacaoSelecionada.status]?.label || ligacaoSelecionada.status}
              </span>
              <p className="text-sm text-[#6B7280]">
                {new Date(ligacaoSelecionada.dataLigacao).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            <div className="border-t border-[#E5E5E5] pt-4">
              <h3 className="font-semibold text-[#000000] mb-3 flex items-center gap-2"><User className="size-4" /> Informações do Cliente</h3>
              <div className="bg-[#F3F4F6] border border-[#E5E5E5] rounded-lg p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-[#6B7280] mb-1">Nome do Cliente</p>
                    <p className="font-semibold text-[#000000]">{ligacaoSelecionada.cliente}</p>
                  </div>
                  {ligacaoSelecionada.cpfCnpj && (
                    <div>
                      <p className="text-xs text-[#6B7280] mb-1">CPF/CNPJ</p>
                      <p className="font-semibold text-[#000000]">{ligacaoSelecionada.cpfCnpj}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-[#000000] mb-3 flex items-center gap-2"><FileText className="size-4" /> Motivo do Contato</h3>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm font-semibold text-blue-900 mb-2">{tipoSolicitacaoMap[ligacaoSelecionada.tipoSolicitacao] || ligacaoSelecionada.tipoSolicitacao}</p>
                <p className="text-sm text-blue-800">{ligacaoSelecionada.descricao}</p>
              </div>
            </div>
            <div className="border-t border-[#E5E5E5] pt-4 space-y-3">
              {ligacaoSelecionada.status === 'fila-espera' ? (
                <Button className="w-full bg-[#000000] hover:bg-[#3F3F40] text-white" onClick={() => handleRetornarOuAtenderLigacao(ligacaoSelecionada.id)}>
                  <Phone className="size-4 mr-2" /> Retornar Ligação
                </Button>
              ) : ligacaoSelecionada.status === 'pendente' ? (
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button className="flex-1 bg-[#000000] hover:bg-[#3F3F40] text-white" onClick={() => handleRetornarOuAtenderLigacao(ligacaoSelecionada.id)}>
                    <Phone className="size-4 mr-2" /> Atender Agora
                  </Button>
                  <Button variant="outline" className="flex-1 border-[#000000] text-[#000000] hover:bg-[#F3F4F6]" onClick={() => handleColocarNaFila(ligacaoSelecionada.id)}>
                    <Clock className="size-4 mr-2" /> Colocar na Fila
                  </Button>
                </div>
              ) : (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-center">
                  <p className="text-sm font-medium text-green-800">
                    Esta ligação já foi {ligacaoSelecionada.status === 'atendido' ? 'atendida' : 'resolvida'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </OverlayModal>

      {/* Modal: Registrar Nova Ligação (LigacoesReativasModal) */}
      <OverlayModal
        isOpen={modalNovaLigacaoOpen}
        onClose={() => { setModalNovaLigacaoOpen(false); setFormNovaLigacao({ dataLigacao: '', nomeCliente: '', cpfCnpj: '', email: '', tipoSolicitacao: '', descricao: '' }); }}
        title="Registrar Ligação Reativa"
        description="Cliente entrou em contato. Preencha os dados abaixo para registrar a ligação."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalNovaLigacaoOpen(false)} className="border-[#E5E5E5]">Cancelar</Button>
            <Button onClick={handleSalvarNovaLigacao} className="bg-[#000000] hover:bg-[#3F3F40] text-white" disabled={!formNovaLigacao.nomeCliente.trim() || !formNovaLigacao.tipoSolicitacao}>Salvar Registro</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs sm:text-sm font-medium text-[#6B7280] block mb-1">Data da Ligação *</label>
            <input type="datetime-local" value={formNovaLigacao.dataLigacao} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, dataLigacao: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm" />
          </div>
          <div>
            <label className="text-xs sm:text-sm font-medium text-[#6B7280] block mb-1">Nome do Cliente *</label>
            <input type="text" placeholder="Digite o nome completo do cliente" value={formNovaLigacao.nomeCliente} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, nomeCliente: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs sm:text-sm font-medium text-[#6B7280] block mb-1">CPF ou CNPJ</label>
              <input type="text" placeholder="000.000.000-00" value={formNovaLigacao.cpfCnpj} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, cpfCnpj: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm" />
            </div>
            <div>
              <label className="text-xs sm:text-sm font-medium text-[#6B7280] block mb-1">E-mail</label>
              <input type="email" placeholder="cliente@email.com" value={formNovaLigacao.email} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, email: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm" />
            </div>
          </div>
          <div>
            <label className="text-xs sm:text-sm font-medium text-[#6B7280] block mb-1">Tipo de Solicitação *</label>
            <select value={formNovaLigacao.tipoSolicitacao} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, tipoSolicitacao: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm">
              <option value="">Selecione o motivo da ligação</option>
              <option value="informacao-divida">Informação sobre Dívida</option>
              <option value="boleto">Solicitação de Boleto</option>
              <option value="spc-serasa">Informações SPC/SERASA</option>
              <option value="negociacao">Negociação</option>
              <option value="reclamacao">Reclamação</option>
              <option value="comprovante">Comprovante de Pagamento</option>
              <option value="outros">Outros</option>
            </select>
          </div>
          <div>
            <label className="text-xs sm:text-sm font-medium text-[#6B7280] block mb-1">Descrição / Motivo da Ligação *</label>
            <textarea placeholder="Descreva detalhadamente o motivo da ligação e as ações tomadas..." rows={4} value={formNovaLigacao.descricao} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, descricao: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] bg-white text-sm resize-y" />
          </div>
        </div>
      </OverlayModal>

      {/* Modal: Resumo (ResumoModal) – ao clicar nos 4 cards de resumo */}
      <OverlayModal
        isOpen={resumoModalOpen && !!tipoResumo}
        onClose={() => { setResumoModalOpen(false); setTipoResumo(null); }}
        title={tipoResumo === 'semanais' ? 'Resumo - Cobranças Semanais' : tipoResumo === 'resgatar' ? 'Resumo - Valor a Resgatar' : tipoResumo === 'realizadas' ? 'Resumo - Cobranças Realizadas' : tipoResumo === 'pendentes' ? 'Resumo - Cobranças Pendentes' : ''}
        description={tipoResumo === 'semanais' ? 'Visão geral de todas as cobranças atribuídas para esta semana' : tipoResumo === 'resgatar' ? 'Detalhamento da meta de recuperação e progresso atual' : tipoResumo === 'realizadas' ? 'Histórico e estatísticas das cobranças concluídas com sucesso' : tipoResumo === 'pendentes' ? 'Análise das cobranças que ainda precisam ser realizadas' : ''}
        size="xl"
      >
        {tipoResumo && (
          <div className="space-y-6">
            {tipoResumo === 'semanais' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-4">
                    <p className="text-xs text-blue-600 font-medium mb-1">Total de Títulos</p>
                    <p className="text-2xl font-bold text-blue-900">{cobrancasSemanais}</p>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg p-4">
                    <p className="text-xs text-green-600 font-medium mb-1">Realizadas</p>
                    <p className="text-2xl font-bold text-green-900">{cobrancasRealizadas}</p>
                  </div>
                  <div className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 rounded-lg p-4">
                    <p className="text-xs text-orange-600 font-medium mb-1">Pendentes</p>
                    <p className="text-2xl font-bold text-orange-900">{cobrancasPendentes}</p>
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-[#000000] mb-3 flex items-center gap-2"><TrendingUp className="size-4" /> Progresso da Semana</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-[#6B7280]">Taxa de Conclusão</span>
                      <span className="font-semibold text-[#000000]">{cobrancasSemanais ? Math.round((cobrancasRealizadas / cobrancasSemanais) * 100) : 0}%</span>
                    </div>
                    <div className="h-3 bg-[#E5E5E5] rounded-full overflow-hidden">
                      <div className="h-full bg-[#000000] rounded-full transition-all" style={{ width: `${cobrancasSemanais ? (cobrancasRealizadas / cobrancasSemanais) * 100 : 0}%` }} />
                    </div>
                  </div>
                </div>
                <div className="border-t border-[#E5E5E5] pt-4">
                  <h3 className="font-semibold text-[#000000] mb-3">Distribuição por Empresa</h3>
                  <div className="space-y-3">
                    {mockCobrancasSemanais.map((c) => (
                      <div key={c.id} className="flex items-center justify-between p-3 bg-[#F3F4F6] rounded-lg">
                        <div className="flex items-center gap-3">
                          <Building2 className="size-4 text-[#6B7280]" />
                          <div>
                            <p className="font-medium text-[#000000] text-sm">{c.cliente}</p>
                            <p className="text-xs text-[#6B7280]">1 título(s)</p>
                          </div>
                        </div>
                        <p className="font-semibold text-[#000000]">{formatCurrency(c.valor)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
            {tipoResumo === 'resgatar' && (
              <>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-sm text-purple-600 font-medium mb-1">Meta Semanal</p>
                      <p className="text-3xl font-bold text-purple-900">{formatCurrency(1500000)}</p>
                    </div>
                    <DollarSign className="size-12 text-purple-400" />
                  </div>
                  <div className="border-t border-purple-200 my-4" />
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-purple-600 font-medium mb-1">Recuperado</p>
                      <p className="text-xl font-bold text-purple-900">{formatCurrency(125000)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-purple-600 font-medium mb-1">Faltante</p>
                      <p className="text-xl font-bold text-purple-900">{formatCurrency(1375000)}</p>
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-[#000000] mb-3 flex items-center gap-2"><TrendingUp className="size-4" /> Progresso da Meta</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-[#6B7280]">Percentual Atingido</span>
                      <span className="font-semibold text-[#000000]">{((125000 / 1500000) * 100).toFixed(1)}%</span>
                    </div>
                    <div className="h-3 bg-[#E5E5E5] rounded-full overflow-hidden">
                      <div className="h-full bg-purple-600 rounded-full transition-all" style={{ width: `${(125000 / 1500000) * 100}%` }} />
                    </div>
                  </div>
                </div>
                <div className="border-t border-[#E5E5E5] pt-4">
                  <h3 className="font-semibold text-[#000000] mb-3">Valores por Status</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="size-4 text-green-600" />
                        <div>
                          <p className="font-medium text-green-900 text-sm">Recuperado</p>
                          <p className="text-xs text-green-600">Cobranças com êxito</p>
                        </div>
                      </div>
                      <p className="font-semibold text-green-900">{formatCurrency(125000)}</p>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="flex items-center gap-3">
                        <AlertCircle className="size-4 text-yellow-600" />
                        <div>
                          <p className="font-medium text-yellow-900 text-sm">Em Negociação</p>
                          <p className="text-xs text-yellow-600">Promessas de pagamento</p>
                        </div>
                      </div>
                      <p className="font-semibold text-yellow-900">{formatCurrency(83400)}</p>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex items-center gap-3">
                        <AlertCircle className="size-4 text-red-600" />
                        <div>
                          <p className="font-medium text-red-900 text-sm">Pendente</p>
                          <p className="text-xs text-red-600">Aguardando contato</p>
                        </div>
                      </div>
                      <p className="font-semibold text-red-900">{formatCurrency(208500)}</p>
                    </div>
                  </div>
                </div>
              </>
            )}
            {tipoResumo === 'realizadas' && (
              <>
                <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-green-600 font-medium mb-1">Total de Cobranças Realizadas</p>
                      <p className="text-4xl font-bold text-green-900">{cobrancasRealizadas}</p>
                    </div>
                    <CheckCircle className="size-12 text-green-400" />
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-[#000000] mb-3 flex items-center gap-2"><Calendar className="size-4" /> Histórico Recente</h3>
                  <div className="space-y-3">
                    {[{ cliente: 'Supermercado ABC', valor: 15000, data: '2026-02-25', status: 'Pago' }, { cliente: 'Distribuidora XYZ', valor: 28500, data: '2026-02-24', status: 'Parcial' }, { cliente: 'Comercial 123', valor: 12300, data: '2026-02-23', status: 'Pago' }].map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-[#F3F4F6] rounded-lg">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <User className="size-4 text-[#6B7280] flex-shrink-0" />
                          <div className="min-w-0">
                            <p className="font-medium text-[#000000] text-sm truncate">{item.cliente}</p>
                            <p className="text-xs text-[#6B7280]">{formatDateBR(item.data)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <p className="font-semibold text-[#000000] text-sm">{formatCurrency(item.valor)}</p>
                          <span className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${item.status === 'Pago' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-blue-100 text-blue-800 border-blue-200'}`}>{item.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="border-t border-[#E5E5E5] pt-4">
                  <h3 className="font-semibold text-[#000000] mb-3">Estatísticas</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="border border-[#E5E5E5] rounded-lg p-4">
                      <p className="text-xs text-[#6B7280] mb-1">Taxa de Sucesso</p>
                      <p className="text-2xl font-bold text-green-600">75%</p>
                    </div>
                    <div className="border border-[#E5E5E5] rounded-lg p-4">
                      <p className="text-xs text-[#6B7280] mb-1">Valor Médio</p>
                      <p className="text-2xl font-bold text-[#000000]">{formatCurrency(25000)}</p>
                    </div>
                  </div>
                </div>
              </>
            )}
            {tipoResumo === 'pendentes' && (
              <>
                <div className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-lg p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-red-600 font-medium mb-1">Total de Cobranças Pendentes</p>
                      <p className="text-4xl font-bold text-red-900">{cobrancasPendentes}</p>
                    </div>
                    <AlertCircle className="size-12 text-red-400" />
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-[#000000] mb-3 flex items-center gap-2"><AlertCircle className="size-4" /> Urgência por Atraso</h3>
                  <div className="space-y-3">
                    <div className="p-4 bg-red-50 border-l-4 border-red-500 rounded-r-lg">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-semibold text-red-900">Crítico (&gt; 30 dias)</p>
                        <span className="bg-red-600 text-white text-xs font-medium px-2 py-0.5 rounded">1 título</span>
                      </div>
                      <p className="text-sm text-red-700">Valor total: {formatCurrency(78900)}</p>
                    </div>
                    <div className="p-4 bg-orange-50 border-l-4 border-orange-500 rounded-r-lg">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-semibold text-orange-900">Alto (15-30 dias)</p>
                        <span className="bg-orange-600 text-white text-xs font-medium px-2 py-0.5 rounded">2 títulos</span>
                      </div>
                      <p className="text-sm text-orange-700">Valor total: {formatCurrency(97100)}</p>
                    </div>
                    <div className="p-4 bg-yellow-50 border-l-4 border-yellow-500 rounded-r-lg">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-semibold text-yellow-900">Médio (7-14 dias)</p>
                        <span className="bg-yellow-600 text-white text-xs font-medium px-2 py-0.5 rounded">1 título</span>
                      </div>
                      <p className="text-sm text-yellow-700">Valor total: {formatCurrency(32500)}</p>
                    </div>
                  </div>
                </div>
                <div className="border-t border-[#E5E5E5] pt-4">
                  <h3 className="font-semibold text-[#000000] mb-3">Títulos Pendentes</h3>
                  <div className="space-y-3">
                    {mockCobrancasSemanais.map((c) => (
                      <div key={c.id} className="flex items-center justify-between p-3 bg-[#F3F4F6] rounded-lg">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <Building2 className="size-4 text-[#6B7280] flex-shrink-0" />
                          <div className="min-w-0">
                            <p className="font-medium text-[#000000] text-sm truncate">{c.cliente}</p>
                            <p className="text-xs text-[#6B7280]">{c.empresa}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-[#000000] text-sm">{formatCurrency(c.valor)}</p>
                          <p className="text-xs text-red-600">{c.diasAtraso} dias</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </OverlayModal>

      {/* Modal: Cobrança - Contato e Informações (CobrancaModal) */}
      <OverlayModal
        isOpen={modalCobrancaOpen && !!cobrancaSelecionada}
        onClose={() => { setModalCobrancaOpen(false); setCobrancaSelecionada(null); }}
        title={cobrancaSelecionada ? `Cobrança - ${cobrancaSelecionada.cliente}` : 'Cobrança'}
        description={cobrancaSelecionada ? `Valor: ${formatCurrency(cobrancaSelecionada.valor)} • Empresa: ${cobrancaSelecionada.empresa}` : ''}
        size="xl"
      >
        {cobrancaSelecionada && (
          <div className="space-y-4">
            <div className="flex gap-2 border-b border-[#E5E5E5] pb-2">
              <button type="button" onClick={() => setCobrancaModalTab('contato')} className={`px-4 py-2 rounded-lg text-sm font-medium ${cobrancaModalTab === 'contato' ? 'bg-[#000000] text-white' : 'bg-[#F3F4F6] text-[#6B7280]'}`}>Contato</button>
              <button type="button" onClick={() => setCobrancaModalTab('informacoes')} className={`px-4 py-2 rounded-lg text-sm font-medium ${cobrancaModalTab === 'informacoes' ? 'bg-[#000000] text-white' : 'bg-[#F3F4F6] text-[#6B7280]'}`}>Informações</button>
            </div>

            {cobrancaModalTab === 'contato' && (
              <div className="space-y-4">
                {mostrarAlertaTelefone && (
                  <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <AlertCircle className="size-4 text-red-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-800">Número de telefone não encontrado no sistema. Por favor, digite o número manualmente.</p>
                  </div>
                )}
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button className="flex-1 bg-[#000000] hover:bg-[#3F3F40] text-white" onClick={() => { if (!cobrancaSelecionada.telefone) setMostrarAlertaTelefone(true); else setMostrarAlertaTelefone(false); }}>
                    <Phone className="size-4 mr-2" /> Ligar
                  </Button>
                  <Button className="flex-1 bg-[#3F3F40] hover:bg-[#000000] text-white" onClick={() => { if (!cobrancaSelecionada.telefone) setMostrarAlertaTelefone(true); else setMostrarAlertaTelefone(false); }}>
                    <MessageSquare className="size-4 mr-2" /> WhatsApp
                  </Button>
                </div>
                {cobrancaSelecionada.telefone ? (
                  <div className="p-3 sm:p-4 bg-[#D1D5DB] rounded-lg">
                    <label className="text-xs sm:text-sm text-[#4B5563]">Telefone do Cliente</label>
                    <p className="text-base font-semibold text-[#000000] mt-1">{cobrancaSelecionada.telefone}</p>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs sm:text-sm text-[#6B7280] block mb-1">Digite o Número Manualmente</label>
                    <div className="flex gap-2">
                      <input type="text" placeholder="(00) 00000-0000" value={telefoneManual} onChange={(e) => setTelefoneManual(e.target.value)} className="flex-1 px-4 py-2 rounded-lg border border-[#E5E5E5] text-sm" />
                      <Button onClick={() => setMostrarAlertaTelefone(false)} className="bg-[#000000] hover:bg-[#3F3F40]">Discar</Button>
                    </div>
                  </div>
                )}
                <div className="p-3 sm:p-4 bg-[#D1D5DB] rounded-lg space-y-2">
                  <h4 className="font-semibold text-sm text-[#000000]">Detalhes do Título</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div><span className="text-[#4B5563]">Cliente</span><p className="font-medium text-[#000000]">{cobrancaSelecionada.cliente}</p></div>
                    <div><span className="text-[#4B5563]">Empresa</span><p className="font-medium text-[#000000]">{cobrancaSelecionada.empresa}</p></div>
                    <div><span className="text-[#4B5563]">Valor</span><p className="font-medium text-[#000000]">{formatCurrency(cobrancaSelecionada.valor)}</p></div>
                    <div><span className="text-[#4B5563]">Dias em Atraso</span><p className="font-medium text-red-600">{cobrancaSelecionada.diasAtraso} dias</p></div>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={() => setExibirMaisDetalhes(!exibirMaisDetalhes)} className="w-full mt-2 text-[#000000] hover:bg-[#9CA3AF] border-[#E5E5E5]">
                    {exibirMaisDetalhes ? <><ChevronUp className="size-4 mr-2" /> Exibir menos</> : <><ChevronDown className="size-4 mr-2" /> Exibir mais</>}
                  </Button>
                  {exibirMaisDetalhes && (
                    <div className="mt-3 pt-3 border-t border-[#9CA3AF] max-h-48 overflow-y-auto">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        {cobrancaSelecionada.emissao && <div><span className="text-[#4B5563]">Emissão</span><p className="font-medium text-[#000000]">{formatDateBR(cobrancaSelecionada.emissao)}</p></div>}
                        <div><span className="text-[#4B5563]">Vencimento</span><p className="font-medium text-[#000000]">{formatDateBR(cobrancaSelecionada.vencimento)}</p></div>
                        {cobrancaSelecionada.situacaoTitulo && <div><span className="text-[#4B5563]">Situação</span><p className={`font-medium ${cobrancaSelecionada.situacaoTitulo === 'spc' ? 'text-red-600' : 'text-green-600'}`}>{cobrancaSelecionada.situacaoTitulo === 'spc' ? 'SPC' : 'Normal'}</p></div>}
                        {cobrancaSelecionada.estabelecimento && <div><span className="text-[#4B5563]">Estabelecimento</span><p className="font-medium text-[#000000]">{cobrancaSelecionada.estabelecimento}</p></div>}
                        {cobrancaSelecionada.cpfCnpj && <div className="sm:col-span-2"><span className="text-[#4B5563]">CPF/CNPJ</span><p className="font-medium text-[#000000]">{cobrancaSelecionada.cpfCnpj}</p></div>}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {cobrancaModalTab === 'informacoes' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs sm:text-sm text-[#6B7280] block mb-1">Telefone Atualizado</label>
                  <input type="text" placeholder="(00) 00000-0000" value={formCobranca.telefoneAtualizado} onChange={(e) => setFormCobranca((f) => ({ ...f, telefoneAtualizado: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] text-sm" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs sm:text-sm text-[#6B7280] block mb-1">Tipo de Cobrança</label>
                    <select value={formCobranca.tipoCobranca} onChange={(e) => setFormCobranca((f) => ({ ...f, tipoCobranca: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] text-sm">
                      <option value="">Selecione</option>
                      <option value="ligacao">Ligação</option>
                      <option value="mensagem">Mensagem</option>
                      <option value="email">E-mail</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs sm:text-sm text-[#6B7280] block mb-1">Situação</label>
                    <select value={formCobranca.situacao} onChange={(e) => setFormCobranca((f) => ({ ...f, situacao: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] text-sm">
                      <option value="">Selecione</option>
                      <option value="com-exito">Com Êxito</option>
                      <option value="sem-exito">Sem Êxito</option>
                      <option value="em-negociacao">Em Negociação</option>
                      <option value="promessa-pagamento">Promessa de Pagamento</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs sm:text-sm text-[#6B7280] block mb-1">Valor Recuperado (R$)</label>
                    <input type="number" placeholder="0,00" value={formCobranca.valorRecuperado} onChange={(e) => setFormCobranca((f) => ({ ...f, valorRecuperado: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] text-sm" />
                  </div>
                  <div>
                    <label className="text-xs sm:text-sm text-[#6B7280] block mb-1">Data da Cobrança</label>
                    <input type="date" value={formCobranca.dataCobranca} onChange={(e) => setFormCobranca((f) => ({ ...f, dataCobranca: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] text-sm" />
                  </div>
                </div>
                <div>
                  <label className="text-xs sm:text-sm text-[#6B7280] block mb-1">Data de Previsão do Cliente</label>
                  <input type="date" value={formCobranca.dataPrevisao} onChange={(e) => setFormCobranca((f) => ({ ...f, dataPrevisao: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] text-sm" />
                </div>
                <div>
                  <label className="text-xs sm:text-sm text-[#6B7280] block mb-1">Histórico</label>
                  <textarea placeholder="Registre as informações da conversa com o cliente..." rows={4} value={formCobranca.historico} onChange={(e) => setFormCobranca((f) => ({ ...f, historico: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-[#E5E5E5] text-sm resize-y" />
                </div>
                <Button onClick={handleSalvarInformacoesCobranca} className="w-full bg-[#000000] hover:bg-[#3F3F40] text-white">Salvar Informações</Button>
              </div>
            )}
          </div>
        )}
      </OverlayModal>
    </div>
  );
}
