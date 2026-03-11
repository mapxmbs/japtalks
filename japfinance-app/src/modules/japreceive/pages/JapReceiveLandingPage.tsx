import { useState, useEffect, useMemo } from 'react';
import { getUser } from '@japhub/shared';
import { JapReceiveSidebar } from '../components/JapReceiveSidebar';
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
import { JAPRECEIVE_PAGE_BG } from '../theme';

const SECTION_ORDER = ['dashboard', 'titulos', 'collection', 'recebiveis', 'conciliacao', 'baixas', 'serasa', 'juridico', 'auditoria'] as const;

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

  const firstAllowedSection = allowedSectionIds[0] ?? 'dashboard';
  const [activeSection, setActiveSection] = useState<string>('dashboard');

  useEffect(() => {
    if (isLoading || allowedSectionIds.length === 0) return;
    if (!allowedSectionIds.includes(activeSection)) {
      setActiveSection(firstAllowedSection);
    }
  }, [isLoading, allowedSectionIds, activeSection, firstAllowedSection]);

  const hasAccessToCurrentSection = allowedSectionIds.includes(activeSection);

  const renderContent = () => {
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

  return (
    <div className={`flex h-screen w-full ${JAPRECEIVE_PAGE_BG} overflow-hidden`}>
      <JapReceiveSidebar
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        variant="user"
        allowedSectionIds={allowedSectionIds.length > 0 ? allowedSectionIds : undefined}
      />
      <main className="flex-1 overflow-y-auto min-w-0 scrollbar-aviso-card">
        {renderContent()}
      </main>
    </div>
  );
}
