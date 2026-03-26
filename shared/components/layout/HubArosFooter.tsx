/**
 * Rodapé padrão JAPHub — barra clara + marca Aros (JAP 1973).
 * Usar em todos os apps para padronização visual.
 */
export interface HubArosFooterProps {
  /** URL do SVG AROS PLUS JAP 1975 (máscara) */
  maskImageSrc: string;
}

export function HubArosFooter({ maskImageSrc }: HubArosFooterProps) {
  return (
    <footer
      className="flex-shrink-0 flex justify-center border-t bg-japhub-gray-light py-6 shadow-[0_-2px_8px_rgba(0,0,0,0.04)]"
      style={{ borderTopWidth: '1px', borderTopColor: 'rgba(32, 33, 33, 0.2)' }}
    >
      <div
        className="h-8 w-32 max-w-full shrink-0 bg-japhub-gray-dark"
        style={{
          maskImage: `url(${maskImageSrc})`,
          maskSize: 'contain',
          maskRepeat: 'no-repeat',
          maskPosition: 'center',
          WebkitMaskImage: `url(${maskImageSrc})`,
          WebkitMaskSize: 'contain',
          WebkitMaskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
        }}
        aria-hidden
      />
    </footer>
  );
}
