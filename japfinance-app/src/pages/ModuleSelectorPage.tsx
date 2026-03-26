import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet, Building2, type LucideIcon } from 'lucide-react';
import clsx from 'clsx';
import { useModuleSidebar } from '../hooks/useModuleSidebar';
import { DesignTokens, LoadingSpinner } from '@japhub/shared';

const MODULE_ICONS: Record<string, LucideIcon> = {
  jappay: Wallet,
  'cost-centers': Building2,
};

/** Fundos pastel — alinhados aos MetricCards do JapStation */
const MODULE_CARD_BG: Record<string, string> = {
  jappay: 'bg-blue-200/95 backdrop-blur-sm',
  'cost-centers': 'bg-violet-200/95 backdrop-blur-sm',
};

const MODULE_DESCRIPTIONS: Record<string, string> = {
  jappay: 'Fluxo integrado de contas a pagar, compliance e dashboard financeiro.',
  'cost-centers': 'Visão do gestor por departamento, saldos e orçamentos.',
};

export const ModuleSelectorPage: React.FC = () => {
  const navigate = useNavigate();
  const { filteredModules, getFirstAvailableRoute, isLoading } = useModuleSidebar();

  const handleModuleClick = (moduleId: string) => {
    const module = filteredModules.find((m) => m.id === moduleId);
    if (module) {
      navigate(getFirstAvailableRoute(module));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[280px] bg-japhub-gray-light rounded-xl border border-zinc-200">
        <div className="flex flex-col items-center gap-3">
          <LoadingSpinner size="md" color="gray" />
          <p className={clsx(DesignTokens.typography.bodySmall, '!font-medium !text-japhub-gray-medium')}>
            Carregando módulos...
          </p>
        </div>
      </div>
    );
  }

  if (filteredModules.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-[#ffffff] shadow-card p-8 sm:p-10 text-center">
        <div className="w-14 h-14 rounded-xl bg-japhub-gray-light border border-zinc-200 flex items-center justify-center mx-auto mb-4">
          <Wallet className="w-7 h-7 text-japhub-gray-medium" strokeWidth={2} />
        </div>
        <h2 className={clsx(DesignTokens.typography.pageTitle, '!text-japhub-text mb-2')}>
          Sem acesso aos módulos
        </h2>
        <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium max-w-md mx-auto')}>
          Você não tem permissão para acessar nenhum módulo. Entre em contato com o administrador do sistema.
        </p>
      </div>
    );
  }

  return (
    <div className={clsx(DesignTokens.spacing.section)}>
      <section>
        <h2 className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-4')}>
          Selecione um módulo
        </h2>
        <p className={clsx(DesignTokens.typography.bodySmall, 'mb-6 max-w-2xl')}>
          Escolha o módulo que deseja acessar
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
          {filteredModules.map((module) => {
            const Icon = MODULE_ICONS[module.id] || Wallet;
            const cardBg = MODULE_CARD_BG[module.id] ?? 'bg-slate-200/95 backdrop-blur-sm';
            const description = MODULE_DESCRIPTIONS[module.id] || '';

            return (
              <button
                key={module.id}
                type="button"
                onClick={() => handleModuleClick(module.id)}
                className={clsx(
                  'relative flex min-h-[8rem] flex-col items-start rounded-3xl border-0 p-6 text-left shadow-card transition-all duration-200',
                  DesignTokens.animation.transition,
                  'hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1',
                  cardBg
                )}
              >
                <span className="absolute right-3 top-3 opacity-80" aria-hidden>
                  <Icon className="h-5 w-5 text-zinc-700" strokeWidth={2} />
                </span>
                <p className={clsx(DesignTokens.typography.sectionSubtitle, 'pr-8')}>
                  Módulo
                </p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-zinc-900">{module.label}</p>
                <p className={clsx(DesignTokens.typography.cardSubtitle, 'mt-2 line-clamp-3')}>
                  {description}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
