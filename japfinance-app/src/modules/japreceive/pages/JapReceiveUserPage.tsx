import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { UserCollectionPanel } from '../components/UserCollectionPanel';
import { JapReceiveSidebar } from '../components/JapReceiveSidebar';
import { EmDesenvolvimentoView } from '../components/EmDesenvolvimentoView';

export function JapReceiveUserPage() {
  const [activeSection, setActiveSection] = useState<string>('collection');
  const { userId } = useParams<{ userId: string }>();
  const viewingUserId = userId && userId !== 'me' ? userId : undefined;

  const renderSection = () => {
    if (activeSection === 'collection') return <UserCollectionPanel viewingUserId={viewingUserId} />;
    return <EmDesenvolvimentoView />;
  };

  return (
    <div className="flex h-screen w-full bg-gray-50 overflow-hidden">
      <JapReceiveSidebar activeSection={activeSection} setActiveSection={setActiveSection} variant="user" />
      <main className="flex-1 overflow-y-auto min-w-0 scrollbar-aviso-card">
        {renderSection()}
      </main>
    </div>
  );
}
