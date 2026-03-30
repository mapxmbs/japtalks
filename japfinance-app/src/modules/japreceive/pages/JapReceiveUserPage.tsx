import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { UserCollectionPanel } from '../components/UserCollectionPanel';
import { UserDashboard } from '../components/UserDashboard';
import { JapReceiveSidebar } from '../components/JapReceiveSidebar';
import { JAPRECEIVE_PAGE_BG } from '../theme';

/** Nesta rota só existem Dashboard e Cobrança; as demais seções usam `/japreceive?section=…`. */
const USER_VIEW_AS_SECTIONS = ['dashboard', 'collection'] as const;

export function JapReceiveUserPage() {
  const [activeSection, setActiveSection] = useState<(typeof USER_VIEW_AS_SECTIONS)[number]>('dashboard');
  const { userId } = useParams<{ userId: string }>();
  const viewingUserId = userId && userId !== 'me' ? userId : undefined;

  const renderSection = () => {
    if (activeSection === 'dashboard') return <UserDashboard viewingUserId={viewingUserId} />;
    return <UserCollectionPanel viewingUserId={viewingUserId} />;
  };

  return (
    <div className={`flex h-screen w-full ${JAPRECEIVE_PAGE_BG} overflow-hidden`}>
      <JapReceiveSidebar
        activeSection={activeSection}
        setActiveSection={(id) => {
          if (id === 'dashboard' || id === 'collection') setActiveSection(id);
        }}
        allowedSectionIds={[...USER_VIEW_AS_SECTIONS]}
      />
      <main className="flex-1 overflow-y-auto min-w-0 scrollbar-aviso-card">
        {renderSection()}
      </main>
    </div>
  );
}
