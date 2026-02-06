import { useState } from 'react';
import { UserCollectionPanel } from '../components/UserCollectionPanel';
import { JapReceiveSidebar } from '../components/JapReceiveSidebar';

export function JapReceiveUserPage() {
  const [activeSection, setActiveSection] = useState<string>('collection');

  const renderSection = () => {
    switch (activeSection) {
      case 'collection':
        return <UserCollectionPanel />;
      default:
        return <UserCollectionPanel />;
    }
  };

  return (
    <div className="flex h-screen w-full bg-gray-50 overflow-hidden">
      <JapReceiveSidebar
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        variant="user"
      />
      <main className="flex-1 overflow-y-auto min-w-0 scrollbar-aviso-card">
        {renderSection()}
      </main>
    </div>
  );
}
