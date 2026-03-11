import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { UserCollectionPanel } from '../components/UserCollectionPanel';
import { UserDashboard } from '../components/UserDashboard';
import { JapReceiveSidebar } from '../components/JapReceiveSidebar';
import { EmDesenvolvimentoView } from '../components/EmDesenvolvimentoView';
import { JAPRECEIVE_PAGE_BG } from '../theme';

export function JapReceiveUserPage() {
  const [activeSection, setActiveSection] = useState<string>('dashboard');
  const { userId } = useParams<{ userId: string }>();
  const viewingUserId = userId && userId !== 'me' ? userId : undefined;

  const renderSection = () => {
    if (activeSection === 'dashboard') return <UserDashboard viewingUserId={viewingUserId} />;
    if (activeSection === 'collection') return <UserCollectionPanel viewingUserId={viewingUserId} />;
    return <EmDesenvolvimentoView />;
  };

  return (
    <div className={`flex h-screen w-full ${JAPRECEIVE_PAGE_BG} overflow-hidden`}>
      <JapReceiveSidebar activeSection={activeSection} setActiveSection={setActiveSection} variant="user" />
      <main className="flex-1 overflow-y-auto min-w-0 scrollbar-aviso-card">
        {renderSection()}
      </main>
    </div>
  );
}
