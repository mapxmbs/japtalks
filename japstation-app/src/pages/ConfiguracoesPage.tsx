import React, { useMemo } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Users, Shield, Plug, User, ChevronRight, ListChecks } from 'lucide-react';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { DesignTokens } from '@/constants/designTokens';
import clsx from 'clsx';
import { ConfigMembrosPage } from '@/pages/configuracoes/ConfigMembrosPage';
import { ConfigPermissoesPage } from '@/pages/configuracoes/ConfigPermissoesPage';
import { ConfigIntegracoesPage } from '@/pages/configuracoes/ConfigIntegracoesPage';
import { ConfigPerfilPage } from '@/pages/configuracoes/ConfigPerfilPage';
import { ConfigCamposPage } from '@/pages/configuracoes/ConfigCamposPage';
import { Skeleton } from '@/components/ui/Skeleton';

type Section = {
  id: string;
  path: string;
  label: string;
  icon: typeof Users;
  desc: string;
  iconBg: string;
  iconColor: string;
};

const ADMIN_SECTIONS: Section[] = [
  {
    id: 'membros',
    path: 'membros',
    label: 'Membros',
    icon: Users,
    desc: 'Quem acessa o JapStation, perfis e status de convite.',
    iconBg: 'bg-violet-100',
    iconColor: 'text-violet-700',
  },
  {
    id: 'permissoes',
    path: 'permissoes',
    label: 'Permissões',
    icon: Shield,
    desc: 'Matriz por perfil: Admin, Gerente, Membro e Visualizador.',
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-800',
  },
  {
    id: 'campos',
    path: 'campos',
    label: 'Campos customizados',
    icon: ListChecks,
    desc: 'Campos globais aplicados aos projetos e regras de quem edita.',
    iconBg: 'bg-sky-100',
    iconColor: 'text-sky-800',
  },
];

const USER_SECTIONS: Section[] = [
  {
    id: 'perfil',
    path: 'perfil',
    label: 'Meu perfil',
    icon: User,
    desc: 'Apelido, datas e mensagem de status visível ao time.',
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-800',
  },
  {
    id: 'integracoes',
    path: 'integracoes',
    label: 'Integrações',
    icon: Plug,
    desc: 'Slack, Google Calendar e Google Drive (quando disponíveis).',
    iconBg: 'bg-zinc-200',
    iconColor: 'text-zinc-800',
  },
];

function useIsAdminOrGerente() {
  const { user } = useAuthGuard();
  return useMemo(() => {
    if (!user) return false;
    const role = (user.role || '').toUpperCase();
    const email = (user.email || '').toLowerCase();
    const name = (user.name || '').toLowerCase();
    if (email === 'admin@japura.com.br' || email.includes('admin')) return true;
    return (
      role === 'ADMIN' ||
      role === 'GERENTE' ||
      role === 'HEAD' ||
      role === 'ADMINISTRADOR' ||
      name.includes('admin') ||
      name.includes('gerente')
    );
  }, [user]);
}

function ConfigCard({ section, to }: { section: Section; to: string }) {
  const Icon = section.icon;
  return (
    <Link
      to={to}
      className={clsx(
        'group relative flex items-start gap-4 rounded-2xl border-0 bg-zinc-50/90 p-5 shadow-sm',
        DesignTokens.animation.transition,
        'hover:bg-white hover:shadow-md hover:-translate-y-0.5'
      )}
    >
      <div
        className={clsx(
          'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl',
          section.iconBg,
          section.iconColor,
          DesignTokens.animation.transition,
          'group-hover:scale-105'
        )}
      >
        <Icon className="h-6 w-6" strokeWidth={2} />
      </div>
      <div className="min-w-0 flex-1 pt-0.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className={clsx(DesignTokens.typography.cardTitle, 'text-lg text-zinc-900')}>{section.label}</h3>
          <ChevronRight
            className={clsx(
              'h-5 w-5 shrink-0 text-zinc-400',
              DesignTokens.animation.transition,
              'group-hover:text-zinc-900'
            )}
            aria-hidden
          />
        </div>
        <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1.5 leading-relaxed text-zinc-600')}>
          {section.desc}
        </p>
      </div>
    </Link>
  );
}

function ConfiguracoesHome() {
  const { user, isReady } = useAuthGuard();
  const isAdminOrGerente = useIsAdminOrGerente();

  const adminSections = isAdminOrGerente ? ADMIN_SECTIONS : [];
  const userSections = USER_SECTIONS;

  if (!isReady) {
    return (
      <div className={clsx(DesignTokens.projectTab.card, 'space-y-6')}>
        <Skeleton className="h-8 w-48 max-w-full rounded-lg" />
        <Skeleton className="h-4 w-full max-w-xl rounded-lg" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={clsx(DesignTokens.projectTab.card, 'space-y-10 w-full')}>
      {/* Título principal vem do header (Topbar); aqui só intro + usuário */}
      <div className="flex flex-col gap-4 border-b border-zinc-100 pb-8 sm:flex-row sm:items-center sm:justify-between">
        <p className={clsx(DesignTokens.typography.bodySecondary, 'max-w-3xl text-base leading-relaxed')}>
          Central do JapStation: equipe, permissões, campos dos projetos e preferências da sua conta.
        </p>
        {user?.name && (
          <div
            className={clsx(
              'shrink-0 rounded-xl border-0 bg-zinc-50 px-4 py-3 text-right shadow-sm sm:min-w-[220px]',
              DesignTokens.typography.bodySmall
            )}
          >
            <p className="font-medium text-zinc-900">{user.name}</p>
            <p className="truncate text-zinc-500">{user.email ?? '—'}</p>
          </div>
        )}
      </div>

      {adminSections.length > 0 && (
        <section aria-labelledby="config-admin-heading">
          <h2
            id="config-admin-heading"
            className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-4 text-zinc-500')}
          >
            Equipe e governança
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {adminSections.map((s) => (
              <ConfigCard key={s.id} section={s} to={`/configuracoes/${s.path}`} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="config-user-heading">
        <h2
          id="config-user-heading"
          className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-4 text-zinc-500')}
        >
          Sua conta
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {userSections.map((s) => (
            <ConfigCard key={s.id} section={s} to={`/configuracoes/${s.path}`} />
          ))}
        </div>
      </section>
    </div>
  );
}

export function ConfiguracoesPage() {
  const location = useLocation();
  const isHome = location.pathname.replace(/\/$/, '') === '/configuracoes';

  return (
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0', !isHome && 'pt-0')}>
      {!isHome && (
        <div className="mb-6">
          <Link
            to="/configuracoes"
            className={clsx(
              DesignTokens.typography.bodySmall,
              'inline-flex items-center gap-1 font-medium text-zinc-600 hover:text-zinc-900'
            )}
          >
            ← Voltar às configurações
          </Link>
        </div>
      )}
      <Routes>
        <Route index element={<ConfiguracoesHome />} />
        <Route path="membros" element={<ConfigMembrosPage />} />
        <Route path="permissoes" element={<ConfigPermissoesPage />} />
        <Route path="campos" element={<ConfigCamposPage />} />
        <Route path="integracoes" element={<ConfigIntegracoesPage />} />
        <Route path="perfil" element={<ConfigPerfilPage />} />
      </Routes>
    </div>
  );
}
