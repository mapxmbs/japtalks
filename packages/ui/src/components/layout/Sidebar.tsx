import { createContext, useContext, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Menu } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useBreakpoint } from '../../hooks/useBreakpoint';

export type SidebarVariant = 'dark' | 'light';

export interface SidebarContextValue {
  variant: SidebarVariant;
}

export const SidebarContext = createContext<SidebarContextValue>({ variant: 'light' });

export function useSidebarVariant(): SidebarVariant {
  return useContext(SidebarContext).variant;
}

export interface SidebarProps {
  /** Variante visual: dark (fundo escuro) ou light (fundo claro) */
  variant?: SidebarVariant;
  /** Sidebar recolhida (só ícones) */
  collapsed?: boolean;
  /** Callback quando o estado collapsed mudar (ex.: toggle) */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Conteúdo do topo (logo, título) */
  header?: ReactNode;
  /** Conteúdo da área de navegação (SidebarNavigation + SidebarItem) */
  navigation?: ReactNode;
  /** Conteúdo do rodapé */
  footer?: ReactNode;
  /** Conteúdo livre (alternativa a header/navigation/footer) */
  children?: ReactNode;
  /** Largura: sm, md, lg ou número em px */
  width?: 'sm' | 'md' | 'lg' | number;
  /** URL de textura de fundo (opcional) */
  textureUrl?: string;
  /** Classes adicionais no aside */
  className?: string;
}

const WIDTH_MAP = { sm: 224, md: 288, lg: 320 } as const;

export function Sidebar({
  variant = 'light',
  collapsed = false,
  onCollapsedChange: _onCollapsedChange,
  header,
  navigation,
  footer,
  children,
  width = 'md',
  textureUrl,
  className,
}: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const breakpoint = useBreakpoint();
  const isLg = breakpoint === 'lg' || breakpoint === 'xl' || breakpoint === '2xl';

  const widthPx = typeof width === 'number' ? width : WIDTH_MAP[width];
  const effectiveWidth = collapsed ? 72 : widthPx;
  const navContent = navigation ?? children;

  const isDark = variant === 'dark';

  /** No desktop (lg+) a sidebar fica sempre visível. No mobile, só quando menu aberto. */
  const sidebarX = isLg ? 0 : mobileOpen ? 0 : '-100%';

  return (
    <>
      {/* Botão menu mobile */}
      {!isLg && (
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="fixed top-4 left-4 z-50 flex h-10 w-10 items-center justify-center rounded-japhub-md border border-neutral-200 bg-white shadow-sm hover:bg-neutral-50 lg:hidden"
          aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
        >
          <Menu className="h-5 w-5 text-japhub-gray-dark" />
        </button>
      )}

      {/* Overlay no mobile quando menu aberto */}
      {!isLg && mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          aria-hidden
          onClick={() => setMobileOpen(false)}
        />
      )}

      <SidebarContext.Provider value={{ variant }}>
        <motion.aside
          initial={false}
          animate={{ x: sidebarX }}
          transition={{ type: 'tween', duration: 0.2 }}
          className={cn(
            'fixed inset-y-0 left-0 z-40 flex flex-col shrink-0 lg:relative lg:z-auto',
            'transition-[width] duration-200 ease-out',
            className
          )}
          style={{ width: isLg ? effectiveWidth : widthPx }}
        >
          <div
            className={cn(
              'relative flex h-full min-h-0 flex-col overflow-hidden',
              isDark
                ? 'bg-japhub-gray-dark text-white shadow-xl'
                : 'border-r border-neutral-200 bg-white'
            )}
          >
            {textureUrl && isDark && (
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.12]"
                style={{
                  backgroundImage: `url(${textureUrl})`,
                  backgroundRepeat: 'repeat',
                  backgroundSize: '72px',
                }}
              />
            )}
            <div className="relative z-10 flex min-h-0 flex-1 flex-col">
              {header && <div className="shrink-0">{header}</div>}
              {navContent && <div className="min-h-0 flex-1 overflow-y-auto">{navContent}</div>}
              {footer && <div className="shrink-0">{footer}</div>}
            </div>
          </div>
        </motion.aside>
      </SidebarContext.Provider>
    </>
  );
}
