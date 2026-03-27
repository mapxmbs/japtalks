import { memo } from 'react';
import { HubTopbar, type HubTopbarUser } from '@japhub/shared';
import { icons } from '../../config/icons';

interface TopbarProps {
  title: string;
  subtitle?: string;
  user?: HubTopbarUser | null;
  onLogout?: () => void;
}

function TopbarComponent({ title, subtitle, user, onLogout }: TopbarProps) {
  return (
    <header className="z-30 w-full flex-shrink-0">
      <div
        className="flex w-full min-w-0 flex-shrink-0 items-start border-b border-black/[0.07] bg-japhub-gray-light shadow-[0_2px_12px_rgba(0,0,0,0.08)]"
        style={{ height: 'var(--hub-topbar-strip-height, 96px)', paddingTop: '1.75rem' }}
      >
        <div className="mx-auto flex w-full max-w-[1440px] items-start px-6 lg:px-8 xl:px-10">
          <HubTopbar
            sealImageSrc={icons.circuloJapurabilidade}
            title={title}
            subtitle={subtitle}
            user={user ?? null}
            onLogout={onLogout ?? (() => {})}
          />
        </div>
      </div>
    </header>
  );
}

function areTopbarPropsEqual(prev: Readonly<TopbarProps>, next: Readonly<TopbarProps>): boolean {
  return (
    prev.title === next.title &&
    prev.subtitle === next.subtitle &&
    prev.user === next.user &&
    prev.onLogout === next.onLogout
  );
}

export const Topbar = memo(TopbarComponent, areTopbarPropsEqual);
Topbar.displayName = 'Topbar';
