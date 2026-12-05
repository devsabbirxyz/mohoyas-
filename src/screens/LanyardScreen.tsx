import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { contentConfig } from '../content.config';

interface LanyardScreenProps {
  onNext: () => void;
}

const PENDULUM_L = 420;
const PENDULUM_G = 980;
const PENDULUM_DAMPING = 0.9;
const INITIAL_ANGLE_RAD = (16 * Math.PI) / 180;

/** 12-fold delicate SVG petal mandala with 5 concentric circles */
const MandalaArtwork: React.FC = () => {
  const petals = Array.from({ length: 12 }, (_, i) => i * 30);
  const innerPetals = Array.from({ length: 12 }, (_, i) => i * 30 + 15);
  const radii = [26, 46, 68, 92, 114];

  return (
    <svg
      viewBox="0 0 260 260"
      aria-hidden="true"
      className="w-[236px] h-[236px] select-none pointer-events-none"
      fill="none"
    >
      <g transform="translate(130 130)" stroke="#B9A98C" strokeWidth="1.2" opacity="0.8">
        {/* 5 concentric circles */}
        {radii.map((r) => (
          <circle key={r} cx="0" cy="0" r={r} />
        ))}

        {/* Outer 12-fold petals */}
        {petals.map((angle) => (
          <g key={`outer-${angle}`} transform={`rotate(${angle})`}>
            <path d="M 0 -46 C 14 -68, 15 -94, 0 -114 C -15 -94, -14 -68, 0 -46 Z" />
            <path d="M 0 -26 C 7 -36, 7 -54, 0 -68 C -7 -54, -7 -36, 0 -26 Z" />
            <circle cx="0" cy="-102" r="2.2" fill="#B9A98C" stroke="none" />
          </g>
        ))}

        {/* Interleaved secondary 12-fold arches */}
        {innerPetals.map((angle) => (
          <g key={`inner-${angle}`} transform={`rotate(${angle})`}>
            <path d="M 0 -68 C 10 -82, 9 -100, 0 -114 C -9 -100, -10 -82, 0 -68 Z" opacity="0.65" />
            <line x1="0" y1="-26" x2="0" y2="-46" opacity="0.7" />
          </g>
        ))}

        {/* Center seed motif */}
        <circle cx="0" cy="0" r="9" />
        <circle cx="0" cy="0" r="3" fill="#B9A98C" stroke="none" />
      </g>
    </svg>
  );
};

export const LanyardScreen: React.FC<LanyardScreenProps> = ({ onNext }) => {
  const prefersReduced = Boolean(useReducedMotion());
  const [settled, setSettled] = useState(false);
  const [navLocked, setNavLocked] = useState(false);
  const [orientationEnabled, setOrientationEnabled] = useState(false);

  const swingPivotRef = useRef<HTMLDivElement | null>(null);
  const card3DRef = useRef<HTMLDivElement | null>(null);

  // Damped pendulum physics state (kept in refs for zero-GC 60fps RAF loop)
  const physicsRef = useRef({
    theta: prefersReduced ? 0 : INITIAL_ANGLE_RAD,
    omega: 0,
    isDragging: false,
    dragStartX: 0,
    lastPointerX: 0,
    lastPointerTime: 0,
    dragVelocity: 0,
  });

  // 3D pointer/gyro tilt target & lerped values
  const tiltRef = useRef({
    targetX: 0,
    targetY: 0,
    currentX: 0,
    currentY: 0,
    ready: prefersReduced,
  });

  // Reveal CTA button after the initial swing settles (~3.6s, or 350ms in reduced motion)
  useEffect(() => {
    const settleDelay = prefersReduced ? 350 : 3600;
    const timer = window.setTimeout(() => {
      setSettled(true);
      tiltRef.current.ready = true;
    }, settleDelay);
    return () => window.clearTimeout(timer);
  }, [prefersReduced]);

  // Real RAF damped pendulum + 3D tilt lerp loop
  useEffect(() => {
    if (prefersReduced) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.032);
      lastTime = now;

      const p = physicsRef.current;
      if (!p.isDragging) {
        const alpha = -(PENDULUM_G / PENDULUM_L) * Math.sin(p.theta) - PENDULUM_DAMPING * p.omega;
        p.omega += alpha * dt;
        p.theta += p.omega * dt;

        if (Math.abs(p.theta) < 0.0004 && Math.abs(p.omega) < 0.0004) {
          p.theta = 0;
          p.omega = 0;
        }
      }

      if (swingPivotRef.current) {
        const deg = (p.theta * 180) / Math.PI;
        swingPivotRef.current.style.transform = `rotate(${deg.toFixed(3)}deg)`;
      }

      const t = tiltRef.current;
      if (t.ready) {
        t.currentX += (t.targetX - t.currentX) * 0.08;
        t.currentY += (t.targetY - t.currentY) * 0.08;
        if (card3DRef.current) {
          card3DRef.current.style.transform = `perspective(1000px) rotateX(${t.currentX.toFixed(2)}deg) rotateY(${t.currentY.toFixed(2)}deg)`;
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [prefersReduced]);

  // Desktop pointer tracking for subtle 3D tilt (clamped ±8°)
  useEffect(() => {
    if (prefersReduced) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const nx = e.clientX / Math.max(1, window.innerWidth);
      const ny = e.clientY / Math.max(1, window.innerHeight);
      const rawRotateY = (nx - 0.5) * 16;
      const rawRotateX = -(ny - 0.5) * 10;
      tiltRef.current.targetY = Math.max(-8, Math.min(8, rawRotateY));
      tiltRef.current.targetX = Math.max(-8, Math.min(8, rawRotateX));
    };

    const handlePointerLeave = () => {
      tiltRef.current.targetX = 0;
      tiltRef.current.targetY = 0;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [prefersReduced]);

  // Mobile device orientation listener (graceful fallback if unavailable)
  useEffect(() => {
    if (prefersReduced || !orientationEnabled) return;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      const clampedY = Math.max(-8, Math.min(8, (e.gamma / 30) * 8));
      const clampedX = Math.max(-8, Math.min(8, -((e.beta - 45) / 30) * 8));
      tiltRef.current.targetY = clampedY;
      tiltRef.current.targetX = clampedX;
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [prefersReduced, orientationEnabled]);

  const maybeRequestGyroPermission = () => {
    if (orientationEnabled || prefersReduced) return;
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (DevOrient && typeof DevOrient.requestPermission === 'function') {
      DevOrient.requestPermission()
        .then((res) => {
          if (res === 'granted') setOrientationEnabled(true);
        })
        .catch(() => {
          // Fallback cleanly to touch drag
        });
    } else if ('DeviceOrientationEvent' in window) {
      setOrientationEnabled(true);
    }
  };

  // Horizontal drag or tap on the card swings it again
  const handleCardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    maybeRequestGyroPermission();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = physicsRef.current;
    p.isDragging = true;
    p.dragStartX = e.clientX;
    p.lastPointerX = e.clientX;
    p.lastPointerTime = performance.now();
    p.dragVelocity = 0;
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (!p.isDragging || prefersReduced) return;

    const now = performance.now();
    const dxFromStart = e.clientX - p.dragStartX;
    const dxStep = e.clientX - p.lastPointerX;
    const dtStep = Math.max(8, now - p.lastPointerTime) / 1000;

    // Pulling card right swings bottom to the right (negative clockwise angle around top pivot)
    const maxAngleRad = (24 * Math.PI) / 180;
    p.theta = Math.max(-maxAngleRad, Math.min(maxAngleRad, -dxFromStart / 380));
    p.dragVelocity = -(dxStep / 380) / dtStep;
    p.lastPointerX = e.clientX;
    p.lastPointerTime = now;
  };

  const handleCardPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (!p.isDragging || prefersReduced) return;
    p.isDragging = false;

    const moved = Math.abs(e.clientX - p.dragStartX);
    if (moved < 8) {
      // Quick tap: inject a playful swing impulse alternating direction
      const dir = p.theta >= 0 ? -1 : 1;
      p.omega += dir * 1.15;
    } else {
      // Release fling
      p.omega = Math.max(-2.6, Math.min(2.6, p.dragVelocity * 0.55));
    }
  };

  const handleContinue = () => {
    if (navLocked || !settled) return;
    setNavLocked(true);
    onNext();
  };

  return (
    <section
      aria-label="Birthday ID badge on lanyard"
      className="paper-cream relative h-[100dvh] w-full overflow-hidden flex flex-col items-center justify-between select-none"
    >
      {/* Subtle 6% opacity warm editorial doodles */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <g stroke="#3B2B20" strokeWidth="1.5" strokeLinecap="round">
          <path d="M90 140 Q130 100 175 145 T250 130" />
          <circle cx="1040" cy="150" r="28" strokeDasharray="4 6" />
          <path d="M1018 150 L1062 150 M1040 128 L1040 172" />
          <path d="M135 560 C165 520, 215 540, 195 585 C175 625, 115 600, 135 560 Z" />
          <path d="M980 510 Q1035 460 1085 520 T1155 505" />
          <path d="M290 280 l8 -16 l8 16 l16 8 l-16 8 l-8 16 l-8 -16 l-16 -8 z" />
          <path d="M890 290 l6 -12 l6 12 l12 6 l-12 6 l-6 12 l-6 -12 l-12 -6 z" />
          <path d="M170 400 c18 -14 38 6 18 24 c-20 18 -38 -6 -18 -24 z" />
          <path d="M950 385 c18 -14 38 6 18 24 c-20 18 -38 -6 -18 -24 z" />
        </g>
      </svg>

      {/* Rising pink-to-blue atmospheric glow at 12% opacity from the bottom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[44vh]"
        style={{
          background: 'linear-gradient(110deg, #E58C86 0%, #C9A0B5 45%, #9FB9E3 100%)',
          opacity: 0.12,
          maskImage: 'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage:
            'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* Hanging lanyard + ID card assembly dropping from top */}
      <motion.div
        initial={prefersReduced ? { opacity: 0 } : { y: -480, opacity: 0.9 }}
        animate={prefersReduced ? { opacity: 1 } : { y: 0, opacity: 1 }}
        transition={
          prefersReduced
            ? { duration: 0.3 }
            : { type: 'spring', stiffness: 120, damping: 18, mass: 1 }
        }
        className="relative z-10 flex flex-col items-center w-full"
      >
        {/* Pendulum pivot anchored at the top edge */}
        <div
          ref={swingPivotRef}
          className="relative flex flex-col items-center origin-top will-change-transform"
          style={{ transformOrigin: '50% -18px' }}
        >
          {/* Black woven lanyard V-strap extending above top viewport edge */}
          <div className="relative h-[136px] sm:h-[168px] w-[220px] flex justify-center -mt-6 pointer-events-none">
            <svg
              viewBox="0 0 220 180"
              className="h-full w-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                {/* Faint woven diagonal twill texture on #151515 black strap */}
                <pattern
                  id="lanyardWeave"
                  width="8"
                  height="8"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(35)"
                >
                  <rect width="8" height="8" fill="#151515" />
                  <line x1="0" y1="0" x2="0" y2="8" stroke="#262629" strokeWidth="2.2" />
                  <line x1="4" y1="0" x2="4" y2="8" stroke="#0d0d0f" strokeWidth="1.2" />
                </pattern>
                <linearGradient id="metalClipGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#E6E7EB" />
                  <stop offset="48%" stopColor="#B8BCC4" />
                  <stop offset="100%" stopColor="#7C8088" />
                </linearGradient>
              </defs>

              {/* Left strap arm */}
              <polygon
                points="34,-24 62,-24 118,154 96,154"
                fill="url(#lanyardWeave)"
              />
              {/* Right strap arm */}
              <polygon
                points="158,-24 186,-24 124,154 102,154"
                fill="url(#lanyardWeave)"
              />
              {/* Center folded neck stitch & leatherette tab */}
              <rect
                x="93"
                y="138"
                width="34"
                height="24"
                rx="4"
                fill="#18181A"
                stroke="#2E2E32"
                strokeWidth="1"
              />
              <line
                x1="98"
                y1="146"
                x2="122"
                y2="146"
                stroke="#3A3A40"
                strokeDasharray="3 2"
                strokeWidth="1"
              />
              {/* Metallic silver-gray swivel clip (18x28px visual proportions) */}
              <rect
                x="101"
                y="158"
                width="18"
                height="28"
                rx="6"
                fill="url(#metalClipGrad)"
                stroke="#6E727A"
                strokeWidth="1"
              />
              <rect
                x="106"
                y="164"
                width="8"
                height="14"
                rx="3"
                fill="#F3EFE6"
                opacity="0.85"
              />
            </svg>
          </div>

          {/* 3D Tiltable Badge Card */}
          <div
            ref={card3DRef}
            role="button"
            tabIndex={0}
            aria-label="Birthday ID badge for Mohuya. Tap or drag horizontally to swing."
            onPointerDown={handleCardPointerDown}
            onPointerMove={handleCardPointerMove}
            onPointerUp={handleCardPointerUp}
            onPointerCancel={handleCardPointerUp}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (!prefersReduced) {
                  physicsRef.current.omega += 1.2;
                }
              }
            }}
            className="relative -mt-[14px] w-[min(62vw,240px)] sm:w-[240px] aspect-[2/3] rounded-[18px] overflow-hidden cursor-grab active:cursor-grabbing touch-pan-y will-change-transform shadow-[0_26px_54px_rgba(45,35,22,0.18),0_8px_20px_rgba(45,35,22,0.10)] border border-[#D4C3A3]/70"
            style={{
              background: 'linear-gradient(155deg, #EFE4D0 0%, #E7D8BE 52%, #DCCBAE 100%)',
            }}
          >
            {/* Subtle warm paper grain texture overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-multiply"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(59,43,32,0.65) 0.55px, transparent 0.55px)',
                backgroundSize: '4px 4px',
              }}
            />

            {/* Soft specular highlight sheen across top left */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(125deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.06) 36%, rgba(255,255,255,0) 60%)',
              }}
            />

            {/* Top-center punched lanyard slot (44x10px, rounded 5px, inner shadow) */}
            <div
              aria-hidden="true"
              className="absolute top-[15px] left-1/2 -translate-x-1/2 w-[44px] h-[10px] rounded-[5px] bg-[#ECE5D8] shadow-[inset_0_2px_4px_rgba(42,32,20,0.42),0_1px_0_rgba(255,255,255,0.65)]"
            />

            {/* Metallic clip tongue hooking into the slot */}
            <div
              aria-hidden="true"
              className="absolute top-0 left-1/2 -translate-x-1/2 w-[10px] h-[22px] rounded-b-[4px] shadow-[0_2px_4px_rgba(0,0,0,0.22)]"
              style={{
                background: 'linear-gradient(90deg, #A2A6AE 0%, #E4E6EA 50%, #868A92 100%)',
              }}
            />

            {/* Typography: HAPPY BIRTHDAY + MOHUYA */}
            <div className="relative z-10 pl-[22px] pr-5 pt-[25%] text-left">
              <p className="text-[10.5px] sm:text-[11px] font-medium uppercase tracking-[0.2em] text-[#3A3228] leading-tight">
                {contentConfig.lanyard.topText}
              </p>
              <h1 className="mt-1.5 text-[28px] sm:text-[32px] font-extrabold tracking-[-0.02em] text-[#1A1A1A] leading-none">
                {contentConfig.lanyard.nameText}
              </h1>
            </div>

            {/* Lower 55% delicate 12-fold petals & 5 concentric circles mandala */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[34px] -right-[38px] w-[88%] h-[58%] flex items-end justify-end"
            >
              <MandalaArtwork />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Bottom CTA button — fades in after the swing settles */}
      <div className="relative z-20 pb-8 sm:pb-10 pt-4 flex flex-col items-center gap-2">
        <motion.button
          type="button"
          onClick={handleContinue}
          disabled={!settled || navLocked}
          initial={{ opacity: 0, y: 12 }}
          animate={settled ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className={`btn-brand-orange min-h-[48px] px-7 py-3 rounded-full text-[15px] font-semibold tracking-wide transition-all ${
            settled ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
          }`}
        >
          {contentConfig.lanyard.continueButtonLabel}
        </motion.button>
      </div>
    </section>
  );
};
