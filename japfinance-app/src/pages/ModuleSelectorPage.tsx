import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet, Building2, CreditCard, ArrowLeft, Package } from 'lucide-react';
import { useModuleSidebar } from '../hooks/useModuleSidebar';
import { redirectTo } from '@japhub/shared';
import confetti from 'canvas-confetti';

const MODULE_ICONS: Record<string, React.ComponentType<any>> = {
  jappay: Wallet,
  'cost-centers': Building2,
  japreceive: Package,
};

const MODULE_COLORS: Record<string, { gradient: string; border: string; bar: string }> = {
  jappay: {
    gradient: 'linear-gradient(135deg, #C00074 0%, #099268 100%)',
    border: '#C00074',
    bar: 'linear-gradient(135deg, #C00074 0%, #099268 100%)',
  },
  'cost-centers': {
    gradient: 'linear-gradient(135deg, #2563EB 0%, #1E40AF 100%)',
    border: '#2563EB',
    bar: '#2563EB',
  },
  japreceive: {
    gradient: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
    border: '#059669',
    bar: '#059669',
  },
};

const MODULE_DESCRIPTIONS: Record<string, string> = {
  jappay: 'Fluxo integrado de contas a pagar, compliance e dashboard financeiro.',
  'cost-centers': 'Visão do gestor por departamento, saldos e orçamentos.',
  japreceive: 'Gestão de cobrança, metas e desempenho de colaboradores.',
};

export const ModuleSelectorPage: React.FC = () => {
  const navigate = useNavigate();
  const { filteredModules, getFirstAvailableRoute, isLoading } = useModuleSidebar();

  const handleModuleClick = (moduleId: string, event: React.MouseEvent<HTMLButtonElement>) => {
    // Cores do confetti baseadas no módulo
    const colors = {
      jappay: ['#C00074', '#8E3B72', '#099268'],
      'cost-centers': ['#2563EB', '#1E40AF', '#3B82F6'],
      japreceive: ['#059669', '#047857', '#10B981'],
    };

    // Capturar a posição do card clicado
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (rect.left + rect.width / 2) / window.innerWidth;
    const y = (rect.top + rect.height / 2) / window.innerHeight;

    // Confetti sutil e elegante a partir do card clicado
    confetti({
      particleCount: 50,
      spread: 70,
      origin: { x, y },
      colors: colors[moduleId as keyof typeof colors] || colors.jappay,
      ticks: 200,
      gravity: 1,
      decay: 0.94,
      startVelocity: 30,
    });

    // Navegar para a primeira rota disponível do módulo
    const firstRoute = getFirstAvailableRoute(
      filteredModules.find((m) => m.id === moduleId)!
    );
    
    setTimeout(() => {
      navigate(firstRoute);
    }, 300);
  };

  const handleReturnToApps = () => {
    redirectTo.apps('japfinance');
  };

  if (isLoading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: 'linear-gradient(135deg, #F0EFEE 0%, #FFFFFF 100%)' }}
      >
        <div className="text-center">
          <p className="text-lg font-medium" style={{ color: '#827F7F' }}>
            Carregando módulos...
          </p>
        </div>
      </div>
    );
  }

  if (filteredModules.length === 0) {
    return (
      <div
        className="min-h-screen p-8"
        style={{ background: 'linear-gradient(135deg, #F0EFEE 0%, #FFFFFF 100%)' }}
      >
        <div className="max-w-6xl mx-auto">
          <div
            className="bg-white rounded-2xl shadow-lg p-12 text-center animate-fade-in-up"
            style={{ border: '1px solid #827F7F' }}
          >
            <div
              className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center"
              style={{ backgroundColor: '#F0EFEE' }}
            >
              <Wallet className="w-10 h-10" style={{ color: '#827F7F' }} />
            </div>
            <h3 className="text-2xl font-bold mb-3" style={{ color: '#000000' }}>
              Sem Acesso aos Módulos
            </h3>
            <p className="text-lg mb-6" style={{ color: '#827F7F' }}>
              Você não tem permissão para acessar nenhum módulo.
              <br />
              Entre em contato com o administrador do sistema.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen p-8"
      style={{ background: 'linear-gradient(135deg, #F0EFEE 0%, #FFFFFF 100%)' }}
    >
      <div className="max-w-6xl mx-auto">
        {/* Breadcrumb - Voltar para apps */}
        <div
          className="mb-6 px-6 py-4 rounded-lg flex items-center justify-between animate-fade-in-up"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #827F7F',
          }}
        >
          <button
            onClick={handleReturnToApps}
            className="flex items-center gap-3 hover:opacity-80 transition-opacity"
          >
            <ArrowLeft className="w-5 h-5" style={{ color: '#827F7F' }} />
            <span style={{ color: '#827F7F' }}>
              Voltar para seleção de aplicativos
            </span>
          </button>
        </div>

        {/* Header */}
        <div className="mb-12 animate-fade-in-up animate-delay-100">
          <h1 className="text-5xl font-bold mb-2" style={{ color: '#000000' }}>
            Selecione um Módulo
          </h1>
          <p className="text-lg" style={{ color: '#827F7F' }}>
            Escolha o módulo que deseja acessar
          </p>
        </div>

        {/* Module Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredModules.map((module, index) => {
            const Icon = MODULE_ICONS[module.id] || Wallet;
            const colors = MODULE_COLORS[module.id] || MODULE_COLORS.jappay;
            const description = MODULE_DESCRIPTIONS[module.id] || '';

            return (
              <button
                key={module.id}
                onClick={(e) => handleModuleClick(module.id, e)}
                className="relative bg-white rounded-2xl shadow-lg p-8 text-center transition-all duration-200 hover:shadow-2xl hover:-translate-y-1 group animate-fade-in-up flex flex-col items-center"
                style={{
                  border: `1px solid ${colors.border}`,
                  animationDelay: `${150 + index * 75}ms`,
                }}
              >
                {/* Ícone */}
                <div
                  className="w-20 h-20 rounded-xl flex items-center justify-center mb-6 shadow-md transition-transform duration-200 group-hover:scale-110"
                  style={{ background: colors.gradient }}
                >
                  <Icon className="w-10 h-10 text-white" />
                </div>

                {/* Conteúdo */}
                <h3 className="text-2xl font-bold mb-2" style={{ color: '#000000' }}>
                  {module.label}
                </h3>
                <p className="text-base" style={{ color: '#827F7F' }}>
                  {description}
                </p>

                {/* Barra inferior de progresso (decorativa) */}
                <div
                  className="absolute bottom-0 left-0 right-0 h-1 rounded-b-2xl transition-transform duration-200 origin-left group-hover:scale-x-100 scale-x-0"
                  style={{ background: colors.bar }}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};









