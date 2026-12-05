import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

interface ScreenTransitionProps {
  screenKey: string;
  children: React.ReactNode;
}

/**
 * Shared ScreenTransition wrapper (Section 3):
 * - Outgoing screen: fade out, scale 1 -> 1.04, blur 0 -> 8px over 500ms, cubic-bezier(0.65, 0, 0.35, 1)
 * - Incoming screen: fade in from scale 0.98 over 700ms, cubic-bezier(0.22, 1, 0.36, 1), overlapping
 *   with outgoing by 200ms (via AnimatePresence mode="sync" + 300ms incoming delay or immediate overlap)
 *   so there is never an empty frame between screens.
 * - Respects prefers-reduced-motion with 300ms fades.
 */
export const ScreenTransition: React.FC<ScreenTransitionProps> = ({
  screenKey,
  children,
}) => {
  const prefersReduced = Boolean(useReducedMotion());

  return (
    <AnimatePresence mode="sync" initial={false}>
      <motion.div
        key={screenKey}
        initial={
          prefersReduced
            ? { opacity: 0 }
            : { opacity: 0, scale: 0.98, filter: 'blur(0px)' }
        }
        animate={
          prefersReduced
            ? { opacity: 1 }
            : {
                opacity: 1,
                scale: 1,
                filter: 'blur(0px)',
                transition: {
                  duration: 0.7,
                  delay: 0.15,
                  ease: [0.22, 1, 0.36, 1],
                },
              }
        }
        exit={
          prefersReduced
            ? { opacity: 0, transition: { duration: 0.3 } }
            : {
                opacity: 0,
                scale: 1.04,
                filter: 'blur(8px)',
                transition: {
                  duration: 0.5,
                  ease: [0.65, 0, 0.35, 1],
                },
              }
        }
        transition={{ duration: prefersReduced ? 0.3 : 0.7 }}
        className="absolute inset-0 h-full w-full will-change-transform"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};
