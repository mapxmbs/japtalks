import { useState, useEffect, useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { getUser } from '@japhub/shared';
import { AdminCollectionDashboard } from '../components/AdminCollectionDashboard';
import { AdminCollectionPanel } from '../components/AdminCollectionPanel';
import { UserCollectionPanel } from '../components/UserCollectionPanel';
import { TitulosPanel } from '../components/TitulosPanel';
import { RecebiveisPanel } from '../components/RecebiveisPanel';
import { ConciliacaoBancariaPanel } from '../components/ConciliacaoBancariaPanel';
import { BaixasPanel } from '../components/BaixasPanel';
import { SerasaPanel } from '../components/SerasaPanel';
import { JuridicoPanel } from '../components/JuridicoPanel';
import { AuditoriaPanel } from '../components/AuditoriaPanel';
import { AccessDenied } from '../../../components/ui/AccessDenied';
import { useModulePermissionsForSidebar } from '../../../hooks/useModulePermissionsForSidebar';
import { useSearchParams } from 'react-router-dom';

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
  'solute-cobcloud',
]);

function isAdminPanelCollectionView(v: string | null): boolean {
  return v != null && ADMIN_PANEL_COLLECTION_VIEWS.has(v);
}

/**
 * Página única do JAPReceive.
 * Abre direto no Dashboard (ou primeira seção permitida). Sem seletor de seção.
 * - Cobrança: Admin vê AdminCollectionPanel, Usuário (cobrador) vê UserCollectionPanel.
 * - Dashboard, Títulos, Recebíveis, Conciliação, Baixas, Serasa, Jurídico, Auditoria: permissão por rota.
 */
export function JapReceiveLandingPage() {
  const { japfinance, isLoading } = useModulePermissionsForSidebar();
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

  const [activeSection, setActiveSection] = useState<string | null>(sectionFromQuery);

  // Sincroniza com query param quando muda via sidebar
  useEffect(() => {
    if (sectionFromQuery) setActiveSection(sectionFromQuery);
  }, [sectionFromQuery]);

  // Quando permissões carregam: se não tem seção ativa, abre a primeira permitida (dashboard por padrão)
  useEffect(() => {
    if (isLoading) return;
    if (allowedSectionIds.length === 0) {
      setActiveSection(null);
      return;
    }
    // Se não tem seção ativa ou a seção ativa não é permitida, ir para a primeira permitida
    if (!activeSection || !allowedSectionIds.includes(activeSection)) {
      const defaultSection = allowedSectionIds.includes('dashboard') ? 'dashboard' : allowedSectionIds[0];
      setActiveSection(defaultSection);
      setSearchParams({ section: defaultSection }, { replace: true });
    }
  }, [isLoading, allowedSectionIds, activeSection, setSearchParams]);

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
        return <AdminCollectionDashboard />;
      case 'titulos':
        return <TitulosPanel />;
      case 'recebiveis':
        return <RecebiveisPanel />;
      case 'conciliacao':
        return <ConciliacaoBancariaPanel />;
      case 'baixas':
        return <BaixasPanel />;
      case 'serasa':
        return <SerasaPanel />;
      case 'juridico':
        return <JuridicoPanel />;
      case 'auditoria':
        return <AuditoriaPanel />;
      case 'collection':
        return canAccessJapReceiveAdmin ? <AdminCollectionPanel /> : <UserCollectionPanel />;
      default:
        return (
          <div className="rounded-2xl border border-warning-200 bg-warning-50 px-6 py-8 text-center text-warning-900">
            <p className="text-lg font-semibold">Seção não disponível</p>
            <p className="mt-2 text-sm text-warning-800">
              Use o menu lateral do JAPFinance para navegar entre as seções.
            </p>
          </div>
        );
    }
  };

  if (!isLoading && orderedSections.length === 0) {
    return <AccessDenied message="Sem permissão para acessar o JAPReceive." />;
  }

  const handleCollectionBack = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('collectionView');
    setSearchParams(next);
  };

  // Botão de voltar só aparece em sub-rotas da Cobrança (collectionView)
  const showBackButton =
    activeSection === 'collection' &&
    (isUserPanelCollectionView(collectionView) || isAdminPanelCollectionView(collectionView));

  const backLabel = isUserPanelCollectionView(collectionView)
    ? 'Voltar Para o Painel do Usuário'
    : 'Voltar para o painel do admin';

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2">
        {showBackButton && (
          <button
            type="button"
            onClick={handleCollectionBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-japhub-gray-medium hover:text-japhub-black transition-colors shrink-0 mb-1"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            {backLabel}
          </button>
        )}
        <div>{renderContent()}</div>
      </div>
    </section>
  );
}
