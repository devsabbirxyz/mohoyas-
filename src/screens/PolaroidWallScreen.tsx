import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { contentConfig } from '../content.config';
import { preloadAllAssets } from '../utils/imagePreloader';
import { SafeImage } from '../components/SafeImage';

interface PolaroidWallScreenProps {
  onNext: () => void;
}

const PHONE_LEFT_TOPS = [4, 18, 33, 47, 62];
const PHONE_RIGHT_TOPS = [10, 25, 40, 54, 69];

export const PolaroidWallScreen: React.FC<PolaroidWallScreenProps> = ({ onNext }) => {
  const prefersReduced = Boolean(useReducedMotion());
  const [liftedId, setLiftedId] = useState<string | null>(null);
  const [showMessageCard, setShowMessageCard] = useState(false);
  const [showMagazineBtn, setShowMagazineBtn] = useState(false);
  const [isPhone, setIsPhone] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  const polaroids = contentConfig.polaroidWall.polaroids;

  // Responsive check
  useEffect(() => {
    const onResize = () => setIsPhone(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Section 12: Lazy-load magazine photos while Polaroid Wall is on screen
  useEffect(() => {
    const magUrls = [
      ...contentConfig.magazinePhotos.map((p) => p.src),
      ...contentConfig.heartPhotos.map((p) => p.src),
    ];
    preloadAllAssets(magUrls);
  }, []);

  // Visibility-aware timer: Message card pops up 2.5s after the last polaroid lands,
  // and the orange "Open the Magazine →" button fades in 600ms after the card.
  useEffect(() => {
    const lastDropLandMs = prefersReduced
      ? 600
      : 400 + (polaroids.length - 1) * 180 + 480;
    const targetCardMs = lastDropLandMs + (prefersReduced ? 500 : 2500);
    const targetBtnMs = targetCardMs + 600;

    let elapsed = 0;
    let lastTick = performance.now();

    const interval = window.setInterval(() => {
      if (document.hidden) {
        lastTick = performance.now();
        return;
      }
      const now = performance.now();
      elapsed += now - lastTick;
      lastTick = now;

      if (elapsed >= targetCardMs) setShowMessageCard(true);
      if (elapsed >= targetBtnMs) {
        setShowMagazineBtn(true);
        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [polaroids.length, prefersReduced]);

  return (
    <section
      className={`relative h-full w-full paper-cream text-[#111111] overflow-x-hidden select-none ${
        isPhone ? 'overflow-y-auto' : 'overflow-hidden'
      }`}
    >
      {/* Barely visible doodle icons (stars, hearts, ribbon) at 6% opacity */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 w-full h-full z-0 opacity-[0.06] text-[#3B2B20]"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <path
          d="M110 120 L118 142 L140 150 L118 158 L110 180 L102 158 L80 150 L102 142 Z"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M1040 110 C1025 85, 1055 68, 1072 88 C1089 68, 1119 85, 1104 110 C1089 135, 1072 152, 1072 152 C1072 152, 1055 135, 1040 110 Z"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M160 660 Q 210 610 260 660 T 360 660"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M960 620 C940 590, 995 570, 990 610 C1025 590, 1040 640, 1000 650 L1030 710 M990 610 L955 705"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M590 70 L595 85 L610 90 L595 95 L590 110 L585 95 L570 90 L585 85 Z"
          stroke="currentColor"
          strokeWidth="1.8"
        />
      </svg>

      {/* Wall Content Container (blurs 4px when message card is open) */}
      <div
        className={`relative z-10 w-full transition-[filter] duration-500 ${
          isPhone ? 'min-h-[1260px] pt-8 pb-48' : 'h-full pt-[12vh]'
        } ${showMessageCard ? 'blur-[4px]' : 'blur-0'}`}
      >
        {/* Heading: "Moments I keep forever" (script 30px #5E5A54, fades in at 200ms) */}
        <motion.h2
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className={`${
            isPhone ? 'relative mb-6' : 'absolute top-[3.5vh] inset-x-0'
          } text-center font-hand text-[30px] leading-none text-[#5E5A54] pointer-events-none z-20`}
        >
          {contentConfig.polaroidWall.wallHeading}
        </motion.h2>

        {/* 10 Polaroids positioned at exact Section 17 desktop & phone coordinates */}
        {polaroids.map((item, idx) => {
          const isLeftCol = idx % 2 === 0;
          const rowInCol = Math.floor(idx / 2);
          const phoneLeft = isLeftCol ? '6%' : '52%';
          const phoneTop = isLeftCol
            ? `${PHONE_LEFT_TOPS[rowInCol] ?? 62}%`
            : `${PHONE_RIGHT_TOPS[rowInCol] ?? 69}%`;

          const isLifted = liftedId === item.id;
          const dropDelay = prefersReduced ? 0 : 0.4 + idx * 0.18;

          return (
            <motion.div
              key={item.id}
              initial={
                prefersReduced
                  ? { opacity: 0, rotate: item.rotation }
                  : {
                      opacity: 0,
                      y: -40,
                      rotate: item.rotation + 12,
                    }
              }
              animate={{
                opacity: 1,
                y: 0,
                rotate: isLifted ? 0 : item.rotation,
                scale: isLifted ? 1.05 : 1,
              }}
              whileHover={prefersReduced ? undefined : { scale: 1.05 }}
              transition={{
                opacity: { duration: 0.25, delay: dropDelay },
                y: {
                  type: 'spring',
                  stiffness: 140,
                  damping: 14,
                  delay: dropDelay,
                },
                rotate: {
                  type: 'spring',
                  stiffness: 140,
                  damping: 14,
                  delay: dropDelay,
                },
                scale: { duration: 0.2 },
              }}
              onMouseEnter={() => setLiftedId(item.id)}
              onMouseLeave={() => setLiftedId((prev) => (prev === item.id ? null : prev))}
              onClick={() => setLiftedId((prev) => (prev === item.id ? null : item.id))}
              style={
                isPhone
                  ? {
                      position: 'absolute',
                      left: phoneLeft,
                      top: phoneTop,
                      width: '41%',
                      zIndex: isLifted ? 28 : 12 + idx,
                    }
                  : {
                      position: 'absolute',
                      left: `${item.desktopLeft}%`,
                      top: `${item.desktopTop}%`,
                      width: `${item.desktopWidth}px`,
                      zIndex: isLifted ? 28 : 12 + idx,
                    }
              }
              className="cursor-pointer will-change-transform"
            >
              {/* Idle breathing motion after landing: translateY 0 -> -3px -> 0, 5s loop */}
              <div
                style={
                  !prefersReduced && !isLifted
                    ? {
                        animation: `polaroidBreathe 5s ease-in-out ${idx * 0.45}s infinite`,
                      }
                    : undefined
                }
                className={`relative bg-[#FFFFFF] rounded-[3px] pt-[10px] px-[10px] pb-[38px] transition-shadow duration-200 ${
                  isLifted
                    ? 'shadow-[0_16px_30px_rgba(40,30,20,0.28)]'
                    : 'shadow-[0_6px_14px_rgba(40,30,20,0.18)]'
                }`}
              >
                {/* Heart Pin: top center, -8px above frame, 16x15px, #F0506E with tiny white highlight */}
                <motion.svg
                  aria-hidden="true"
                  initial={prefersReduced ? { scale: 1 } : { scale: 0 }}
                  animate={prefersReduced ? { scale: 1 } : { scale: [0, 1.2, 1] }}
                  transition={{
                    duration: 0.22,
                    delay: prefersReduced ? 0 : dropDelay + 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  width="16"
                  height="15"
                  viewBox="0 0 16 15"
                  fill="none"
                  className="absolute -top-[8px] left-1/2 -translate-x-1/2 drop-shadow-sm pointer-events-none"
                >
                  <path
                    d="M8 14.2C8 14.2 1 9.6 1 4.8C1 2.5 2.8 0.8 5 0.8C6.4 0.8 7.5 1.5 8 2.6C8.5 1.5 9.6 0.8 11 0.8C13.2 0.8 15 2.5 15 4.8C15 9.6 8 14.2 8 14.2Z"
                    fill="#F0506E"
                  />
                  <circle cx="5.2" cy="4.2" r="1.2" fill="rgba(255,255,255,0.65)" />
                </motion.svg>

                {/* Square 1:1 full-color photo with subtle inner shadow */}
                <div className="relative aspect-square w-full overflow-hidden rounded-[1px]">
                  <SafeImage
                    src={item.src}
                    alt={item.alt}
                    fallbackIndex={idx}
                    className="w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 shadow-[inset_0_0_8px_rgba(0,0,0,0.14)]"
                  />
                </div>

                {/* Script caption 20px #4A443D centered 8px from bottom edge */}
                <p className="absolute inset-x-2 bottom-[8px] text-center font-hand text-[20px] leading-none text-[#4A443D] truncate">
                  {item.caption}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Dark Message Card + "Open the Magazine →" orange CTA (fixed bottom 6vh, z-50) */}
      <AnimatePresence>
        {showMessageCard && (
          <div className="fixed z-[50] bottom-[6vh] inset-x-0 flex flex-col items-center px-4 pointer-events-none">
            <motion.div
              role="button"
              tabIndex={0}
              onClick={onNext}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNext();
                }
              }}
              initial={prefersReduced ? { opacity: 0 } : { y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
              transition={{
                type: 'spring',
                stiffness: 120,
                damping: 18,
                mass: 1,
              }}
              className="pointer-events-auto w-[min(86vw,420px)] rounded-[22px] bg-[rgba(24,24,27,0.94)] backdrop-blur-[12px] px-[18px] py-[16px] shadow-[0_20px_50px_rgba(0,0,0,0.45)] border border-white/10 cursor-pointer text-left"
            >
              <div className="flex items-center justify-between text-[11px] text-[#8C877F] mb-1.5">
                <span className="tabular-nums font-medium">
                  {contentConfig.polaroidWall.messageTime}
                </span>
                <span>{contentConfig.polaroidWall.messageStatus}</span>
              </div>
              <p className="text-[15px] leading-[1.5] text-white font-normal">
                {contentConfig.polaroidWall.messageText}
              </p>
            </motion.div>

            {/* Orange CTA button fades in 600ms after card, 12px gap */}
            <AnimatePresence>
              {showMagazineBtn && (
                <motion.button
                  type="button"
                  onClick={onNext}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-auto mt-[12px] btn-brand-orange min-h-[48px] cursor-pointer whitespace-nowrap"
                >
                  {contentConfig.polaroidWall.continueButtonLabel}
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};
