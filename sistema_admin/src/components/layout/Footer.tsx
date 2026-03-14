import React from 'react';
import { ReactComponent as SloganIcon } from '../../assets/slogan-horizontal.svg';

const SLOGAN_TEXT = 'Tradição que guia, inovação que acelera';

export const Footer: React.FC = () => {
  return (
    <footer className="flex-shrink-0 border-t bg-japhub-gray-light px-6 lg:px-8 xl:px-10 py-3 shadow-[0_-2px_8px_rgba(0,0,0,0.04)]" style={{ borderTopWidth: '1px', borderTopColor: 'rgba(32, 33, 33, 0.2)' }}>
      <div className="max-w-screen-2xl mx-auto flex justify-center">
        <SloganIcon
          className="h-11 w-auto max-w-[300px] opacity-90"
          aria-label={SLOGAN_TEXT}
          role="img"
        />
      </div>
    </footer>
  );
};
