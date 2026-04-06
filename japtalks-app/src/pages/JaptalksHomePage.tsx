import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import { getUser } from '@japhub/shared';
import { INICIO_SUBITEMS, INICIO_SUBITEM_ICONS, JAPTALKS_NAV, JAPTALKS_NAV_ICONS } from '../config/japtalksRoutes';

export function JaptalksHomePage() {
  const user = getUser();
  const name = typeof user?.name === 'string' ? user.name.split(' ')[0] : 'Colaborador';
  const isAdmin = user?.role === 'admin';
  const restNav = JAPTALKS_NAV.filter((item) => !item.adminOnly || isAdmin);

  return (
    <div className="space-y-8 animate-fade-in">
      <section
        className={clsx(
          'relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-card sm:p-8',
        )}
      >
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-[0.07]"
          style={{ background: 'radial-gradient(circle at center, #202121 0%, transparent 70%)' }}
          aria-hidden
        />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-japhub-gray-medium">
              Início
            </p>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-japhub-gray-dark sm:text-[28px]">
              Olá, {name}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-japhub-gray-medium">
              Central da comunicação interna. Abra <strong className="font-semibold text-japhub-gray-dark">Início</strong> na
              barra lateral para acessar conversas, ligações, diretório e mais — tudo no padrão JAPHub.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 rounded-xl border border-zinc-200/80 bg-japhub-gray-light px-4 py-3 text-sm text-japhub-gray-dark">
            <Sparkles className="h-5 w-5 shrink-0 text-japhub-gray-dark" strokeWidth={2} aria-hidden />
            <span className="font-medium">JapTalks</span>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">
          Acesso rápido — Início
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {INICIO_SUBITEMS.map((item) => {
            const Icon = INICIO_SUBITEM_ICONS[item.iconKey];
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className={clsx(
                    'glass-card group flex h-full min-h-[100px] flex-col justify-between p-5 transition-all duration-200',
                    'hover:border-zinc-300 hover:shadow-card-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-japhub-gray-dark',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-japhub-gray-light text-japhub-gray-dark">
                      <Icon className="h-5 w-5" strokeWidth={2} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-japhub-gray-dark">{item.label}</span>
                      <p className="mt-1 text-xs leading-snug text-japhub-gray-medium line-clamp-2">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-japhub-gray-dark opacity-0 transition-opacity group-hover:opacity-100">
                    Abrir
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">
          Outros atalhos
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {restNav.map((item) => {
            const Icon = JAPTALKS_NAV_ICONS[item.iconKey];
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className={clsx(
                    'glass-card group flex h-full min-h-[100px] flex-col justify-between p-5 transition-all duration-200',
                    'hover:border-zinc-300 hover:shadow-card-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-japhub-gray-dark',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-japhub-gray-light text-japhub-gray-dark">
                      <Icon className="h-5 w-5" strokeWidth={2} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-japhub-gray-dark">{item.label}</span>
                      <p className="mt-1 text-xs leading-snug text-japhub-gray-medium line-clamp-2">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-japhub-gray-dark opacity-0 transition-opacity group-hover:opacity-100">
                    Abrir
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-2xl border border-dashed border-zinc-300/80 bg-white/60 p-6 text-center sm:p-8">
        <p className="text-sm text-japhub-gray-medium">
          Em breve: canais, threads e integrações. Use a sidebar para expandir <strong className="font-medium text-japhub-gray-dark">Início</strong> e navegar entre as secções.
        </p>
      </section>
    </div>
  );
}
