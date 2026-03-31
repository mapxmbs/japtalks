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
    <div
      className={`flex min-h-0 w-full min-w-0 overflow-hidden ${JAPRECEIVE_PAGE_BG} h-[calc(100dvh-var(--hub-topbar-strip-height,96px)-5rem)]`}
    >
      <JapReceiveSidebar
        activeSection={activeSection}
        setActiveSection={(id) => {
          if (id === 'dashboard' || id === 'collection') setActiveSection(id);
        }}
        allowedSectionIds={[...USER_VIEW_AS_SECTIONS]}
      />
      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-japhub-gray-light">
        <div className="main-scroll-clean min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
          <div className="w-full min-w-0 space-y-6 md:space-y-8">{renderSection()}</div>
        </div>
      </main>
    </div>
  );
}
