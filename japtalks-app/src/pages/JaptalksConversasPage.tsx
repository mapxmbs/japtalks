import { type ChangeEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import {
  AtSign,
  Bold,
  Braces,
  ChevronDown,
  Code,
  Italic,
  Link2,
  List,
  ListOrdered,
  Maximize2,
  Mic,
  PanelLeft,
  Plus,
  Quote,
  Send,
  Settings,
  Smile,
  Strikethrough,
  Type,
  Underline,
  Video,
  FileText,
} from 'lucide-react';
import { DesignTokens } from '@japhub/shared';
import { useJapTalksHeaderOverride } from '../contexts/JapTalksHeaderContext';
import { fetchJaptalkMessages, postJaptalkMessage, type JaptalksApiMessage } from '../services/japtalksApi';

const CHAT_PRESET_KEY = 'japtalks-conversas-chat-preset';

/** Altura padrão do painel (lista + chat). Em `lg+` a altura é fixa; a largura do chat segue `flex-1`. */
const CONVERSAS_PANEL_HEIGHT_CLASS =
  'min-h-[min(640px,calc(100dvh-13rem))] lg:h-[min(640px,calc(100dvh-13rem))] lg:max-h-[min(640px,calc(100dvh-13rem))]';

/** JAPTALKS, Grupos e Contatos — `mainHeaderSubtitle` + cor. */
const conversasSectionHeadingClass = clsx(
  DesignTokens.typography.mainHeaderSubtitle,
  'text-zinc-800',
);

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
    swatch: 'bg-zinc-100 ring-1 ring-zinc-400/80',
    chatArea: 'bg-zinc-100',
    composerBar: 'border-t border-zinc-200/70 bg-zinc-100',
  },
  {
    id: 'japhub',
    label: 'JAPHub',
    swatch: 'bg-[#DDD9D6] ring-1 ring-zinc-400/70',
    chatArea: 'bg-[#E8E5E2]',
    composerBar: 'border-t border-zinc-200/70 bg-[#E4E1DE]',
  },
  {
    id: 'zinc',
    label: 'Cinza',
    swatch: 'bg-zinc-200 ring-1 ring-zinc-400/80',
    chatArea: 'bg-zinc-100',
    composerBar: 'border-t border-zinc-200/70 bg-zinc-200/90',
  },
  {
    id: 'stone',
    label: 'Quente',
    swatch: 'bg-stone-200 ring-1 ring-stone-400/70',
    chatArea: 'bg-stone-100',
    composerBar: 'border-t border-stone-200/65 bg-stone-200/90',
  },
  {
    id: 'slate',
    label: 'Frio',
    swatch: 'bg-slate-200 ring-1 ring-slate-400/70',
    chatArea: 'bg-slate-100',
    composerBar: 'border-t border-slate-200/65 bg-slate-200/90',
  },
  {
    id: 'emerald',
    label: 'Natureza',
    swatch: 'bg-emerald-100 ring-1 ring-emerald-400/70',
    chatArea: 'bg-emerald-100/95',
    composerBar: 'border-t border-emerald-200/55 bg-emerald-100',
  },
  {
    id: 'amber',
    label: 'Âmbar',
    swatch: 'bg-amber-100 ring-1 ring-amber-400/70',
    chatArea: 'bg-amber-100/95',
    composerBar: 'border-t border-amber-200/55 bg-amber-100',
  },
  {
    id: 'sky',
    label: 'Céu',
    swatch: 'bg-sky-100 ring-1 ring-sky-400/70',
    chatArea: 'bg-sky-100/95',
    composerBar: 'border-t border-sky-200/55 bg-sky-100',
  },
  {
    id: 'violet',
    label: 'Violeta',
    swatch: 'bg-violet-100 ring-1 ring-violet-400/70',
    chatArea: 'bg-violet-100/95',
    composerBar: 'border-t border-violet-200/55 bg-violet-100',
  },
  {
    id: 'rose',
    label: 'Rosa',
    swatch: 'bg-rose-100 ring-1 ring-rose-400/70',
    chatArea: 'bg-rose-100/95',
    composerBar: 'border-t border-rose-200/55 bg-rose-100',
  },
  {
    id: 'neutral',
    label: 'Neutro',
    swatch: 'bg-neutral-200 ring-1 ring-neutral-400/70',
    chatArea: 'bg-neutral-100',
    composerBar: 'border-t border-neutral-200/70 bg-neutral-200/90',
  },
  {
    id: 'indigo',
    label: 'Índigo',
    swatch: 'bg-indigo-100 ring-1 ring-indigo-400/70',
    chatArea: 'bg-indigo-100/95',
    composerBar: 'border-t border-indigo-200/55 bg-indigo-100',
  },
  {
    id: 'cyan',
    label: 'Ciano',
    swatch: 'bg-cyan-100 ring-1 ring-cyan-400/70',
    chatArea: 'bg-cyan-100/95',
    composerBar: 'border-t border-cyan-200/55 bg-cyan-100',
  },
  {
    id: 'orange',
    label: 'Laranja',
    swatch: 'bg-orange-100 ring-1 ring-orange-400/70',
    chatArea: 'bg-orange-100/95',
    composerBar: 'border-t border-orange-200/55 bg-orange-100',
  },
  {
    id: 'fuchsia',
    label: 'Fúcsia',
    swatch: 'bg-fuchsia-100 ring-1 ring-fuchsia-400/70',
    chatArea: 'bg-fuchsia-100/95',
    composerBar: 'border-t border-fuchsia-200/55 bg-fuchsia-100',
  },
  {
    id: 'lime',
    label: 'Limão',
    swatch: 'bg-lime-100 ring-1 ring-lime-400/70',
    chatArea: 'bg-lime-100/95',
    composerBar: 'border-t border-lime-200/55 bg-lime-100',
  },
  {
    id: 'teal',
    label: 'Verde-azul',
    swatch: 'bg-teal-100 ring-1 ring-teal-400/70',
    chatArea: 'bg-teal-100/95',
    composerBar: 'border-t border-teal-200/55 bg-teal-100',
  },
  {
    id: 'red',
    label: 'Coral',
    swatch: 'bg-red-100 ring-1 ring-red-400/70',
    chatArea: 'bg-red-100/95',
    composerBar: 'border-t border-red-200/55 bg-red-100',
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

function formatRemoteMessageTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function mapApiMessageToLine(m: JaptalksApiMessage): {
  id: string;
  author: string;
  self?: boolean;
  text: string;
  time: string;
} {
  return {
    id: m.id,
    author: m.isSelf ? 'Você' : m.authorName,
    self: m.isSelf,
    text: m.body,
    time: formatRemoteMessageTime(m.createdAt),
  };
}

const COMPOSER_EMOJI_GRID = [
  '😀',
  '😂',
  '😊',
  '❤️',
  '👍',
  '👎',
  '🔥',
  '✅',
  '🎉',
  '🙏',
  '👀',
  '💬',
  '📎',
  '✨',
  '🚀',
  '⚠️',
  '❓',
  '⭐',
  '🙌',
  '👏',
  '🤝',
  '💡',
  '📌',
  '🎯',
  '🙈',
];

function composeWrap(
  draft: string,
  setDraft: (v: string) => void,
  ta: HTMLTextAreaElement | null,
  before: string,
  after: string = before,
) {
  if (!ta) return;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const selected = draft.slice(start, end);
  const wrapped = before + (selected || '') + after;
  const newDraft = draft.slice(0, start) + wrapped + draft.slice(end);
  setDraft(newDraft);
  const pos = selected.length ? start + wrapped.length : start + before.length;
  requestAnimationFrame(() => {
    ta.focus();
    ta.setSelectionRange(pos, pos);
  });
}

function composeInsert(
  draft: string,
  setDraft: (v: string) => void,
  ta: HTMLTextAreaElement | null,
  text: string,
) {
  if (!ta) return;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const newDraft = draft.slice(0, start) + text + draft.slice(end);
  setDraft(newDraft);
  const pos = start + text.length;
  requestAnimationFrame(() => {
    ta.focus();
    ta.setSelectionRange(pos, pos);
  });
}

function composeLink(
  draft: string,
  setDraft: (v: string) => void,
  ta: HTMLTextAreaElement | null,
) {
  if (!ta) return;
  const url = window.prompt('URL do link (integração com pré-visualização em breve):', 'https://');
  if (url === null) return;
  const u = url.trim() || 'https://';
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const selected = draft.slice(start, end);
  const label = selected || 'texto';
  const md = `[${label}](${u})`;
  const newDraft = draft.slice(0, start) + md + draft.slice(end);
  setDraft(newDraft);
  const pos = start + md.length;
  requestAnimationFrame(() => {
    ta.focus();
    ta.setSelectionRange(pos, pos);
  });
}

function composeLinePrefix(
  draft: string,
  setDraft: (v: string) => void,
  ta: HTMLTextAreaElement | null,
  prefix: string,
) {
  if (!ta) return;
  const start = ta.selectionStart;
  const lineStart = draft.lastIndexOf('\n', start - 1) + 1;
  const newDraft = draft.slice(0, lineStart) + prefix + draft.slice(lineStart);
  setDraft(newDraft);
  const pos = start + prefix.length;
  requestAnimationFrame(() => {
    ta.focus();
    ta.setSelectionRange(pos, pos);
  });
}

function composeCodeBlock(draft: string, setDraft: (v: string) => void, ta: HTMLTextAreaElement | null) {
  if (!ta) return;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const selected = draft.slice(start, end);
  const block = selected
    ? `\n\`\`\`\n${selected}\n\`\`\`\n`
    : `\n\`\`\`\n\n\`\`\`\n`;
  const newDraft = draft.slice(0, start) + block + draft.slice(end);
  setDraft(newDraft);
  const pos = selected ? start + block.length : start + 5;
  requestAnimationFrame(() => {
    ta.focus();
    ta.setSelectionRange(pos, pos);
  });
}

function initials(name: string): string {
  const p = name.trim().split(/\s+/);
  const a = p[0]?.[0] ?? '';
  const b = p.length > 1 ? p[p.length - 1]?.[0] ?? '' : p[0]?.[1] ?? '';
  return (a + b).toUpperCase() || '?';
}

const iconBtn =
  'flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-zinc-600 transition-colors hover:border-zinc-200/90 hover:bg-zinc-200/80 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/25';

const composerFmtBtn =
  'flex h-8 w-8 shrink-0 items-center justify-center rounded text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/30';

const composerToolbarDivider = 'mx-0.5 h-4 w-px shrink-0 bg-zinc-200';

const composerBottomBtn =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/30';

export function JaptalksConversasPage() {
  const setHeaderOverride = useJapTalksHeaderOverride();
  const [selectedId, setSelectedId] = useState<ThreadId>(() => MOCK_CONTACTS[0]?.id ?? MOCK_GROUPS[0]?.id ?? '');
  const [draft, setDraft] = useState('');
  const [chatExpanded, setChatExpanded] = useState(false);
  const [groupsOpen, setGroupsOpen] = useState(true);
  const [contactsOpen, setContactsOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [colorPreset, setColorPreset] = useState<ChatColorPresetId>(() => readStoredPreset());
  const [showFormatToolbar, setShowFormatToolbar] = useState(true);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [sendOptionsOpen, setSendOptionsOpen] = useState(false);
  const [composerAttachments, setComposerAttachments] = useState<{ id: string; name: string; size: number }[]>([]);
  const [remoteByThread, setRemoteByThread] = useState<
    Record<string, { id: string; author: string; self?: boolean; text: string; time: string }[]>
  >({});
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);
  const composerTextareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emojiPopoverRef = useRef<HTMLDivElement>(null);
  const sendMenuRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (!emojiPickerOpen && !sendOptionsOpen) return;
    const close = (e: MouseEvent) => {
      const t = e.target as Node;
      if (emojiPickerOpen && emojiPopoverRef.current && !emojiPopoverRef.current.contains(t)) {
        setEmojiPickerOpen(false);
      }
      if (sendOptionsOpen && sendMenuRef.current && !sendMenuRef.current.contains(t)) {
        setSendOptionsOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [emojiPickerOpen, sendOptionsOpen]);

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

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    setRemoteLoading(true);
    fetchJaptalkMessages(selectedId)
      .then((list) => {
        if (!cancelled) {
          setRemoteByThread((prev) => ({
            ...prev,
            [selectedId]: list.map(mapApiMessageToLine),
          }));
        }
      })
      .catch(() => {
        if (!cancelled) {
          toast.error('Não foi possível carregar mensagens do servidor.');
        }
      })
      .finally(() => {
        if (!cancelled) setRemoteLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const messages = useMemo(() => {
    const base =
      MOCK_MESSAGES[selectedId] ??
      (selectedId
        ? EMPTY_THREAD_FALLBACK
        : [{ author: 'Sistema', text: 'Selecione um grupo ou contato à esquerda.', time: '' }]);
    const mockPart = base.map((m, i) => ({
      ...m,
      rowKey: `mock-${selectedId}-${i}`,
    }));
    const remotePart = (remoteByThread[selectedId] ?? []).map((r) => ({
      author: r.author,
      self: r.self,
      text: r.text,
      time: r.time,
      rowKey: r.id,
    }));
    return [...mockPart, ...remotePart];
  }, [selectedId, remoteByThread]);

  const ChatToolbar = ({ className }: { className?: string }) => (
    <div className={clsx('relative flex w-full min-w-0 items-center justify-between gap-2', className)}>
      <span className={conversasSectionHeadingClass}>JAPTALKS</span>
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
            title="Sair da tela cheia"
            aria-label="Sair da tela cheia"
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
                'absolute right-0 top-full z-[110] mt-1 w-[min(calc(100vw-2rem),19rem)] rounded-xl border border-zinc-200/80 bg-zinc-50 p-3 shadow-card',
                DesignTokens.layer.dropdown,
              )}
              role="dialog"
              aria-label="Cores do chat"
            >
              <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, 'mb-2 font-semibold text-zinc-800')}>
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
                        colorPreset === p.id ? 'bg-zinc-200/90 ring-2 ring-zinc-500/45' : 'hover:bg-zinc-200/70',
                      )}
                    >
                      <span className={clsx('h-8 w-full rounded-md', p.swatch)} aria-hidden />
                      <span className={clsx(DesignTokens.typography.bodySmall, 'text-center leading-tight text-zinc-800')}>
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
      {remoteLoading ? (
        <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500')}>Carregando mensagens…</p>
      ) : null}
      {messages.map((m) => (
        <div key={m.rowKey} className={clsx('flex gap-3', m.self && 'flex-row-reverse')}>
          {!m.self ? (
            <span
              className={clsx(
                'flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-zinc-200/80 bg-zinc-200/90',
                DesignTokens.typography.label,
                'text-zinc-900',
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
                <span className={clsx(DesignTokens.typography.label, 'text-zinc-900')}>{m.author}</span>
                {m.time ? (
                  <time className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-600')}>{m.time}</time>
                ) : null}
              </div>
            ) : (
              <time className={clsx(DesignTokens.typography.bodySmall, 'mb-1 block text-zinc-600')}>{m.time}</time>
            )}
            <div
              className={clsx(
                'inline-block rounded-2xl px-4 py-2.5 text-left',
                m.self
                  ? clsx('bg-zinc-800', DesignTokens.typography.body, '!text-white')
                  : clsx(
                      'border border-zinc-200/80 !text-zinc-900',
                      DesignTokens.typography.body,
                      'bg-white shadow-sm',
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

  const canSend = (draft.trim().length > 0 || composerAttachments.length > 0) && !sending;
  const composerPlaceholder = `Enviar mensagem para ${selectedGroup ? '🔒 ' : ''}${headerTitle}`;

  const triggerFilePicker = (accept: string) => {
    const input = fileInputRef.current;
    if (!input) return;
    input.accept = accept;
    input.multiple = true;
    input.click();
  };

  const onComposerFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    const next = Array.from(files).map((f, i) => ({
      id: `${Date.now()}-${i}-${f.name}`,
      name: f.name,
      size: f.size,
    }));
    setComposerAttachments((prev) => [...prev, ...next]);
    toast.success(`${next.length} arquivo(s) na fila de envio`);
    e.target.value = '';
  };

  const removeComposerAttachment = (id: string) => {
    setComposerAttachments((p) => p.filter((a) => a.id !== id));
  };

  const insertEmoji = (emoji: string) => {
    composeInsert(draft, setDraft, composerTextareaRef.current, emoji);
    setEmojiPickerOpen(false);
  };

  const handleSendMessage = async () => {
    const text = draft.trim();
    const hasAttachments = composerAttachments.length > 0;
    if (!text && !hasAttachments) return;
    if (!text && hasAttachments) {
      toast.success('Anexos em fila (upload ao servidor em breve)');
      setComposerAttachments([]);
      return;
    }
    if (!selectedId) return;
    setSending(true);
    try {
      const created = await postJaptalkMessage(selectedId, text);
      setRemoteByThread((prev) => ({
        ...prev,
        [selectedId]: [...(prev[selectedId] ?? []), mapApiMessageToLine(created)],
      }));
      setDraft('');
      setComposerAttachments([]);
      toast.success('Mensagem enviada');
    } catch {
      toast.error('Não foi possível enviar a mensagem. Verifique a conexão e tente de novo.');
    } finally {
      setSending(false);
    }
  };

  const composerFooter = (
    <footer className={clsx('flex-shrink-0', presetClasses.composerBar, DesignTokens.spacing.pMedium)}>
      <input
        ref={fileInputRef}
        type="file"
        className="sr-only"
        tabIndex={-1}
        multiple
        aria-hidden
        onChange={onComposerFiles}
      />
      <label htmlFor="conversas-composer" className="sr-only">
        Mensagem
      </label>
      <div
        className={clsx(
          'overflow-hidden rounded-xl border border-zinc-200/90 bg-white shadow-sm',
          DesignTokens.typography.body,
        )}
      >
        {showFormatToolbar ? (
          <div
            className="flex flex-wrap items-center gap-0.5 border-b border-zinc-200/80 bg-zinc-50/95 px-1.5 py-1"
            role="toolbar"
            aria-label="Formatação de texto"
          >
            <button
              type="button"
              className={composerFmtBtn}
              title="Negrito (**)"
              aria-label="Negrito"
              onClick={() => composeWrap(draft, setDraft, composerTextareaRef.current, '**', '**')}
            >
              <Bold className="h-4 w-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              className={composerFmtBtn}
              title="Itálico (*)"
              aria-label="Itálico"
              onClick={() => composeWrap(draft, setDraft, composerTextareaRef.current, '*', '*')}
            >
              <Italic className="h-4 w-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              className={composerFmtBtn}
              title="Sublinhado (__)"
              aria-label="Sublinhado"
              onClick={() => composeWrap(draft, setDraft, composerTextareaRef.current, '__', '__')}
            >
              <Underline className="h-4 w-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              className={composerFmtBtn}
              title="Tachado (~~)"
              aria-label="Tachado"
              onClick={() => composeWrap(draft, setDraft, composerTextareaRef.current, '~~', '~~')}
            >
              <Strikethrough className="h-4 w-4" strokeWidth={2} />
            </button>
            <span className={composerToolbarDivider} aria-hidden />
            <button
              type="button"
              className={composerFmtBtn}
              title="Link (Markdown)"
              aria-label="Inserir link"
              onClick={() => composeLink(draft, setDraft, composerTextareaRef.current)}
            >
              <Link2 className="h-4 w-4" strokeWidth={2} />
            </button>
            <span className={composerToolbarDivider} aria-hidden />
            <button
              type="button"
              className={composerFmtBtn}
              title="Lista numerada"
              aria-label="Lista numerada"
              onClick={() => composeLinePrefix(draft, setDraft, composerTextareaRef.current, '1. ')}
            >
              <ListOrdered className="h-4 w-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              className={composerFmtBtn}
              title="Lista com marcadores"
              aria-label="Lista com marcadores"
              onClick={() => composeLinePrefix(draft, setDraft, composerTextareaRef.current, '- ')}
            >
              <List className="h-4 w-4" strokeWidth={2} />
            </button>
            <span className={composerToolbarDivider} aria-hidden />
            <button
              type="button"
              className={composerFmtBtn}
              title="Citação"
              aria-label="Citação"
              onClick={() => composeLinePrefix(draft, setDraft, composerTextareaRef.current, '> ')}
            >
              <Quote className="h-4 w-4" strokeWidth={2} />
            </button>
            <span className={composerToolbarDivider} aria-hidden />
            <button
              type="button"
              className={composerFmtBtn}
              title="Código inline"
              aria-label="Código inline"
              onClick={() => composeWrap(draft, setDraft, composerTextareaRef.current, '`', '`')}
            >
              <Code className="h-4 w-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              className={composerFmtBtn}
              title="Bloco de código"
              aria-label="Bloco de código"
              onClick={() => composeCodeBlock(draft, setDraft, composerTextareaRef.current)}
            >
              <Braces className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        ) : null}

        {composerAttachments.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 border-b border-zinc-100 bg-zinc-50/50 px-3 py-2">
            {composerAttachments.map((a) => (
              <span
                key={a.id}
                className="inline-flex max-w-full items-center gap-1 rounded-lg border border-zinc-200/90 bg-white px-2 py-1 text-xs text-zinc-700"
              >
                <span className="truncate">{a.name}</span>
                <span className="shrink-0 text-zinc-500">({(a.size / 1024).toFixed(1)} KB)</span>
                <button
                  type="button"
                  className="text-zinc-500 hover:text-zinc-900"
                  aria-label={`Remover ${a.name}`}
                  onClick={() => removeComposerAttachment(a.id)}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        ) : null}

        <textarea
          ref={composerTextareaRef}
          id="conversas-composer"
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={composerPlaceholder}
          className={clsx(
            'min-h-[5.5rem] w-full resize-none border-0 bg-white px-3 py-2.5',
            DesignTokens.typography.body,
            '!text-zinc-900 placeholder:text-zinc-500',
            'focus:outline-none focus:ring-0',
          )}
        />

        <div className="flex items-center justify-between gap-2 border-t border-zinc-100 bg-white px-1 py-1">
          <div className="flex min-w-0 flex-wrap items-center gap-0.5" role="toolbar" aria-label="Anexos e ferramentas">
            <button
              type="button"
              className={composerBottomBtn}
              title="Anexar arquivos"
              aria-label="Anexar arquivos"
              onClick={() => triggerFilePicker('*/*')}
            >
              <Plus className="h-5 w-5" strokeWidth={2} />
            </button>
            <button
              type="button"
              className={clsx(composerBottomBtn, showFormatToolbar && 'bg-zinc-200/50 text-zinc-700')}
              title={showFormatToolbar ? 'Ocultar barra de formatação' : 'Mostrar barra de formatação'}
              aria-label="Alternar barra de formatação"
              aria-pressed={showFormatToolbar}
              onClick={() => setShowFormatToolbar((v) => !v)}
            >
              <Type className="h-5 w-5" strokeWidth={2} />
            </button>
            <span className={composerToolbarDivider} aria-hidden />
            <div className="relative" ref={emojiPopoverRef}>
              <button
                type="button"
                className={clsx(composerBottomBtn, emojiPickerOpen && 'bg-zinc-200/50')}
                title="Emoji"
                aria-label="Inserir emoji"
                aria-expanded={emojiPickerOpen}
                aria-haspopup="dialog"
                onClick={() => setEmojiPickerOpen((o) => !o)}
              >
                <Smile className="h-5 w-5" strokeWidth={2} />
              </button>
              {emojiPickerOpen ? (
                <div
                  className={clsx(
                    'absolute bottom-full left-0 z-[80] mb-1 w-[min(calc(100vw-2rem),17rem)] rounded-xl border border-zinc-200/80 bg-white p-2 shadow-card',
                    DesignTokens.layer.dropdown,
                  )}
                  role="dialog"
                  aria-label="Escolher emoji"
                >
                  <div className="grid grid-cols-6 gap-1">
                    {COMPOSER_EMOJI_GRID.map((em) => (
                      <button
                        key={em}
                        type="button"
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-lg hover:bg-zinc-100"
                        onClick={() => insertEmoji(em)}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
            <span className={composerToolbarDivider} aria-hidden />
            <button
              type="button"
              className={composerBottomBtn}
              title="Mencionar"
              aria-label="Inserir menção"
              onClick={() => composeInsert(draft, setDraft, composerTextareaRef.current, '@')}
            >
              <AtSign className="h-5 w-5" strokeWidth={2} />
            </button>
            <button
              type="button"
              className={composerBottomBtn}
              title="Anexar vídeo"
              aria-label="Anexar vídeo"
              onClick={() => triggerFilePicker('video/*')}
            >
              <Video className="h-5 w-5" strokeWidth={2} />
            </button>
            <button
              type="button"
              className={composerBottomBtn}
              title="Anexar áudio"
              aria-label="Anexar áudio"
              onClick={() => triggerFilePicker('audio/*')}
            >
              <Mic className="h-5 w-5" strokeWidth={2} />
            </button>
            <button
              type="button"
              className={composerBottomBtn}
              title="Anexar documento"
              aria-label="Anexar documento"
              onClick={() => triggerFilePicker('.pdf,.doc,.docx,.txt,.md,application/pdf')}
            >
              <FileText className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>
          <div className="relative flex shrink-0 items-center gap-0.5" ref={sendMenuRef}>
            <button
              type="button"
              disabled={!canSend}
              className={clsx(
                composerBottomBtn,
                'rounded-lg',
                canSend ? 'text-zinc-900 hover:bg-zinc-200/80' : 'cursor-not-allowed text-zinc-300 hover:bg-transparent',
              )}
              title="Enviar"
              aria-label="Enviar mensagem"
              onClick={handleSendMessage}
            >
              <Send className="h-5 w-5" strokeWidth={2} />
            </button>
            <button
              type="button"
              className={clsx(composerBottomBtn, 'rounded-lg', sendOptionsOpen && 'bg-zinc-200/50')}
              title="Opções de envio"
              aria-label="Opções de envio"
              aria-expanded={sendOptionsOpen}
              aria-haspopup="menu"
              onClick={() => setSendOptionsOpen((o) => !o)}
            >
              <ChevronDown className="h-4 w-4" strokeWidth={2} />
            </button>
            {sendOptionsOpen ? (
              <div
                className={clsx(
                  'absolute bottom-full right-0 z-[80] mb-1 min-w-[8.5rem] rounded border border-zinc-200/80 bg-white py-1 shadow-card',
                  DesignTokens.layer.dropdown,
                )}
                role="menu"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="w-full px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50"
                  onClick={() => {
                    setSendOptionsOpen(false);
                    handleSendMessage();
                  }}
                >
                  Enviar agora
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="w-full px-3 py-2 text-left text-sm text-zinc-500 hover:bg-zinc-50"
                  onClick={() => {
                    setSendOptionsOpen(false);
                    toast('Agendamento de envio em breve', { icon: '⏳' });
                  }}
                >
                  Agendar (em breve)
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="w-full px-3 py-2 text-left text-sm text-zinc-500 hover:bg-zinc-50"
                  onClick={() => {
                    setSendOptionsOpen(false);
                    toast('Rascunhos em breve', { icon: '📝' });
                  }}
                >
                  Salvar rascunho (em breve)
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </footer>
  );

  /** Largura: ocupa o restante da linha. Altura: igual à do painel pai (`CONVERSAS_PANEL_HEIGHT_CLASS` em desktop). */
  const chatPanelFlex = 'w-full min-w-0 flex-1';

  const chatColumn = (
    <section
      className={clsx(
        'flex flex-col transition-colors duration-200',
        chatPanelFlex,
        presetClasses.chatArea,
        chatExpanded ? 'min-h-0 h-full' : 'h-full min-h-0 lg:rounded-r-2xl',
      )}
    >
      {messagesScroll}
      {composerFooter}
    </section>
  );

  const conversasSidebar = (
    <aside
      className={clsx(
        DesignTokens.card.base,
        'flex h-full min-h-0 w-full flex-shrink-0 flex-col overflow-hidden border-r border-zinc-200/80 !bg-zinc-100 lg:w-[340px] lg:min-w-[340px] lg:max-w-[340px]',
        chatExpanded ? '' : 'lg:rounded-l-2xl lg:rounded-r-none',
      )}
    >
      <div className="flex min-h-0 flex-1 flex-col pt-3">
        <ChatToolbar className={clsx('shrink-0 border-b border-zinc-200/70', DesignTokens.spacing.pxMedium, 'pb-2 pt-1')} />

        <div className="flex min-h-0 flex-1 flex-col gap-0">
          <div className={clsx('flex min-h-0 flex-col', groupsOpen ? 'min-h-0 flex-1' : 'shrink-0')}>
            <button
              type="button"
              onClick={() => setGroupsOpen((o) => !o)}
              className={clsx(
                'flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left transition-colors hover:bg-zinc-200/50',
                DesignTokens.spacing.pxMedium,
              )}
              aria-expanded={groupsOpen}
              aria-controls="conversas-lista-grupos"
              id="conversas-secao-grupos"
            >
              <span className={conversasSectionHeadingClass}>Grupos</span>
              <ChevronDown
                className={clsx('h-4 w-4 shrink-0 text-zinc-600 transition-transform duration-200', !groupsOpen && '-rotate-90')}
                aria-hidden
                strokeWidth={2}
              />
            </button>
            {groupsOpen ? (
              <div
                id="conversas-lista-grupos"
                role="region"
                aria-labelledby="conversas-secao-grupos"
                className="main-scroll-clean min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2"
              >
                <ul className="space-y-0.5 pb-1">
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
                            active ? 'bg-zinc-200/90 shadow-inner' : 'hover:bg-zinc-200/60',
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className={clsx(DesignTokens.typography.label, 'line-clamp-1 font-bold text-zinc-900')}>
                              {g.name}
                            </span>
                            <time className={clsx(DesignTokens.typography.bodySmall, 'shrink-0 text-zinc-600')}>
                              {g.time}
                            </time>
                          </div>
                          <p className={clsx(DesignTokens.typography.bodySmall, 'line-clamp-2 text-left text-zinc-700')}>
                            {g.lastPreview}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </div>

          <div className="shrink-0 border-t border-zinc-200/60" />

          <div className={clsx('flex min-h-0 flex-col', contactsOpen ? 'min-h-0 flex-1' : 'shrink-0')}>
            <button
              type="button"
              onClick={() => setContactsOpen((o) => !o)}
              className={clsx(
                'flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left transition-colors hover:bg-zinc-200/50',
                DesignTokens.spacing.pxMedium,
              )}
              aria-expanded={contactsOpen}
              aria-controls="conversas-lista-contatos"
              id="conversas-secao-contatos"
            >
              <span className={conversasSectionHeadingClass}>Contatos</span>
              <ChevronDown
                className={clsx('h-4 w-4 shrink-0 text-zinc-600 transition-transform duration-200', !contactsOpen && '-rotate-90')}
                aria-hidden
                strokeWidth={2}
              />
            </button>
            {contactsOpen ? (
              <div
                id="conversas-lista-contatos"
                role="region"
                aria-labelledby="conversas-secao-contatos"
                className="main-scroll-clean min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3"
              >
                <ul className="space-y-0.5 pb-1">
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
                            active ? 'bg-zinc-200/90 shadow-inner' : 'hover:bg-zinc-200/60',
                          )}
                        >
                          <span
                            className={clsx(
                              'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                              DesignTokens.typography.onDarkSurface,
                              c.online ? 'bg-zinc-800' : 'bg-zinc-500',
                            )}
                            aria-hidden
                          >
                            {initials(c.name)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <span className={clsx(DesignTokens.typography.label, 'line-clamp-1 font-bold text-zinc-900')}>
                                {c.name}
                              </span>
                              <time className={clsx(DesignTokens.typography.bodySmall, 'shrink-0 text-zinc-600')}>
                                {c.time}
                              </time>
                            </div>
                            <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5 line-clamp-2 text-left text-zinc-700')}>
                              {c.lastPreview}
                            </p>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </aside>
  );

  const expandedOverlay =
    chatExpanded && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex min-h-0 flex-col overflow-hidden bg-zinc-300/50 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
            role="dialog"
            aria-modal="true"
            aria-label="Conversas em tela cheia"
          >
            <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden border border-zinc-200/80 bg-zinc-100 shadow-card lg:flex-nowrap lg:flex-row lg:items-stretch">
              {conversasSidebar}
              {chatColumn}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      {expandedOverlay}
      {!chatExpanded ? (
        <div className="w-full min-w-0 max-w-full">
          <div
            className={clsx(
              'flex w-full min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-200/40 shadow-card lg:flex-nowrap lg:flex-row lg:items-stretch',
              CONVERSAS_PANEL_HEIGHT_CLASS,
            )}
          >
            {conversasSidebar}
            {chatColumn}
          </div>
        </div>
      ) : null}
    </>
  );
}
