import { useState, useEffect, useMemo, type ComponentType } from 'react';
import { ClipboardCheck, DollarSign, FileText, Gavel, LayoutDashboard, Receipt, Scale, Shield, ArrowDownToLine, ArrowLeft, Lock } from 'lucide-react';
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
import { useNavigate, useSearchParams } from 'react-router-dom';

const SECTION_ORDER = ['dashboard', 'titulos', 'collection', 'recebiveis', 'conciliacao', 'baixas', 'serasa', 'juridico', 'auditoria'] as const;

/** Sub-rotas do Painel do Usuário (Cobrança) — voltar só remove `collectionView`, mantém `section=collection`. */
const USER_PANEL_COLLECTION_VIEWS = new Set(['fila', 'relatorios', 'metas', 'notas', 'dashboard']);

function isUserPanelCollectionView(v: string | null): boolean {
  return v != null && USER_PANEL_COLLECTION_VIEWS.has(v);
}

/** Sub-rotas do Painel do Admin (Cobrança): mural, dashboard admin, relatórios, colaboradores, régua. */
const ADMIN_PANEL_COLLECTION_VIEWS = new Set([
  'avisos',
  'admin-dashboard',
  'admin-relatorios',
  'admin-colaboradores',
  'admin-regua',
]);

function isAdminPanelCollectionView(v: string | null): boolean {
  return v != null && ADMIN_PANEL_COLLECTION_VIEWS.has(v);
}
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
  const navigate = useNavigate();
  const user = getUser();
  const isAdmin = user?.role === 'admin';
  const canAccessJapReceiveAdmin = (japfinance?.canAccessJapReceiveAdmin ?? false) || isAdmin;
  const canAccessCobranca = (japfinance?.canAccessJapReceive ?? false) || (japfinance?.canAccessJapReceiveAdmin ?? false) || isAdmin;

  const [searchParams, setSearchParams] = useSearchParams();
  const sectionFromQuery = searchParams.get('section');
  const collectionView = searchParams.get('collectionView');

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

  const handleSelectSection = (sectionId: string, allowed: boolean) => {
    if (!allowed) return;
    setActiveSection(sectionId);
    // Mantém URL compatível com o menu lateral (/japreceive?section=...)
    setSearchParams({ section: sectionId });
  };

  const handleBackToSelection = () => {
    setActiveSection(null);
    // Remove o query string para voltar ao modo "Selecione uma seção"
    setSearchParams({});
    // Mantém rota limpa sem forçar recarregamento
    navigate('/japreceive', { replace: true });
  };

  const handleTopBack = () => {
    if (activeSection === 'collection' && isUserPanelCollectionView(collectionView)) {
      const next = new URLSearchParams(searchParams);
      next.delete('collectionView');
      setSearchParams(next);
      return;
    }
    if (activeSection === 'collection' && isAdminPanelCollectionView(collectionView)) {
      const next = new URLSearchParams(searchParams);
      next.delete('collectionView');
      setSearchParams(next);
      return;
    }
    handleBackToSelection();
  };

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
            {SECTION_ORDER.map((sectionId) => {
              const meta = SECTION_META[sectionId];
              const Icon = meta.icon;
              const allowed = allowedSectionIds.includes(sectionId);

              return (
                <button
                  key={sectionId}
                  type="button"
                  disabled={!allowed}
                  onClick={() => handleSelectSection(sectionId, allowed)}
                  className={[
                    'relative w-full text-center rounded-2xl border p-5 shadow-card transition-all duration-200 focus:outline-none focus:ring-2',
                    allowed
                      ? 'border-gray-200 bg-white focus:ring-japhub-gray-dark/20 hover:shadow-md hover:-translate-y-0.5'
                      : 'border-gray-200 bg-gray-100 opacity-60 cursor-not-allowed focus:ring-transparent',
                  ].join(' ')}
                  aria-disabled={!allowed}
                >
                  {!allowed && (
                    <div className="absolute top-3 right-3">
                      <div className="w-7 h-7 rounded-full bg-white/60 flex items-center justify-center border border-gray-200">
                        <Lock className="w-4 h-4 text-gray-600" />
                      </div>
                    </div>
                  )}

                  <div className="flex justify-center mb-4 relative">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-japhub-gray-light shadow-sm">
                      <Icon className={allowed ? 'w-6 h-6 text-japhub-gray-dark' : 'w-6 h-6 text-japhub-gray-dark/60'} />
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
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={handleTopBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-japhub-gray-medium hover:text-japhub-black transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            {activeSection === 'collection' && isUserPanelCollectionView(collectionView)
              ? 'Voltar Para o Painel do Usuário'
              : activeSection === 'collection' && isAdminPanelCollectionView(collectionView)
                ? 'Voltar para o painel do admin'
                : 'Voltar para seleção de seção'}
          </button>
          {selectedMeta && activeSection !== 'collection' && activeSection !== 'titulos' && (
            <h3 className="text-2xl font-bold text-japhub-black">{selectedMeta.label}</h3>
          )}
          <div>{renderContent()}</div>
        </div>
      )}
    </section>
  );
}
