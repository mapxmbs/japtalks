import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Maximize2, PanelLeft, Send, Settings } from 'lucide-react';
import { DesignTokens } from '@japhub/shared';
import { useJapTalksHeaderOverride } from '../contexts/JapTalksHeaderContext';

const CHAT_PRESET_KEY = 'japtalks-conversas-chat-preset';

type ThreadId = string;

export type ChatColorPresetId = 'default' | 'japhub' | 'zinc' | 'stone' | 'slate' | 'emerald';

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
];

const MOCK_CONTACTS: MockContact[] = [
  { id: 'c1', name: 'Ana Paula Ferreira', role: 'Gerente de loja', online: true, lastPreview: 'Te enviei o relatório em anexo.', time: '11:05' },
  { id: 'c2', name: 'Carlos Mendes', role: 'Logística', online: false, lastPreview: 'Ok, aguardo o retorno do CD.', time: '09:41' },
  { id: 'c3', name: 'Juliana Costa', role: 'Diretoria', online: true, lastPreview: 'Podemos adiantar para quinta?', time: '08:12' },
  { id: 'c4', name: 'Roberto Nunes', role: 'TI', online: false, lastPreview: 'Acesso liberado ao sistema.', time: 'Sex' },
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

  const messages = MOCK_MESSAGES[selectedId] ?? [
    { author: 'Sistema', text: 'Selecione um grupo ou contato à esquerda.', time: '' },
  ];

  const ChatToolbar = ({ className }: { className?: string }) => (
    <div className={clsx('relative flex items-center justify-end gap-0.5', className)}>
      {!chatExpanded ? (
        <button
          type="button"
          className={iconBtn}
          onClick={() => {
            setSettingsOpen(false);
            setChatExpanded(true);
          }}
          title="Expandir só o chat"
          aria-label="Expandir só o chat"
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
              'absolute right-0 top-full z-[60] mt-1 w-[min(calc(100vw-2rem),17rem)] rounded-xl border border-zinc-200/80 bg-white p-3 shadow-card',
              DesignTokens.layer.dropdown,
            )}
            role="dialog"
            aria-label="Cores do chat"
          >
            <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, DesignTokens.text.secondary, 'mb-2')}>
              Cor do chat
            </p>
            <div className="grid grid-cols-3 gap-2">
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
                  <span className={clsx(DesignTokens.typography.bodySmall, 'text-center text-japhub-gray-dark')}>
                    {p.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-[min(100%,1280px)]">
      <div
        className={clsx(
          'flex min-h-[min(720px,calc(100dvh-12rem))] flex-1 flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-japhub-gray-light shadow-card lg:flex-row',
        )}
      >
        {!chatExpanded ? (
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
        ) : null}

        <section
          className={clsx(
            'flex min-h-[420px] min-w-0 flex-1 flex-col transition-colors duration-200',
            presetClasses.chatArea,
            chatExpanded ? 'rounded-2xl' : 'lg:rounded-r-2xl',
          )}
        >
          {chatExpanded ? (
            <ChatToolbar className={clsx('shrink-0 border-b border-zinc-200/60', DesignTokens.spacing.pxMedium, DesignTokens.spacing.py)} />
          ) : null}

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
        </section>
      </div>
    </div>
  );
}
