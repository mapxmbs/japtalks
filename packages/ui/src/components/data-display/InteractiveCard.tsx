import { forwardRef, type HTMLAttributes } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { motion as motionTokens } from '../../tokens/motion';
import { hoverPattern } from '../../tokens/motion';

export interface InteractiveCardProps extends HTMLAttributes<HTMLDivElement> {
  as?: 'div' | 'button' | 'a';
  href?: string;
}

export const InteractiveCard = forwardRef<HTMLDivElement, InteractiveCardProps>(
  ({ as: Comp = 'div', className, children, ...props }, ref) => {
    const baseClasses =
      'rounded-japhub-xl border border-neutral-200 bg-japhub-white p-6 text-left text-japhub-black shadow-sm transition-all duration-motion-base cursor-pointer hover:border-neutral-300 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2';

    return (
      <motion.div
        ref={ref}
        whileHover={{ y: hoverPattern.translateY, scale: hoverPattern.scale }}
        transition={{ duration: motionTokens.base }}
      >
        <Comp className={cn(baseClasses, className)} {...(props as any)}>
          {children}
        </Comp>
      </motion.div>
    );
  }
);

InteractiveCard.displayName = 'InteractiveCard';
