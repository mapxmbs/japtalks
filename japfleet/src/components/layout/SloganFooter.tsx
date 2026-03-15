import { icons } from '../../config/icons';

/** Footer padrão JAPHub (igual auth-app e outros apps): logo Aros Plus em máscara. */
export const SloganFooter = () => {
  return (
    <footer
      className="flex-shrink-0 py-6 flex justify-center border-t bg-japhub-gray-light shadow-[0_-2px_8px_rgba(0,0,0,0.04)]"
      style={{ borderTopWidth: '1px', borderTopColor: 'rgba(32, 33, 33, 0.2)' }}
    >
      <div
        className="h-8 w-32 max-w-full bg-japhub-gray-dark shrink-0"
        style={{
          maskImage: `url(${icons.arosPlus1975})`,
          maskSize: 'contain',
          maskRepeat: 'no-repeat',
          maskPosition: 'center',
          WebkitMaskImage: `url(${icons.arosPlus1975})`,
          WebkitMaskSize: 'contain',
          WebkitMaskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
        }}
        aria-hidden
      />
    </footer>
  );
};
