import { useEffect, useLayoutEffect, useState } from 'react';
import clsx from 'clsx';
import { Send } from 'lucide-react';
import { DesignTokens } from '@japhub/shared';
import { useJapTalksHeaderOverride } from '../contexts/JapTalksHeaderContext';

type ThreadId = string;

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

export function JaptalksConversasPage() {
  const setHeaderOverride = useJapTalksHeaderOverride();
  const [selectedId, setSelectedId] = useState<ThreadId>(() => MOCK_CONTACTS[0]?.id ?? MOCK_GROUPS[0]?.id ?? '');
  const [draft, setDraft] = useState('');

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

  return (
    <div className="mx-auto w-full max-w-[min(100%,1280px)]">
      <div
        className={clsx(
          'flex min-h-[min(720px,calc(100dvh-12rem))] flex-1 flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-japhub-gray-light shadow-card lg:flex-row',
        )}
      >
        {/* Painel de contatos — nomes + prévia (título detalhado no header global) */}
        <aside
          className={clsx(
            DesignTokens.card.base,
            'flex w-full flex-shrink-0 flex-col border-r border-zinc-200/80 lg:max-w-[340px] lg:rounded-l-2xl lg:rounded-r-none',
          )}
        >
          <div className="sidebar-nav-scroll min-h-0 flex-1 overflow-y-auto pt-3">
            {/* Nível 2 — título de secção */}
            <div className={clsx(DesignTokens.spacing.pxMedium, DesignTokens.spacing.py, 'pb-2')}>
              <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, DesignTokens.text.secondary)}>
                Grupos
              </p>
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
                        {/* Nível 4 — nome (label) */}
                        <span className={clsx(DesignTokens.typography.label, 'line-clamp-1 text-japhub-gray-dark')}>
                          {g.name}
                        </span>
                        <time className={clsx(DesignTokens.typography.bodySmall, 'shrink-0 text-japhub-gray-medium')}>
                          {g.time}
                        </time>
                      </div>
                      {/* Nível 4 — prévia da última mensagem */}
                      <p className={clsx(DesignTokens.typography.bodySmall, 'line-clamp-2 text-left text-japhub-gray-medium')}>
                        {g.lastPreview}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className={clsx('border-t border-zinc-200/60', DesignTokens.spacing.pxMedium, DesignTokens.spacing.py, 'pb-2')}>
              <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, DesignTokens.text.secondary)}>
                Contatos
              </p>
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

        <section className="flex min-h-[420px] min-w-0 flex-1 flex-col bg-white lg:rounded-r-2xl">
          <div className="main-scroll-clean min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
            {messages.map((m, i) => (
              <div
                key={`${selectedId}-${i}`}
                className={clsx('flex gap-3', m.self && 'flex-row-reverse')}
              >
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
                    <time className={clsx(DesignTokens.typography.bodySmall, 'mb-1 block text-japhub-gray-medium')}>
                      {m.time}
                    </time>
                  )}
                  <div
                    className={clsx(
                      'inline-block rounded-2xl px-4 py-2.5 text-left',
                      m.self
                        ? clsx('bg-japhub-gray-dark', DesignTokens.typography.body, '!text-white')
                        : clsx(
                            'border border-zinc-200/80 bg-white !text-japhub-gray-dark',
                            DesignTokens.typography.body,
                          ),
                    )}
                  >
                    {m.text}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <footer className={clsx('flex-shrink-0 border-t border-zinc-200/70 bg-japhub-gray-light/50', DesignTokens.spacing.pMedium)}>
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
