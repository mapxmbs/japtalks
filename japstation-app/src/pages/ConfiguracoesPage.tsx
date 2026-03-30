import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { Users, Shield, Plug, User, ChevronRight, ListChecks, Cake, Building2, Smile, X } from 'lucide-react';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { DesignTokens } from '@/constants/designTokens';
import clsx from 'clsx';
import { PageToolbar } from '@/components/layout/PageToolbar';
import { ConfigMembrosPage } from '@/pages/configuracoes/ConfigMembrosPage';
import { ConfigPermissoesPage } from '@/pages/configuracoes/ConfigPermissoesPage';
import { ConfigIntegracoesPage } from '@/pages/configuracoes/ConfigIntegracoesPage';
import { ConfigPerfilPage } from '@/pages/configuracoes/ConfigPerfilPage';
import { ConfigCamposPage } from '@/pages/configuracoes/ConfigCamposPage';
import { LoadingView } from '@/components/ui/LoadingView';
import { teamService } from '@/services/team.service';
import { isJapStationElevatedUser } from '@/utils/japstationRoles';

type Section = {
  id: string;
  path: string;
  label: string;
  icon: typeof Users;
  desc: string;
  iconBg: string;
  iconColor: string;
};

/** Só admin/head (papel elevado na plataforma). */
const JAPSTATION_MEMBROS_SECTION: Section = {
  id: 'membros',
  path: 'membros',
  label: 'Membros',
  icon: Users,
  desc: 'Quem acessa o JapStation, perfis e convites (admin e head).',
  iconBg: 'bg-violet-100',
  iconColor: 'text-violet-700',
};

const ADMIN_SECTIONS: Section[] = [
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

interface PersonalInfo {
  apelido: string;
  dataAniversario: string;
  dataInicioEmpresa: string;
  status: string;
}

function usePersonalInfo(userId: string | undefined) {
  const [info, setInfo] = useState<PersonalInfo | null>(null);

  useEffect(() => {
    if (!userId) return;
    teamService.getOwnProfile()
      .then((res) => {
        const data = (res.data as { data?: any })?.data;
        if (data) {
          setInfo({
            apelido: data.apelido || '',
            dataAniversario: data.dataAniversario ? data.dataAniversario.slice(0, 10) : '',
            dataInicioEmpresa: data.dataInicioEmpresa ? data.dataInicioEmpresa.slice(0, 10) : '',
            status: data.statusMessage || '',
          });
        } else {
          setInfo({ apelido: '', dataAniversario: '', dataInicioEmpresa: '', status: '' });
        }
      })
      .catch(() => {
        setInfo({ apelido: '', dataAniversario: '', dataInicioEmpresa: '', status: '' });
      });
  }, [userId]);

  return info;
}

function calculateTimeAtCompany(startDate: string): string {
  if (!startDate) return '';
  const start = new Date(startDate);
  const now = new Date();
  const diffDays = Math.floor(Math.abs(now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 30) return `${diffDays} ${diffDays === 1 ? 'dia' : 'dias'}`;
  if (diffDays < 365) {
    const m = Math.floor(diffDays / 30);
    return `${m} ${m === 1 ? 'mês' : 'meses'}`;
  }
  const y = Math.floor(diffDays / 365);
  const rm = Math.floor((diffDays % 365) / 30);
  return rm === 0
    ? `${y} ${y === 1 ? 'ano' : 'anos'}`
    : `${y} ${y === 1 ? 'ano' : 'anos'} e ${rm} ${rm === 1 ? 'mês' : 'meses'}`;
}

function ProfilePopover({ user, info, onClose }: { user: any; info: PersonalInfo | null; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  const tempoEmpresa = info?.dataInicioEmpresa ? calculateTimeAtCompany(info.dataInicioEmpresa) : null;

  return (
    <div
      ref={ref}
      className={clsx(
        'absolute right-0 top-full mt-2 z-50 w-80 rounded-2xl bg-white p-5 shadow-xl border border-zinc-100',
        DesignTokens.animation.transition
      )}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <User className="h-5 w-5" strokeWidth={2} />
          </div>
          <div>
            <p className={clsx(DesignTokens.typography.label, 'text-zinc-900')}>{user?.name || '—'}</p>
            <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500')}>{user?.email || '—'}</p>
          </div>
        </div>
        <button type="button" onClick={onClose} className={DesignTokens.projectTab.iconBtn}>
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-3 border-t border-zinc-100 pt-4">
        {info?.apelido && (
          <div className="flex items-center gap-2.5">
            <Smile className="h-4 w-4 text-zinc-400 shrink-0" strokeWidth={2} />
            <div>
              <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500')}>Apelido</p>
              <p className={clsx(DesignTokens.typography.body, 'text-zinc-900')}>{info.apelido}</p>
            </div>
          </div>
        )}
        {info?.dataAniversario && (
          <div className="flex items-center gap-2.5">
            <Cake className="h-4 w-4 text-zinc-400 shrink-0" strokeWidth={2} />
            <div>
              <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500')}>Aniversário</p>
              <p className={clsx(DesignTokens.typography.body, 'text-zinc-900')}>
                {new Date(info.dataAniversario + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })}
              </p>
            </div>
          </div>
        )}
        {info?.dataInicioEmpresa && (
          <div className="flex items-center gap-2.5">
            <Building2 className="h-4 w-4 text-zinc-400 shrink-0" strokeWidth={2} />
            <div>
              <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500')}>Na empresa</p>
              <p className={clsx(DesignTokens.typography.body, 'text-zinc-900')}>{tempoEmpresa}</p>
            </div>
          </div>
        )}
        {info?.status && (
          <div className="flex items-start gap-2.5 pt-1 border-t border-zinc-50">
            <Smile className="h-4 w-4 text-zinc-400 shrink-0 mt-0.5" strokeWidth={2} />
            <div>
              <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500')}>Status</p>
              <p className={clsx(DesignTokens.typography.body, 'text-zinc-700 italic')}>"{info.status}"</p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-zinc-100">
        <Link
          to="/configuracoes/perfil"
          onClick={onClose}
          className={clsx(DesignTokens.button.ghost, '!text-xs w-full justify-center')}
        >
          Editar perfil
        </Link>
      </div>
    </div>
  );
}

function ConfiguracoesHome() {
  const { user, isReady } = useAuthGuard();
  const isAdminOrGerente = useIsAdminOrGerente();
  const canManageJapStationMembros = useMemo(() => isJapStationElevatedUser(user), [user]);
  const personalInfo = usePersonalInfo(user?.id);
  const [search, setSearch] = useState('');
  const [showProfile, setShowProfile] = useState(false);

  const adminSections = [
    ...(canManageJapStationMembros ? [JAPSTATION_MEMBROS_SECTION] : []),
    ...(isAdminOrGerente ? ADMIN_SECTIONS : []),
  ];
  const userSections = USER_SECTIONS;

  const filteredAdmin = adminSections.filter(
    (s) =>
      !search ||
      s.label.toLowerCase().includes(search.toLowerCase()) ||
      s.desc.toLowerCase().includes(search.toLowerCase())
  );
  const filteredUser = userSections.filter(
    (s) =>
      !search ||
      s.label.toLowerCase().includes(search.toLowerCase()) ||
      s.desc.toLowerCase().includes(search.toLowerCase())
  );

  if (!isReady) {
    return (
      <div className={clsx(DesignTokens.projectTab.card)}>
        <LoadingView variant="embedded" message="Carregando configurações…" />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col w-full">
      <PageToolbar
        searchPlaceholder="Buscar configuração..."
        searchValue={search}
        onSearchChange={setSearch}
        rightActions={
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowProfile((v) => !v)}
              className={clsx(
                DesignTokens.projectTab.iconBtn,
                showProfile && '!bg-zinc-900 !text-white'
              )}
              title="Meu perfil"
              aria-label="Meu perfil"
            >
              <User className="h-4 w-4" strokeWidth={2} />
            </button>
            {showProfile && (
              <ProfilePopover
                user={user}
                info={personalInfo}
                onClose={() => setShowProfile(false)}
              />
            )}
          </div>
        }
      />

      <div className="flex flex-1 items-center justify-center py-6">
        <div className="w-full max-w-4xl space-y-10">
          {filteredAdmin.length > 0 && (
            <section aria-labelledby="config-admin-heading">
              <h2
                id="config-admin-heading"
                className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-4 text-zinc-500')}
              >
                Equipe e governança
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredAdmin.map((s) => (
                  <ConfigCard key={s.id} section={s} to={`/configuracoes/${s.path}`} />
                ))}
              </div>
            </section>
          )}

          {filteredUser.length > 0 && (
            <section aria-labelledby="config-user-heading">
              <h2
                id="config-user-heading"
                className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-4 text-zinc-500')}
              >
                Sua conta
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredUser.map((s) => (
                  <ConfigCard key={s.id} section={s} to={`/configuracoes/${s.path}`} />
                ))}
              </div>
            </section>
          )}

          {filteredAdmin.length === 0 && filteredUser.length === 0 && search && (
            <div className="text-center py-12">
              <p className={clsx(DesignTokens.typography.body, 'text-zinc-500')}>
                Nenhuma configuração encontrada para "{search}"
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ConfiguracoesPage() {
  return (
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0')}>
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
