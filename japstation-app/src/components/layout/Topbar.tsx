import { memo, type ReactNode } from 'react';
import toast from 'react-hot-toast';
import { HubTopbar, clearAuth, redirectTo } from '@japhub/shared';
import { icons } from '@/config/icons';

interface TopbarProps {
  title: string;
  subtitle?: string;
  user: { id: string; name?: string; email?: string; picture?: string } | null;
  /** Botão hamburger (mobile) — repassado ao HubTopbar. */
  menuButton?: ReactNode;
}

/** Header padrão design system: selo, título, lupa e perfil (sem botões extras). */
export const Topbar = memo<TopbarProps>(({ title, subtitle, user, menuButton }) => (
  <HubTopbar
    sealImageSrc={icons.circuloJapurabilidade}
    title={title}
    subtitle={subtitle}
    menuButton={menuButton}
    user={user}
    onLogout={() => {
      clearAuth();
      toast.success('Sessão encerrada');
      redirectTo.login({ endSession: true });
    }}
  />
));

Topbar.displayName = 'Topbar';
