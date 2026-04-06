import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { Maximize2, PanelLeft, Send, Settings } from 'lucide-react';
import { DesignTokens } from '@japhub/shared';
import { useJapTalksHeaderOverride } from '../contexts/JapTalksHeaderContext';

const CHAT_PRESET_KEY = 'japtalks-conversas-chat-preset';

type ThreadId = string;

export type ChatColorPresetId =
  | 'default'
  | 'japhub'
  | 'zinc'
  | 'stone'
  | 'slate'
  | 'emerald'
  | 'amber'
  | 'sky'
  | 'violet'
  | 'rose'
  | 'neutral'
  | 'indigo'
  | 'cyan'
  | 'orange'
  | 'fuchsia'
  | 'lime'
  | 'teal'
  | 'red';

const CHAT_COLOR_PRESETS: {
  id: ChatColorPresetId;
  label: string;
  /** Amostra do fundo (swatch) */
  swatch: string;
  /** Área principal do chat (mensagens + secção) */
  chatArea: string;
  /** Barra do compositor */
  composerBar: string;
}[] = [
  {
    id: 'default',
    label: 'Branco',
    swatch: 'bg-white ring-1 ring-zinc-200',
    chatArea: 'bg-white',
    composerBar: 'border-t border-zinc-200/70 bg-white/80',
  },
  {
    id: 'japhub',
    label: 'JAPHub',
    swatch: 'bg-[#F0EFEE] ring-1 ring-zinc-200/80',
    chatArea: 'bg-japhub-gray-light',
    composerBar: 'border-t border-zinc-200/60 bg-japhub-gray-light/90',
  },
  {
    id: 'zinc',
    label: 'Cinza',
    swatch: 'bg-zinc-100 ring-1 ring-zinc-200',
    chatArea: 'bg-zinc-50',
    composerBar: 'border-t border-zinc-200/70 bg-zinc-100/80',
  },
  {
    id: 'stone',
    label: 'Quente',
    swatch: 'bg-stone-100 ring-1 ring-stone-200',
    chatArea: 'bg-stone-50',
    composerBar: 'border-t border-stone-200/70 bg-stone-100/80',
  },
  {
    id: 'slate',
    label: 'Frio',
    swatch: 'bg-slate-100 ring-1 ring-slate-200',
    chatArea: 'bg-slate-50',
    composerBar: 'border-t border-slate-200/70 bg-slate-100/80',
  },
  {
    id: 'emerald',
    label: 'Natureza',
    swatch: 'bg-emerald-50 ring-1 ring-emerald-200/80',
    chatArea: 'bg-emerald-50/70',
    composerBar: 'border-t border-emerald-200/50 bg-emerald-50/90',
  },
  {
    id: 'amber',
    label: 'Âmbar',
    swatch: 'bg-amber-50 ring-1 ring-amber-200/80',
    chatArea: 'bg-amber-50/80',
    composerBar: 'border-t border-amber-200/50 bg-amber-50/90',
  },
  {
    id: 'sky',
    label: 'Céu',
    swatch: 'bg-sky-50 ring-1 ring-sky-200/80',
    chatArea: 'bg-sky-50/80',
    composerBar: 'border-t border-sky-200/50 bg-sky-50/90',
  },
  {
    id: 'violet',
    label: 'Violeta',
    swatch: 'bg-violet-50 ring-1 ring-violet-200/80',
    chatArea: 'bg-violet-50/80',
    composerBar: 'border-t border-violet-200/50 bg-violet-50/90',
  },
  {
    id: 'rose',
    label: 'Rosa',
    swatch: 'bg-rose-50 ring-1 ring-rose-200/80',
    chatArea: 'bg-rose-50/80',
    composerBar: 'border-t border-rose-200/50 bg-rose-50/90',
  },
  {
    id: 'neutral',
    label: 'Neutro',
    swatch: 'bg-neutral-100 ring-1 ring-neutral-200',
    chatArea: 'bg-neutral-50',
    composerBar: 'border-t border-neutral-200/70 bg-neutral-100/80',
  },
  {
    id: 'indigo',
    label: 'Índigo',
    swatch: 'bg-indigo-50 ring-1 ring-indigo-200/80',
    chatArea: 'bg-indigo-50/80',
    composerBar: 'border-t border-indigo-200/50 bg-indigo-50/90',
  },
  {
    id: 'cyan',
    label: 'Ciano',
    swatch: 'bg-cyan-50 ring-1 ring-cyan-200/80',
    chatArea: 'bg-cyan-50/80',
    composerBar: 'border-t border-cyan-200/50 bg-cyan-50/90',
  },
  {
    id: 'orange',
    label: 'Laranja',
    swatch: 'bg-orange-50 ring-1 ring-orange-200/80',
    chatArea: 'bg-orange-50/80',
    composerBar: 'border-t border-orange-200/50 bg-orange-50/90',
  },
  {
    id: 'fuchsia',
    label: 'Fúcsia',
    swatch: 'bg-fuchsia-50 ring-1 ring-fuchsia-200/80',
    chatArea: 'bg-fuchsia-50/80',
    composerBar: 'border-t border-fuchsia-200/50 bg-fuchsia-50/90',
  },
  {
    id: 'lime',
    label: 'Limão',
    swatch: 'bg-lime-50 ring-1 ring-lime-200/80',
    chatArea: 'bg-lime-50/80',
    composerBar: 'border-t border-lime-200/50 bg-lime-50/90',
  },
  {
    id: 'teal',
    label: 'Verde-azul',
    swatch: 'bg-teal-50 ring-1 ring-teal-200/80',
    chatArea: 'bg-teal-50/80',
    composerBar: 'border-t border-teal-200/50 bg-teal-50/90',
  },
  {
    id: 'red',
    label: 'Coral',
    swatch: 'bg-red-50 ring-1 ring-red-200/80',
    chatArea: 'bg-red-50/80',
    composerBar: 'border-t border-red-200/50 bg-red-50/90',
  },
];

function readStoredPreset(): ChatColorPresetId {
  try {
    const v = localStorage.getItem(CHAT_PRESET_KEY) as ChatColorPresetId | null;
    if (v && CHAT_COLOR_PRESETS.some((p) => p.id === v)) return v;
  } catch {
    /* ignore */
  }
  return 'default';
}

interface MockGroup {
  id: ThreadId;
  name: string;
  members: number;
  lastPreview: string;
  time: string;
}

interface MockContact {
  id: ThreadId;
  name: string;
  role: string;
  online: boolean;
  lastPreview: string;
  time: string;
}

const MOCK_GROUPS: MockGroup[] = [
  { id: 'g1', name: 'Equipe Comercial — Sul', members: 24, lastPreview: 'Marina: fechamos a meta da semana.', time: '14:32' },
  { id: 'g2', name: 'Projetos Japurá 2026', members: 18, lastPreview: 'Ricardo enviou o cronograma revisado.', time: 'Ontem' },
  { id: 'g3', name: 'RH · Comunicados', members: 312, lastPreview: 'Novo material do programa de saúde.', time: 'Seg' },
  { id: 'g4', name: 'Lojas · Operações Norte', members: 41, lastPreview: 'Estoque crítico na filial Manaus — precisamos realocar.', time: '13:58' },
  { id: 'g5', name: 'Marketing & Conteúdo', members: 15, lastPreview: 'Brief da campanha de abril está no Figma.', time: '13:20' },
  { id: 'g6', name: 'Financeiro · Fechamento', members: 22, lastPreview: 'Lucas: conciliação do cartão fechada até 18h.', time: '12:44' },
  { id: 'g7', name: 'Suporte N1 — Chat', members: 56, lastPreview: 'Plantão noturno: protocolo atualizado no wiki.', time: '12:10' },
  { id: 'g8', name: 'Compras & Fornecedores', members: 19, lastPreview: 'Cotação papel A4: três propostas na pasta.', time: '11:55' },
  { id: 'g9', name: 'TI · Infraestrutura', members: 33, lastPreview: 'Manutenção programada domingo 02h–04h.', time: '11:30' },
  { id: 'g10', name: 'Jurídico & Compliance', members: 11, lastPreview: 'Revisão de contratos modelo 2026 disponível.', time: '10:48' },
  { id: 'g11', name: 'Expansão · Novas unidades', members: 27, lastPreview: 'Visita técnica Recife confirmada para terça.', time: '10:15' },
  { id: 'g12', name: 'Produto & UX', members: 14, lastPreview: 'Teste A/B do checkout: primeiros números.', time: '09:52' },
  { id: 'g13', name: 'Data & BI', members: 20, lastPreview: 'Dashboard semanal atualizado no Looker.', time: '09:30' },
  { id: 'g14', name: 'Treinamento · Vendas', members: 38, lastPreview: 'Gravação do módulo 3 já está no drive.', time: 'Ontem' },
  { id: 'g15', name: 'Qualidade & Processos', members: 16, lastPreview: 'Checklist ISO: pendências na planilha compartilhada.', time: 'Ontem' },
  { id: 'g16', name: 'Sustentabilidade', members: 9, lastPreview: 'Relatório de pegada de carbono — rascunho.', time: 'Ontem' },
  { id: 'g17', name: 'Eventos & Patrocínios', members: 12, lastPreview: 'Stand na feira regional: orçamento aprovado.', time: 'Seg' },
  { id: 'g18', name: 'Franquias — Rede', members: 64, lastPreview: 'Circular: novo manual de identidade visual.', time: 'Seg' },
  { id: 'g19', name: 'CD · São Paulo', members: 45, lastPreview: 'Romaneio 8841 despachado — rastreio no portal.', time: 'Seg' },
  { id: 'g20', name: 'CD · Curitiba', members: 31, lastPreview: 'Conferência de carga extra na doca 2.', time: 'Sex' },
  { id: 'g21', name: 'Inovação & Labs', members: 13, lastPreview: 'POC do assistente: demo na sexta.', time: 'Sex' },
  { id: 'g22', name: 'Segurança do trabalho', members: 28, lastPreview: 'Treinamento NR-35 remarcado para quarta.', time: 'Sex' },
  { id: 'g23', name: 'Atendimento B2B', members: 52, lastPreview: 'Cliente MacroPedidos: SLA dentro do prazo.', time: '15/03' },
  { id: 'g24', name: 'Comunicação interna', members: 210, lastPreview: 'Informativo Japurá Hoje — edição 142.', time: '15/03' },
  { id: 'g25', name: 'Planejamento estratégico', members: 17, lastPreview: 'Offsite Q3: pesquisa de preferências de datas.', time: '14/03' },
  { id: 'g26', name: 'Auditoria interna', members: 8, lastPreview: 'Amostra lojas Região Centro — concluída.', time: '14/03' },
  { id: 'g27', name: 'Parcerias educacionais', members: 6, lastPreview: 'Universidade X: renovação do convênio.', time: '13/03' },
  { id: 'g28', name: 'Clubes de leitura — Líderes', members: 24, lastPreview: 'Próximo livro: “Hábitos atômicos”.', time: '12/03' },
];

const MOCK_CONTACTS: MockContact[] = [
  { id: 'c1', name: 'Ana Paula Ferreira', role: 'Gerente de loja', online: true, lastPreview: 'Te enviei o relatório em anexo.', time: '11:05' },
  { id: 'c2', name: 'Carlos Mendes', role: 'Logística', online: false, lastPreview: 'Ok, aguardo o retorno do CD.', time: '09:41' },
  { id: 'c3', name: 'Juliana Costa', role: 'Diretoria', online: true, lastPreview: 'Podemos adiantar para quinta?', time: '08:12' },
  { id: 'c4', name: 'Roberto Nunes', role: 'TI', online: false, lastPreview: 'Acesso liberado ao sistema.', time: 'Sex' },
  { id: 'c5', name: 'Fernanda Ribeiro', role: 'Compras', online: true, lastPreview: 'Pedido 7721 aprovado pelo fornecedor.', time: '14:40' },
  { id: 'c6', name: 'Pedro Henrique Almeida', role: 'Regional Sudeste', online: false, lastPreview: 'Visita à filial Campinas na próxima terça.', time: '14:18' },
  { id: 'c7', name: 'Mariana Lopes', role: 'RH — Recrutamento', online: true, lastPreview: 'Candidato da vaga sênior aceitou a proposta.', time: '13:55' },
  { id: 'c8', name: 'Lucas Barreto', role: 'Financeiro', online: false, lastPreview: 'NF pendente do fornecedor XYZ.', time: '13:22' },
  { id: 'c9', name: 'Camila Duarte', role: 'Marketing digital', online: true, lastPreview: 'Criativos para Stories prontos.', time: '12:50' },
  { id: 'c10', name: 'Rafael Oliveira', role: 'Suporte técnico', online: true, lastPreview: 'Ticket #4412 resolvido.', time: '12:33' },
  { id: 'c11', name: 'Beatriz Martins', role: 'Jurídico', online: false, lastPreview: 'Minuta revisada — favor assinar.', time: '12:05' },
  { id: 'c12', name: 'Gustavo Pires', role: 'Operações CD', online: true, lastPreview: 'Doca 4 liberada para coleta.', time: '11:48' },
  { id: 'c13', name: 'Larissa Freitas', role: 'Produto', online: false, lastPreview: 'PR do bug do carrinho mergeado.', time: '11:20' },
  { id: 'c14', name: 'Thiago Monteiro', role: 'Data engineer', online: true, lastPreview: 'Pipeline de vendas sem falhas hoje.', time: '10:58' },
  { id: 'c15', name: 'Isabela Cardoso', role: 'Qualidade', online: false, lastPreview: 'Auditoria loja 12: sem não conformidades.', time: '10:30' },
  { id: 'c16', name: 'Bruno Azevedo', role: 'Vendas corporativas', online: true, lastPreview: 'Proposta enviada ao cliente Delta.', time: '10:02' },
  { id: 'c17', name: 'Patrícia Nogueira', role: 'Comunicação', online: false, lastPreview: 'Release para imprensa — versão final.', time: '09:40' },
  { id: 'c18', name: 'Felipe Correa', role: 'Franqueado — BH', online: true, lastPreview: 'Treinamento da equipe concluído.', time: '09:15' },
  { id: 'c19', name: 'Renata Cavalcanti', role: 'Sustentabilidade', online: false, lastPreview: 'Meta de reciclagem: 92% no mês.', time: 'Ontem' },
  { id: 'c20', name: 'Diego Farias', role: 'TI — segurança', online: true, lastPreview: 'Phishing simulado: taxa de clique caiu.', time: 'Ontem' },
  { id: 'c21', name: 'Amanda Souza', role: 'Eventos', online: false, lastPreview: 'Fornecedor de som confirmado.', time: 'Ontem' },
  { id: 'c22', name: 'Vinícius Ramos', role: 'Expansão', online: true, lastPreview: 'Imóvel em análise — fotos no álbum.', time: 'Ontem' },
  { id: 'c23', name: 'Helena Dias', role: 'Treinamento', online: false, lastPreview: 'Lista de presença módulo 2.', time: 'Seg' },
  { id: 'c24', name: 'Rodrigo Peixoto', role: 'Auditoria', online: true, lastPreview: 'Amostra aleatória: sem achados críticos.', time: 'Seg' },
  { id: 'c25', name: 'Cláudia Moura', role: 'Atendimento B2B', online: true, lastPreview: 'Cliente pediu extensão de prazo — ok?', time: 'Seg' },
  { id: 'c26', name: 'Eduardo Gomes', role: 'Engenharia de dados', online: false, lastPreview: 'Dicionário de dados atualizado.', time: 'Seg' },
  { id: 'c27', name: 'Natália Rocha', role: 'UX research', online: true, lastPreview: 'Entrevistas da semana transcritas.', time: 'Sex' },
  { id: 'c28', name: 'André Luiz Silva', role: 'Manutenção predial', online: false, lastPreview: 'Ar condicionado loja 8 revisado.', time: 'Sex' },
  { id: 'c29', name: 'Priscila Antunes', role: 'Compras internacionais', online: false, lastPreview: 'Cotação dólar fechada ontem.', time: '15/03' },
  { id: 'c30', name: 'Marcelo Teixeira', role: 'Diretor de loja', online: true, lastPreview: 'Metas do trimestre batidas 🎯', time: '15/03' },
  { id: 'c31', name: 'Vanessa Lima', role: 'People & Cultura', online: true, lastPreview: 'Pesquisa de clima aberta até sexta.', time: '14/03' },
  { id: 'c32', name: 'Igor Santana', role: 'DevOps', online: false, lastPreview: 'Deploy canary sem incidentes.', time: '14/03' },
  { id: 'c33', name: 'Luiza Fernandes', role: 'Design', online: true, lastPreview: 'Ícones do app no pacote v3.', time: '13/03' },
  { id: 'c34', name: 'Henrique Bastos', role: 'Parcerias', online: false, lastPreview: 'Reunião com ONG adiada.', time: '12/03' },
  { id: 'c35', name: 'Cristina Melo', role: 'Franqueada — Salvador', online: true, lastPreview: 'Black Friday local: ideias no doc.', time: '12/03' },
];

const MOCK_MESSAGES: Record<ThreadId, { author: string; self?: boolean; text: string; time: string }[]> = {
  g1: [
    { author: 'Marina Souza', text: 'Bom dia, equipe — fechamos a meta da semana em todas as filiais do Sul.', time: '14:28' },
    { author: 'Você', self: true, text: 'Excelente notícia. Parabéns a todos.', time: '14:32' },
  ],
  g2: [
    { author: 'Ricardo Alves', text: 'Segue o cronograma revisado com as datas de entrega.', time: 'Ontem 16:10' },
  ],
  g3: [
    { author: 'RH Japurá', text: 'Confiram o novo material do programa de saúde no drive interno.', time: 'Seg 10:00' },
  ],
  c1: [
    { author: 'Ana Paula Ferreira', text: 'Oi! Te enviei o relatório de vendas em anexo.', time: '11:02' },
    { author: 'Você', self: true, text: 'Recebi, obrigado. Analiso ainda hoje.', time: '11:05' },
  ],
  c2: [
    { author: 'Carlos Mendes', text: 'Ok, aguardo o retorno do CD sobre a carga.', time: '09:41' },
  ],
  c3: [
    { author: 'Juliana Costa', text: 'Podemos adiantar a reunião para quinta às 15h?', time: '08:12' },
  ],
  c4: [
    { author: 'Roberto Nunes', text: 'Seu acesso ao sistema foi liberado. Qualquer coisa chama no ramal.', time: 'Sex 17:20' },
  ],
};

const EMPTY_THREAD_FALLBACK: { author: string; text: string; time: string }[] = [
  { author: 'Sistema', text: 'Nenhum histórico detalhado neste protótipo — use a lista para navegar entre conversas.', time: '' },
];

function initials(name: string): string {
  const p = name.trim().split(/\s+/);
  const a = p[0]?.[0] ?? '';
  const b = p.length > 1 ? p[p.length - 1]?.[0] ?? '' : p[0]?.[1] ?? '';
  return (a + b).toUpperCase() || '?';
}

const iconBtn =
  'flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-japhub-gray-medium transition-colors hover:border-zinc-200/80 hover:bg-white/80 hover:text-japhub-gray-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20';

export function JaptalksConversasPage() {
  const setHeaderOverride = useJapTalksHeaderOverride();
  const [selectedId, setSelectedId] = useState<ThreadId>(() => MOCK_CONTACTS[0]?.id ?? MOCK_GROUPS[0]?.id ?? '');
  const [draft, setDraft] = useState('');
  const [chatExpanded, setChatExpanded] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [colorPreset, setColorPreset] = useState<ChatColorPresetId>(() => readStoredPreset());
  const settingsRef = useRef<HTMLDivElement>(null);

  const presetClasses = CHAT_COLOR_PRESETS.find((p) => p.id === colorPreset) ?? CHAT_COLOR_PRESETS[0];

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_PRESET_KEY, colorPreset);
    } catch {
      /* ignore */
    }
  }, [colorPreset]);

  useEffect(() => {
    if (!settingsOpen) return;
    const close = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [settingsOpen]);

  const selectedGroup = MOCK_GROUPS.find((g) => g.id === selectedId);
  const selectedContact = MOCK_CONTACTS.find((c) => c.id === selectedId);
  const headerTitle = selectedGroup?.name ?? selectedContact?.name ?? 'Conversa';
  const headerSubtitle = selectedGroup ? `${selectedGroup.members} membros` : selectedContact?.role ?? '';

  useLayoutEffect(() => {
    setHeaderOverride({
      title: headerTitle,
      subtitle: headerSubtitle || undefined,
    });
  }, [setHeaderOverride, headerTitle, headerSubtitle]);

  useEffect(() => {
    return () => setHeaderOverride(null);
  }, [setHeaderOverride]);

  useEffect(() => {
    if (!chatExpanded) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [chatExpanded]);

  const messages =
    MOCK_MESSAGES[selectedId] ??
    (selectedId ? EMPTY_THREAD_FALLBACK : [{ author: 'Sistema', text: 'Selecione um grupo ou contato à esquerda.', time: '' }]);

  const ChatToolbar = ({ className }: { className?: string }) => (
    <div className={clsx('relative flex w-full min-w-0 items-center justify-between gap-2', className)}>
      <span
        className={clsx(
          DesignTokens.typography.label,
          'select-none tracking-[0.12em] font-bold text-japhub-gray-dark',
        )}
      >
        JAPTALKS
      </span>
      <div className="flex shrink-0 items-center gap-1">
        {!chatExpanded ? (
          <button
            type="button"
            className={iconBtn}
            onClick={() => {
              setSettingsOpen(false);
              setChatExpanded(true);
            }}
            title="Expandir em tela cheia"
            aria-label="Expandir em tela cheia"
          >
            <Maximize2 className="h-4 w-4" strokeWidth={2} />
          </button>
        ) : (
          <button
            type="button"
            className={iconBtn}
            onClick={() => {
              setSettingsOpen(false);
              setChatExpanded(false);
            }}
            title="Mostrar lista de conversas"
            aria-label="Mostrar lista de conversas"
          >
            <PanelLeft className="h-4 w-4" strokeWidth={2} />
          </button>
        )}
        <div className="relative" ref={settingsRef}>
          <button
            type="button"
            className={iconBtn}
            onClick={() => setSettingsOpen((o) => !o)}
            title="Aparência do chat"
            aria-label="Aparência do chat"
            aria-expanded={settingsOpen}
          >
            <Settings className="h-4 w-4" strokeWidth={2} />
          </button>
          {settingsOpen ? (
            <div
              className={clsx(
                'absolute right-0 top-full z-[110] mt-1 w-[min(calc(100vw-2rem),19rem)] rounded-xl border border-zinc-200/80 bg-white p-3 shadow-card',
                DesignTokens.layer.dropdown,
              )}
              role="dialog"
              aria-label="Cores do chat"
            >
              <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, DesignTokens.text.secondary, 'mb-2')}>
                Cor do chat
              </p>
              <div className="max-h-[min(50vh,280px)] overflow-y-auto pr-0.5">
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {CHAT_COLOR_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      title={p.label}
                      onClick={() => {
                        setColorPreset(p.id);
                        setSettingsOpen(false);
                      }}
                      className={clsx(
                        'flex flex-col items-center gap-1 rounded-lg p-1.5 transition-colors',
                        colorPreset === p.id ? 'bg-japhub-gray-light ring-2 ring-japhub-gray-dark/25' : 'hover:bg-zinc-50',
                      )}
                    >
                      <span className={clsx('h-8 w-full rounded-md', p.swatch)} aria-hidden />
                      <span className={clsx(DesignTokens.typography.bodySmall, 'text-center leading-tight text-japhub-gray-dark')}>
                        {p.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );

  const messagesScroll = (
    <div className="main-scroll-clean min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
      {messages.map((m, i) => (
        <div key={`${selectedId}-${i}`} className={clsx('flex gap-3', m.self && 'flex-row-reverse')}>
          {!m.self ? (
            <span
              className={clsx(
                'flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-japhub-gray-light',
                DesignTokens.typography.label,
                'text-japhub-gray-dark',
              )}
            >
              {initials(m.author)}
            </span>
          ) : (
            <span className="w-9 flex-shrink-0" aria-hidden />
          )}
          <div className={clsx('min-w-0 max-w-[85%]', m.self && 'text-right')}>
            {!m.self ? (
              <div className="mb-1 flex flex-wrap items-baseline gap-2">
                <span className={clsx(DesignTokens.typography.label, 'text-japhub-gray-dark')}>{m.author}</span>
                {m.time ? (
                  <time className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>{m.time}</time>
                ) : null}
              </div>
            ) : (
              <time className={clsx(DesignTokens.typography.bodySmall, 'mb-1 block text-japhub-gray-medium')}>{m.time}</time>
            )}
            <div
              className={clsx(
                'inline-block rounded-2xl px-4 py-2.5 text-left',
                m.self
                  ? clsx('bg-japhub-gray-dark', DesignTokens.typography.body, '!text-white')
                  : clsx(
                      'border border-zinc-200/80 !text-japhub-gray-dark',
                      DesignTokens.typography.body,
                      'bg-white/95 shadow-sm',
                    ),
              )}
            >
              {m.text}
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  const composerFooter = (
    <footer className={clsx('flex-shrink-0', presetClasses.composerBar, DesignTokens.spacing.pMedium)}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label htmlFor="conversas-composer" className="sr-only">
          Mensagem
        </label>
        <textarea
          id="conversas-composer"
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Escreva uma mensagem…"
          className={clsx(
            'min-h-[2.75rem] w-full flex-1 resize-none rounded-xl border border-zinc-200/80 bg-white px-3 py-2',
            DesignTokens.typography.body,
            '!text-japhub-gray-dark placeholder:text-japhub-gray-medium',
            'focus:border-japhub-gray-dark/30 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/10',
          )}
        />
        <button
          type="button"
          className={clsx(DesignTokens.button.primary, 'inline-flex shrink-0 items-center justify-center gap-2 sm:min-w-[7rem]')}
        >
          <Send className="h-4 w-4" strokeWidth={2} aria-hidden />
          Enviar
        </button>
      </div>
    </footer>
  );

  const chatColumn = (
    <section
      className={clsx(
        'flex min-h-[420px] min-w-0 flex-1 flex-col transition-colors duration-200',
        presetClasses.chatArea,
        'lg:rounded-r-2xl',
      )}
    >
      {messagesScroll}
      {composerFooter}
    </section>
  );

  const expandedOverlay =
    chatExpanded && typeof document !== 'undefined'
      ? createPortal(
          <section
            className={clsx(
              'fixed inset-0 z-[100] flex min-h-0 flex-col overflow-hidden pt-[env(safe-area-inset-top)] transition-colors duration-200',
              presetClasses.chatArea,
            )}
            role="dialog"
            aria-modal="true"
            aria-label="Conversa em tela cheia"
          >
            <ChatToolbar className={clsx('shrink-0 border-b border-zinc-200/60', DesignTokens.spacing.pxMedium, DesignTokens.spacing.py)} />
            {messagesScroll}
            {composerFooter}
          </section>,
          document.body,
        )
      : null;

  return (
    <>
      {expandedOverlay}
      {!chatExpanded ? (
        <div className="mx-auto w-full max-w-[min(100%,1280px)]">
          <div
            className={clsx(
              'flex min-h-[min(720px,calc(100dvh-12rem))] flex-1 flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-japhub-gray-light shadow-card lg:flex-row',
            )}
          >
            <aside
              className={clsx(
                DesignTokens.card.base,
                'flex w-full flex-shrink-0 flex-col border-r border-zinc-200/80 lg:max-w-[340px] lg:rounded-l-2xl lg:rounded-r-none',
              )}
            >
              <div className="sidebar-nav-scroll min-h-0 flex-1 overflow-y-auto pt-3">
                <ChatToolbar className={clsx('border-b border-zinc-200/60', DesignTokens.spacing.pxMedium, 'pb-2 pt-1')} />

                <div className={clsx(DesignTokens.spacing.pxMedium, DesignTokens.spacing.py, 'pb-2')}>
                  <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, DesignTokens.text.secondary)}>Grupos</p>
                </div>
                <ul className="space-y-0.5 px-2 pb-4">
                  {MOCK_GROUPS.map((g) => {
                    const active = selectedId === g.id;
                    return (
                      <li key={g.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(g.id)}
                          aria-label={`${g.name}. Última mensagem: ${g.lastPreview}`}
                          aria-current={active ? 'true' : undefined}
                          className={clsx(
                            'flex w-full flex-col gap-1 rounded-xl px-3 py-2.5 text-left transition-colors',
                            DesignTokens.animation.transition,
                            active ? 'bg-japhub-gray-light' : 'hover:bg-zinc-50',
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className={clsx(DesignTokens.typography.label, 'line-clamp-1 text-japhub-gray-dark')}>
                              {g.name}
                            </span>
                            <time className={clsx(DesignTokens.typography.bodySmall, 'shrink-0 text-japhub-gray-medium')}>
                              {g.time}
                            </time>
                          </div>
                          <p className={clsx(DesignTokens.typography.bodySmall, 'line-clamp-2 text-left text-japhub-gray-medium')}>
                            {g.lastPreview}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className={clsx('border-t border-zinc-200/60', DesignTokens.spacing.pxMedium, DesignTokens.spacing.py, 'pb-2')}>
                  <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, DesignTokens.text.secondary)}>Contatos</p>
                </div>
                <ul className="space-y-0.5 px-2 pb-4">
                  {MOCK_CONTACTS.map((c) => {
                    const active = selectedId === c.id;
                    return (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(c.id)}
                          aria-label={`${c.name}. Última mensagem: ${c.lastPreview}`}
                          aria-current={active ? 'true' : undefined}
                          className={clsx(
                            'flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                            DesignTokens.animation.transition,
                            active ? 'bg-japhub-gray-light' : 'hover:bg-zinc-50',
                          )}
                        >
                          <span
                            className={clsx(
                              'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                              DesignTokens.typography.onDarkSurface,
                              c.online ? 'bg-japhub-gray-dark' : 'bg-japhub-gray-medium',
                            )}
                            aria-hidden
                          >
                            {initials(c.name)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <span className={clsx(DesignTokens.typography.label, 'line-clamp-1 text-japhub-gray-dark')}>
                                {c.name}
                              </span>
                              <time className={clsx(DesignTokens.typography.bodySmall, 'shrink-0 text-japhub-gray-medium')}>
                                {c.time}
                              </time>
                            </div>
                            <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5 line-clamp-2 text-left text-japhub-gray-medium')}>
                              {c.lastPreview}
                            </p>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </aside>

            {chatColumn}
          </div>
        </div>
      ) : null}
    </>
  );
}
