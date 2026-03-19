import { useState, useEffect, useMemo, type ComponentType } from 'react';
import { ClipboardCheck, DollarSign, FileText, Gavel, LayoutDashboard, Receipt, Scale, Shield, ArrowDownToLine, ArrowLeft } from 'lucide-react';
import { getUser } from '@japhub/shared';
import { AdminDashboard } from '../components/AdminDashboard';
import { AdminCollectionPanel } from '../components/AdminCollectionPanel';
import { UserCollectionPanel } from '../components/UserCollectionPanel';
import { TitulosPanel } from '../components/TitulosPanel';
import { RecebiveisPanel } from '../components/RecebiveisPanel';
import { ConciliacaoBancariaPanel } from '../components/ConciliacaoBancariaPanel';
import { BaixasPanel } from '../components/BaixasPanel';
import { SerasaPanel } from '../components/SerasaPanel';
import { JuridicoPanel } from '../components/JuridicoPanel';
import { AuditoriaPanel } from '../components/AuditoriaPanel';
import { EmDesenvolvimentoView } from '../components/EmDesenvolvimentoView';
import { AccessDenied } from '../../../components/ui/AccessDenied';
import { useModulePermissionsForSidebar } from '../../../hooks/useModulePermissionsForSidebar';
import { useSearchParams } from 'react-router-dom';

const SECTION_ORDER = ['dashboard', 'titulos', 'collection', 'recebiveis', 'conciliacao', 'baixas', 'serasa', 'juridico', 'auditoria'] as const;
const SECTION_META: Record<string, { label: string; description: string; icon: ComponentType<{ className?: string }> }> = {
  dashboard: { label: 'Dashboard', description: 'Visão geral de cobrança e desempenho.', icon: LayoutDashboard },
  titulos: { label: 'Títulos', description: 'Gestão dos títulos e status atuais.', icon: FileText },
  collection: { label: 'Cobrança', description: 'Painel operacional de cobrança.', icon: DollarSign },
  recebiveis: { label: 'Recebíveis', description: 'Acompanhamento de recebíveis.', icon: Receipt },
  conciliacao: { label: 'Conciliação', description: 'Conciliação financeira e bancária.', icon: Scale },
  baixas: { label: 'Baixas', description: 'Baixas manuais e automáticas.', icon: ArrowDownToLine },
  serasa: { label: 'Serasa', description: 'Consulta e tratamento de risco.', icon: Shield },
  juridico: { label: 'Jurídico', description: 'Casos e encaminhamentos jurídicos.', icon: Gavel },
  auditoria: { label: 'Auditoria', description: 'Trilhas e conferências de processo.', icon: ClipboardCheck },
};

/**
 * Página única do JAPReceive.
 * - Cobrança: Admin vê AdminCollectionPanel, Usuário (cobrador) vê UserCollectionPanel (não muda).
 * - Dashboard, Títulos, Recebíveis, Conciliação, Baixas, Serasa, Jurídico, Auditoria: permissão por rota (igual JAPPay).
 */
export function JapReceiveLandingPage() {
  const { japfinance, isLoading } = useModulePermissionsForSidebar();
  const user = getUser();
  const isAdmin = user?.role === 'admin';
  const canAccessJapReceiveAdmin = (japfinance?.canAccessJapReceiveAdmin ?? false) || isAdmin;
  const canAccessCobranca = (japfinance?.canAccessJapReceive ?? false) || (japfinance?.canAccessJapReceiveAdmin ?? false) || isAdmin;

  const [searchParams] = useSearchParams();
  const sectionFromQuery = searchParams.get('section');

  const allowedSectionIds = useMemo(() => {
    if (isAdmin) return [...SECTION_ORDER];
    if (!japfinance) return [];
    const ids: string[] = [];
    if (japfinance.canAccessJapReceiveDashboard) ids.push('dashboard');
    if (japfinance.canAccessJapReceiveTitulos) ids.push('titulos');
    if (canAccessCobranca) ids.push('collection');
    if (japfinance.canAccessJapReceiveRecebiveis) ids.push('recebiveis');
    if (japfinance.canAccessJapReceiveConciliacao) ids.push('conciliacao');
    if (japfinance.canAccessJapReceiveBaixas) ids.push('baixas');
    if (japfinance.canAccessJapReceiveSerasa) ids.push('serasa');
    if (japfinance.canAccessJapReceiveJuridico) ids.push('juridico');
    if (japfinance.canAccessJapReceiveAuditoria) ids.push('auditoria');
    return ids;
  }, [japfinance, isAdmin, canAccessCobranca]);

  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    // Quando navega pelo menu lateral (/japreceive?section=...),
    // abre direto a seção correspondente.
    if (sectionFromQuery) setActiveSection(sectionFromQuery);
  }, [sectionFromQuery]);

  useEffect(() => {
    // Se veio em /japreceive sem query, evita ficar preso na tela de seleção.
    // Prioridade: Cobrança; fallback: primeira seção permitida.
    if (isLoading) return;
    if (sectionFromQuery) return;
    if (activeSection) return;
    if (!allowedSectionIds.length) return;

    if (allowedSectionIds.includes('collection')) {
      setActiveSection('collection');
      return;
    }

    const firstAllowed = SECTION_ORDER.find((id) => allowedSectionIds.includes(id));
    if (firstAllowed) setActiveSection(firstAllowed);
  }, [activeSection, allowedSectionIds, isLoading, sectionFromQuery]);

  useEffect(() => {
    if (isLoading) return;
    if (allowedSectionIds.length === 0) {
      setActiveSection(null);
      return;
    }
    if (activeSection && !allowedSectionIds.includes(activeSection)) {
      setActiveSection(null);
    }
  }, [isLoading, allowedSectionIds, activeSection]);

  const hasAccessToCurrentSection = !!activeSection && allowedSectionIds.includes(activeSection);
  const orderedSections = SECTION_ORDER.filter((sectionId) => allowedSectionIds.includes(sectionId));

  const renderContent = () => {
    if (!activeSection) {
      return null;
    }
    if (!hasAccessToCurrentSection) {
      return <AccessDenied message="Sem permissão para esta seção." />;
    }
    switch (activeSection) {
      case 'dashboard':
        return <AdminDashboard onNavigate={setActiveSection} />;
      case 'titulos':
        return <TitulosPanel />;
      case 'recebiveis':
        return <RecebiveisPanel onNavigate={setActiveSection} />;
      case 'conciliacao':
        return <ConciliacaoBancariaPanel onNavigate={setActiveSection} />;
      case 'baixas':
        return <BaixasPanel onNavigate={setActiveSection} />;
      case 'serasa':
        return <SerasaPanel onNavigate={setActiveSection} />;
      case 'juridico':
        return <JuridicoPanel onNavigate={setActiveSection} />;
      case 'auditoria':
        return <AuditoriaPanel onNavigate={setActiveSection} />;
      case 'collection':
        return canAccessJapReceiveAdmin ? <AdminCollectionPanel /> : <UserCollectionPanel />;
      default:
        return <EmDesenvolvimentoView />;
    }
  };

  if (!isLoading && orderedSections.length === 0) {
    return <AccessDenied message="Sem permissão para acessar o JAPReceive." />;
  }

  const selectedMeta = activeSection ? SECTION_META[activeSection] : null;

  return (
    <section className="space-y-4">
      {!activeSection ? (
        <>
          <div>
            <h2 className="text-[30px] leading-tight font-extrabold tracking-tight text-japhub-black">
              Selecione uma seção
            </h2>
            <p className="text-sm text-japhub-gray-medium mt-1">
              Acesse os painéis do JAPReceive no mesmo padrão dos outros módulos.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {orderedSections.map((sectionId) => {
              const meta = SECTION_META[sectionId];
              const Icon = meta.icon;
              return (
                <button
                  key={sectionId}
                  type="button"
                  onClick={() => setActiveSection(sectionId)}
                  className="w-full text-center rounded-2xl border border-gray-200 bg-white p-5 shadow-card transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 hover:shadow-md hover:-translate-y-0.5"
                >
                  <div className="flex justify-center mb-4">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-japhub-gray-light shadow-sm">
                      <Icon className="w-6 h-6 text-japhub-gray-dark" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold text-japhub-black mb-1">{meta.label}</h3>
                  <p className="text-sm text-japhub-gray-medium leading-relaxed">{meta.description}</p>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setActiveSection(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-japhub-gray-medium hover:text-japhub-black transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para seleção de seção
          </button>
          {selectedMeta && (
            <h3 className="text-2xl font-bold text-japhub-black">{selectedMeta.label}</h3>
          )}
          <div className="pt-1">{renderContent()}</div>
        </div>
      )}
    </section>
  );
}
