import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { contentConfig } from '../content.config';
import { SafeImage } from '../components/SafeImage';

interface HappyBirthdayScreenProps {
  onNext: () => void;
}

/** Fixed jitter angle per photo (-12° to +12°) chosen once deterministically */
const RING_JITTERS = [-9, 7, -11, 5, -6, 10, -8, 12, -5, 8, -10, 6, -7, 9];
const GARLAND_JITTERS = [-2.5, 2, -1.5, 2.8, -2.2, 1.8, -3, 2.4, -1.8, 2.6, -2.1, 1.5, -2.7, 2.2];

export const HappyBirthdayScreen: React.FC<HappyBirthdayScreenProps> = ({ onNext }) => {
  const prefersReduced = Boolean(useReducedMotion());
  const [stage, setStage] = useState<'ring' | 'garland'>('ring');
  const [orbitStarted, setOrbitStarted] = useState(false);
  const [garlandReady, setGarlandReady] = useState(false);
  const [clothespinsVisible, setClothespinsVisible] = useState(false);
  const [ringShake, setRingShake] = useState(false);
  const [nudgeText, setNudgeText] = useState(false);
  const [coloredId, setColoredId] = useState<string | null>(null);
  const touchResetTimer = useRef<number | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    const onResize = () =>
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Start slow orbit at 1800ms after entrance per Section 16 timeline
  useEffect(() => {
    if (prefersReduced) return;
    const t = window.setTimeout(() => setOrbitStarted(true), 1800);
    return () => clearTimeout(t);
  }, [prefersReduced]);

  // Trigger ring -> garland on 60px scroll down or swipe down
  useEffect(() => {
    if (stage === 'garland') return;
    let wheelAccum = 0;
    let touchStartY = 0;

    const triggerGarland = () => {
      setStage('garland');
      setNudgeText(false);
    };

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 0) {
        wheelAccum += e.deltaY;
        if (wheelAccum >= 60) triggerGarland();
      }
    };
    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? touchStartY;
      if (touchStartY - y >= 60) triggerGarland();
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [stage]);

  // Mark clothespins & button ready after 1.4s garland travel finishes
  useEffect(() => {
    if (stage !== 'garland') return;
    const pinTimer = window.setTimeout(
      () => setClothespinsVisible(true),
      prefersReduced ? 200 : 1250
    );
    const readyTimer = window.setTimeout(
      () => setGarlandReady(true),
      prefersReduced ? 300 : 1400
    );
    return () => {
      clearTimeout(pinTimer);
      clearTimeout(readyTimer);
    };
  }, [stage, prefersReduced]);

  useEffect(() => {
    return () => {
      if (touchResetTimer.current !== null) clearTimeout(touchResetTimer.current);
    };
  }, []);

  const isPhone = viewport.w < 640;
  const isSmallPhone = viewport.w < 360;

  // Section 16: 14 photos on desktop/tablet; on phones garland hangs 7 photos (every second photo)
  const allRingPhotos = contentConfig.ringPhotos.slice(0, 14);
  const displayedPhotos = useMemo(() => {
    if (isPhone && stage === 'garland') {
      return allRingPhotos.filter((_, idx) => idx % 2 === 0);
    }
    return allRingPhotos;
  }, [allRingPhotos, isPhone, stage]);

  // Ring geometry per Section 16
  const ringRadius = isPhone
    ? Math.min(viewport.w * 0.34, 132)
    : Math.min(viewport.w * 0.24, 230);
  const ringTileSize = isSmallPhone ? 54 : isPhone ? 62 : 76;
  const garlandTileSize = isPhone ? 72 : 110;
  const sag = isPhone ? 50 : 70;

  // Ring center coordinates relative to viewport so garland morphs smoothly along curved paths
  const ringCenterX = isPhone ? viewport.w * 0.5 : viewport.w * 0.72;
  const ringCenterY = isPhone ? Math.max(viewport.h * 0.67, 460) : viewport.h * 0.48;
  const garlandBaseY = isPhone ? Math.max(viewport.h * 0.76, 510) : viewport.h * 0.78;

  const handlePrimaryButtonClick = () => {
    if (stage !== 'garland') {
      // Nudge the ring with a gentle 300ms shake and show "Tap the ring first"
      setNudgeText(true);
      setRingShake(false);
      requestAnimationFrame(() => setRingShake(true));
      window.setTimeout(() => setRingShake(false), 320);
      return;
    }
    if (!garlandReady) return;
    onNext();
  };

  const handlePhotoTap = (id: string) => {
    setColoredId(id);
    if (touchResetTimer.current !== null) clearTimeout(touchResetTimer.current);
    touchResetTimer.current = window.setTimeout(() => {
      setColoredId((prev) => (prev === id ? null : prev));
    }, 1200);
  };

  // Compute SVG path for dashed hanging string across viewport width (4% -> 96%)
  const stringStartX = viewport.w * 0.04;
  const stringEndX = viewport.w * 0.96;
  const stringCtrlX = viewport.w * 0.5;
  const stringCtrlY = garlandBaseY + sag * 2;

  return (
    <section
      className={`relative h-full w-full paper-cream text-[#111111] overflow-x-hidden ${
        isPhone ? 'overflow-y-auto' : 'overflow-hidden'
      }`}
    >
      {/* Left Text Block (55% on desktop with 8vw padding, starts ~18% from top) */}
      <div
        className={`relative z-10 w-full ${
          isPhone
            ? 'px-6 pt-12 pb-8 flex flex-col items-start'
            : 'px-[8vw] pt-[18vh] max-w-[60vw] flex flex-col items-start'
        }`}
      >
        <h1
          className={`font-sans tracking-[-0.02em] leading-[0.95] ${
            isSmallPhone
              ? 'text-[40px]'
              : isPhone
              ? 'text-[clamp(44px,14vw,64px)]'
              : 'text-[clamp(48px,9vw,120px)]'
          }`}
        >
          {/* 100ms: "Happy" regular weight black */}
          <motion.span
            initial={prefersReduced ? { opacity: 0 } : { y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              duration: prefersReduced ? 0.3 : 0.65,
              delay: prefersReduced ? 0 : 0.1,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="block font-normal text-[#111111]"
          >
            {contentConfig.happyBirthday.headingLine1}
          </motion.span>

          {/* 220ms: "Birthday" bold black */}
          <motion.span
            initial={prefersReduced ? { opacity: 0 } : { y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              duration: prefersReduced ? 0.3 : 0.65,
              delay: prefersReduced ? 0 : 0.22,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="block font-bold text-[#111111]"
          >
            {contentConfig.happyBirthday.headingLine2}
          </motion.span>

          {/* 340ms: "Mohuya" bold orange with left-to-right orange color wipe over 500ms */}
          <motion.span
            initial={prefersReduced ? { opacity: 0 } : { y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              duration: prefersReduced ? 0.3 : 0.65,
              delay: prefersReduced ? 0 : 0.34,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={`block font-bold ${
              prefersReduced ? 'text-[#E8891A]' : 'animate-orange-wipe'
            }`}
          >
            {contentConfig.happyBirthday.headingLine3}
          </motion.span>
        </h1>

        {/* 700ms: Paragraph fades in (no movement) over 600ms */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: prefersReduced ? 0.3 : 0.6, delay: prefersReduced ? 0.05 : 0.7 }}
          className="mt-6 text-[15px] sm:text-[17px] leading-[1.6] text-[#5E5A54] max-w-[520px] font-normal"
        >
          {contentConfig.happyBirthday.wishesParagraph}
        </motion.p>

        {/* 1000ms: Orange rounded button fades in and rises 12px */}
        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: prefersReduced ? 0.3 : 0.55,
            delay: prefersReduced ? 0.1 : 1.0,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="mt-7"
        >
          <button
            type="button"
            disabled={stage === 'garland' && !garlandReady}
            onClick={handlePrimaryButtonClick}
            className="btn-brand-orange inline-flex items-center justify-center min-h-[48px] cursor-pointer whitespace-nowrap"
          >
            {contentConfig.happyBirthday.buttonLabel}
          </button>
        </motion.div>
      </div>

      {/* Stage 1 & 2 Shared Photo Layer (Ring -> Garland smooth 1.4s morph) */}
      <div
        className={`${
          isPhone ? 'relative w-full h-[360px] mb-20' : 'absolute inset-0 pointer-events-none'
        }`}
      >
        {/* Dashed Hanging String drawing left-to-right during the 1.4s garland morph */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full z-10"
          style={isPhone ? { height: '100%', width: '100%' } : undefined}
        >
          {stage === 'garland' && (
            <motion.path
              d={
                isPhone
                  ? `M ${viewport.w * 0.04} 105 Q ${viewport.w * 0.5} ${105 + sag * 2} ${viewport.w * 0.96} 105`
                  : `M ${stringStartX} ${garlandBaseY} Q ${stringCtrlX} ${stringCtrlY} ${stringEndX} ${garlandBaseY}`
              }
              stroke="#9A8F80"
              strokeWidth="1.5"
              strokeDasharray="6 5"
              fill="none"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: prefersReduced ? 0.3 : 1.4, ease: 'easeInOut' }}
            />
          )}
        </svg>

        {/* Clickable Ring Target Zone (Stage 1 only) */}
        {stage === 'ring' && (
          <button
            type="button"
            onClick={() => {
              setStage('garland');
              setNudgeText(false);
            }}
            aria-label="Tap the photo ring to unwind it into a birthday garland"
            style={
              isPhone
                ? {
                    left: '50%',
                    top: '44%',
                    width: ringRadius * 2 + ringTileSize,
                    height: ringRadius * 2 + ringTileSize,
                    transform: 'translate(-50%, -50%)',
                  }
                : {
                    left: ringCenterX,
                    top: ringCenterY,
                    width: ringRadius * 2 + ringTileSize,
                    height: ringRadius * 2 + ringTileSize,
                    transform: 'translate(-50%, -50%)',
                  }
            }
            className="pointer-events-auto absolute z-20 rounded-full cursor-pointer bg-transparent focus-visible:outline-2 focus-visible:outline-[#E8891A]"
          />
        )}

        {/* Photos Layer: Orbiting Ring -> Curved Hanging Garland */}
        <div
          style={
            stage === 'ring'
              ? isPhone
                ? {
                    position: 'absolute',
                    left: '50%',
                    top: '44%',
                    width: 0,
                    height: 0,
                  }
                : {
                    position: 'absolute',
                    left: ringCenterX,
                    top: ringCenterY,
                    width: 0,
                    height: 0,
                  }
              : {
                  position: 'absolute',
                  inset: 0,
                }
          }
          className={`z-20 ${
            stage === 'ring' && ringShake ? 'animate-ring-shake' : ''
          }`}
        >
          <div
            className={
              stage === 'ring' && orbitStarted && !prefersReduced
                ? 'animate-ring-orbit'
                : ''
            }
          >
            {displayedPhotos.map((photo, idx) => {
              const count = displayedPhotos.length;
              const angleDeg = (idx * 360) / count;
              const angleRad = ((angleDeg - 90) * Math.PI) / 180;
              const ringX = Math.cos(angleRad) * ringRadius;
              const ringY = Math.sin(angleRad) * ringRadius;

              // Garland coordinates along parabolic sag curve:
              // x = lerp(4%, 96%, t), y = base_y + 4 * sag * t * (1 - t)
              const t = count > 1 ? idx / (count - 1) : 0.5;
              const garlandX =
                viewport.w * (0.04 + (0.96 - 0.04) * t) - garlandTileSize / 2;
              const baseY = isPhone ? 105 : garlandBaseY;
              const garlandY = baseY + 4 * sag * t * (1 - t);
              // Slope dy/dx of parabola gives gentle tangent angle along the sagging string
              const slopeRad = Math.atan2(
                4 * sag * (1 - 2 * t),
                viewport.w * 0.92
              );
              const slopeDeg = (slopeRad * 180) / Math.PI;
              const finalGarlandRotate =
                slopeDeg + GARLAND_JITTERS[idx % GARLAND_JITTERS.length];

              const isColored = coloredId === photo.id;
              const size = stage === 'garland' ? garlandTileSize : ringTileSize;

              return (
                <motion.div
                  key={photo.id}
                  initial={
                    prefersReduced
                      ? { opacity: 0, x: ringX - ringTileSize / 2, y: ringY - ringTileSize / 2 }
                      : { opacity: 0, x: -ringTileSize / 2, y: -ringTileSize / 2, scale: 0.25 }
                  }
                  animate={
                    stage === 'garland'
                      ? {
                          opacity: 1,
                          x: garlandX,
                          y: garlandY,
                          scale: 1,
                          rotate: finalGarlandRotate,
                        }
                      : {
                          opacity: 1,
                          x: ringX - ringTileSize / 2,
                          y: ringY - ringTileSize / 2,
                          scale: 1,
                          rotate: RING_JITTERS[idx % RING_JITTERS.length],
                        }
                  }
                  transition={
                    stage === 'garland'
                      ? {
                          duration: prefersReduced ? 0.3 : 1.4,
                          ease: [0.65, 0, 0.35, 1],
                        }
                      : {
                          type: 'spring',
                          stiffness: 120,
                          damping: 16,
                          delay: prefersReduced ? 0 : 0.4 + idx * 0.07,
                        }
                  }
                  style={{ width: size, height: size }}
                  className={`absolute top-0 left-0 will-change-transform ${
                    stage === 'garland' ? 'pointer-events-auto' : 'pointer-events-none'
                  } ${isColored ? 'z-[28]' : 'z-[20] hover:z-[28]'}`}
                >
                  {/* Counter-rotation in ring mode; gentle ±2° sway around top pin in garland mode */}
                  <div
                    className={`relative w-full h-full ${
                      stage === 'ring' && orbitStarted && !prefersReduced
                        ? 'animate-ring-counter'
                        : ''
                    }`}
                    style={
                      stage === 'garland' && !prefersReduced
                        ? {
                            transformOrigin: 'top center',
                            animation: `garlandSway 4s ease-in-out ${idx * 0.3}s infinite`,
                          }
                        : undefined
                    }
                  >
                    {/* Wooden Clothespin (10x18px, #B98A5A, rounded 2px) popping in after arrival */}
                    {stage === 'garland' && clothespinsVisible && (
                      <motion.span
                        aria-hidden="true"
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{
                          duration: 0.2,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="absolute -top-[10px] left-1/2 -translate-x-1/2 w-[10px] h-[18px] rounded-[2px] bg-[#B98A5A] shadow-sm border border-[#8e663d]/40 z-30"
                      />
                    )}

                    {/* Photo Tile: B&W grayscale(1) contrast(1.05) -> full color + lift 8px + scale 1.08 on hover/tap */}
                    <button
                      type="button"
                      tabIndex={stage === 'garland' ? 0 : -1}
                      onMouseEnter={() => {
                        if (stage === 'garland') setColoredId(photo.id);
                      }}
                      onMouseLeave={() => {
                        if (stage === 'garland') setColoredId(null);
                      }}
                      onClick={(e) => {
                        if (stage === 'garland') {
                          e.stopPropagation();
                          handlePhotoTap(photo.id);
                        }
                      }}
                      aria-label={photo.alt}
                      className={`group block w-full h-full bg-white p-[4px] rounded-[3px] shadow-[0_6px_14px_rgba(40,30,20,0.18)] transition-all duration-[250ms] ease-out cursor-pointer ${
                        isColored
                          ? '-translate-y-2 scale-[1.08] shadow-[0_16px_30px_rgba(40,30,20,0.28)]'
                          : 'hover:-translate-y-2 hover:scale-[1.08] hover:shadow-[0_16px_30px_rgba(40,30,20,0.28)]'
                      }`}
                    >
                      <SafeImage
                        src={photo.src}
                        alt={photo.alt}
                        className={`w-full h-full object-cover rounded-[1px] transition-[filter] duration-[250ms] ${
                          photo.crop || 'object-center'
                        } ${
                          isColored
                            ? 'filter-none'
                            : 'grayscale contrast-[1.05] group-hover:grayscale-0 group-hover:contrast-100'
                        }`}
                      />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Hint text below ring (Stage 1) */}
        {stage === 'ring' && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, delay: 1.3 }}
            style={
              isPhone
                ? {
                    position: 'absolute',
                    left: '50%',
                    bottom: 12,
                    transform: 'translateX(-50%)',
                  }
                : {
                    position: 'absolute',
                    left: ringCenterX,
                    top: ringCenterY + ringRadius + ringTileSize / 2 + 22,
                    transform: 'translateX(-50%)',
                  }
            }
            className={`text-xs sm:text-sm whitespace-nowrap transition-colors ${
              nudgeText ? 'text-[#E8891A] font-semibold' : 'text-[#8C877F]'
            }`}
          >
            {nudgeText
              ? contentConfig.happyBirthday.ringNudgeHint
              : contentConfig.happyBirthday.ringHint}
          </motion.p>
        )}

        {/* Hint text under garland (Stage 2) */}
        {stage === 'garland' && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 1.1 }}
            style={
              isPhone
                ? {
                    position: 'absolute',
                    left: '50%',
                    bottom: 16,
                    transform: 'translateX(-50%)',
                  }
                : {
                    position: 'absolute',
                    left: '50%',
                    bottom: 24,
                    transform: 'translateX(-50%)',
                  }
            }
            className="text-xs sm:text-sm text-[#8C877F] text-center whitespace-nowrap px-4 z-10"
          >
            {contentConfig.happyBirthday.garlandHint}
          </motion.p>
        )}
      </div>
    </section>
  );
};
