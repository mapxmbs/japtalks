import { memo } from 'react';
import { HubTopbar, type HubTopbarUser } from '@japhub/shared';
import { icons } from '../../config/icons';

interface TopbarProps {
  user?: HubTopbarUser | null;
  title: string;
  subtitle?: string;
  onLogout?: () => void;
}

/** Header padrão design system: selo, título, lupa e perfil (sem botões extras). */
export const Topbar = memo<TopbarProps>(
  ({ title, subtitle, user, onLogout }) => (
    <header className="flex-shrink-0 w-full z-30">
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
  ),
  (prev, next) =>
    prev.title === next.title &&
    prev.subtitle === next.subtitle &&
    prev.user === next.user &&
    prev.onLogout === next.onLogout
);

Topbar.displayName = 'Topbar';
