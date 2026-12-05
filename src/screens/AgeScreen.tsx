import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { contentConfig } from '../content.config';
import { SafeImage } from '../components/SafeImage';

interface AgeScreenProps {
  onRevealMusic: () => void;
  onNext: () => void;
}

type Phase = 'rolling' | 'ready' | 'burning' | 'revealed';

interface FireParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  hue: number;
  type: 'fire' | 'spark';
}

const BALLOON_SPECS = [
  { color: '#ef4444', highlight: '#fca5a5', left: 8, duration: 7.4, sway: 22, delay: 0 },
  { color: '#38bdf8', highlight: '#bae6fd', left: 17, duration: 6.8, sway: -26, delay: 0.15 },
  { color: '#f59e0b', highlight: '#fde68a', left: 26, duration: 8.2, sway: 28, delay: 0.3 },
  { color: '#22c55e', highlight: '#bbf7d0', left: 35, duration: 6.4, sway: -18, delay: 0.45 },
  { color: '#ec4899', highlight: '#fbcfe8', left: 44, duration: 7.9, sway: 24, delay: 0.6 },
  { color: '#a855f7', highlight: '#e9d5ff', left: 53, duration: 7.1, sway: -24, delay: 0.75 },
  { color: '#fb7185', highlight: '#ffe4e6', left: 62, duration: 8.6, sway: 20, delay: 0.9 },
  { color: '#14b8a6', highlight: '#99f6e4', left: 71, duration: 6.9, sway: -28, delay: 1.05 },
  { color: '#f97316', highlight: '#fed7aa', left: 80, duration: 7.6, sway: 25, delay: 1.2 },
  { color: '#60a5fa', highlight: '#dbeafe', left: 88, duration: 8.4, sway: -22, delay: 1.35 },
  { color: '#c084fc', highlight: '#f3e8ff', left: 22, duration: 8.9, sway: 18, delay: 1.5 },
  { color: '#fbbf24', highlight: '#fef3c7', left: 67, duration: 6.6, sway: -20, delay: 1.65 },
];

export const AgeScreen: React.FC<AgeScreenProps> = ({ onRevealMusic, onNext }) => {
  const prefersReduced = Boolean(useReducedMotion());
  const targetAge = contentConfig.age;
  const previousAge = Math.max(1, targetAge - 1);

  const [phase, setPhase] = useState<Phase>('rolling');
  const [displayRollNum, setDisplayRollNum] = useState<number>(previousAge + 42);
  const [rollOvershoot, setRollOvershoot] = useState<boolean>(false);
  const [burnProgress, setBurnProgress] = useState<number>(0);
  const [showBalloons, setShowBalloons] = useState<boolean>(false);
  const [canContinue, setCanContinue] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);

  // Slot-style rolling digits: decelerate over 2.6s settling on 17 with 8px overshoot
  useEffect(() => {
    if (prefersReduced) {
      setDisplayRollNum(previousAge);
      setPhase('ready');
      return;
    }

    const startNum = previousAge + 46;
    const totalSteps = startNum - previousAge;
    const duration = 2600;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Ease-out quint deceleration
      const eased = 1 - Math.pow(1 - t, 4.2);
      const current = Math.round(startNum - eased * totalSteps);
      setDisplayRollNum(Math.max(previousAge, current));

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayRollNum(previousAge);
        setRollOvershoot(true);
        window.setTimeout(() => {
          setRollOvershoot(false);
          setPhase('ready');
        }, 280);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [previousAge, prefersReduced]);

  // Canvas fire + spark particle simulation with adaptive FPS cap (400 fire / 150 sparks)
  useEffect(() => {
    if (phase !== 'burning' && phase !== 'revealed') return;
    const canvas = canvasRef.current;
    if (!canvas || prefersReduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: FireParticle[] = [];
    let maxFire = 400;
    let maxSparks = 150;
    let lowFpsSeconds = 0;
    let lastFrameTime = performance.now();
    const burnStart = performance.now();

    const spawnFire = (intensity: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w * 0.5;
      const cy = h * 0.52;
      const spreadX = Math.min(220, w * 0.34);

      const fireCount = particles.filter((p) => p.type === 'fire').length;
      const sparkCount = particles.filter((p) => p.type === 'spark').length;

      const toAddFire = Math.min(Math.floor(24 * intensity), maxFire - fireCount);
      for (let i = 0; i < toAddFire; i++) {
        particles.push({
          x: cx + (Math.random() - 0.5) * spreadX,
          y: cy + 55 - Math.random() * 90 * intensity,
          vx: (Math.random() - 0.5) * 1.6,
          vy: -(2.4 + Math.random() * 4.8),
          size: 10 + Math.random() * 24,
          life: 0,
          maxLife: 24 + Math.random() * 26,
          hue: 16 + Math.random() * 32,
          type: 'fire',
        });
      }

      const toAddSparks = Math.min(Math.floor(9 * intensity), maxSparks - sparkCount);
      for (let i = 0; i < toAddSparks; i++) {
        particles.push({
          x: cx + (Math.random() - 0.5) * spreadX * 1.1,
          y: cy + 40 - Math.random() * 110,
          vx: (Math.random() - 0.5) * 3.2,
          vy: -(3.2 + Math.random() * 5.8),
          size: 1.5 + Math.random() * 2.8,
          life: 0,
          maxLife: 45 + Math.random() * 45,
          hue: 35 + Math.random() * 22,
          type: 'spark',
        });
      }
    };

    const render = (now: number) => {
      const dt = Math.max(1, now - lastFrameTime);
      lastFrameTime = now;
      const fps = 1000 / dt;

      // Auto-halve particle caps if FPS drops below 50 for 1s
      if (fps < 50) {
        lowFpsSeconds += dt / 1000;
        if (lowFpsSeconds >= 1) {
          maxFire = Math.max(100, Math.floor(maxFire / 2));
          maxSparks = Math.max(40, Math.floor(maxSparks / 2));
          lowFpsSeconds = 0;
        }
      } else {
        lowFpsSeconds = Math.max(0, lowFpsSeconds - dt / 2000);
      }

      const elapsed = now - burnStart;
      const progress = Math.min(1, elapsed / 1800);
      setBurnProgress(progress);

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // Emit intensely during 0..1500ms, then gently emit residual embers
      if (elapsed < 1550) {
        const climb = Math.min(1, elapsed / 700);
        const fade = elapsed > 1150 ? Math.max(0, 1 - (elapsed - 1150) / 400) : 1;
        spawnFire(climb * fade);
      } else if (elapsed < 3400 && Math.random() < 0.28) {
        spawnFire(0.18);
      }

      ctx.globalCompositeOperation = 'lighter';

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        p.x += p.vx + Math.sin(p.life * 0.14 + i) * 0.45;
        p.y += p.vy;

        const ratio = p.life / p.maxLife;
        if (ratio >= 1) {
          particles.splice(i, 1);
          continue;
        }

        if (p.type === 'fire') {
          const alpha = (1 - ratio) * 0.65;
          const radius = p.size * (1 - ratio * 0.45);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
          grad.addColorStop(0, `hsla(${p.hue + 18}, 100%, 78%, ${alpha})`);
          grad.addColorStop(0.45, `hsla(${p.hue}, 98%, 55%, ${alpha * 0.85})`);
          grad.addColorStop(1, `hsla(${Math.max(4, p.hue - 12)}, 92%, 38%, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const alpha = (1 - ratio) * 0.95;
          ctx.fillStyle = `hsla(${p.hue}, 100%, 75%, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - ratio * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalCompositeOperation = 'source-over';

      if (elapsed < 4800 || particles.length > 0) {
        animRef.current = requestAnimationFrame(render);
      }
    };

    animRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    };
  }, [phase, prefersReduced]);

  const handleIgnite = () => {
    if (phase !== 'ready') return;

    if (prefersReduced) {
      setPhase('revealed');
      setShowBalloons(true);
      onRevealMusic();
      setCanContinue(true);
      return;
    }

    setPhase('burning');

    // Fire total 1.8s -> 18 emerges, balloons float up, music card slides in
    window.setTimeout(() => {
      setPhase('revealed');
      setShowBalloons(true);
      onRevealMusic();
    }, 1150);

    // 18 emerges at 1150ms, settles after 800ms (1950ms); "Story →" fades in 1.5s later
    window.setTimeout(() => {
      setCanContinue(true);
    }, 3450);
  };

  const dissolveClip = useMemo(() => {
    if (phase !== 'burning') return undefined;
    // Dissolve bottom-to-top cleanly across 0.25..0.85 burn progress
    const cut = Math.min(100, Math.max(0, ((burnProgress - 0.15) / 0.65) * 100));
    return `inset(0 0 ${cut}% 0)`;
  }, [burnProgress, phase]);

  return (
    <section
      onClick={() => {
        if (phase === 'ready') handleIgnite();
      }}
      className="relative h-full w-full overflow-hidden bg-[#050404] text-white flex flex-col items-center justify-center select-none"
    >
      {/* Faint silhouette sunset photo behind (fades in 600ms) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: phase === 'revealed' ? 0.55 : 0.34 }}
        transition={{ duration: 0.6 }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        <SafeImage
          src={contentConfig.ageScreen.silhouettePhoto}
          alt=""
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/75" />
      </motion.div>

      {/* Warm glow aura behind 18 during & after fire */}
      <motion.div
        aria-hidden="true"
        animate={{
          opacity: phase === 'burning' ? 0.85 : phase === 'revealed' ? 0.45 : 0,
          scale: phase === 'burning' ? 1.15 : 1,
        }}
        transition={{ duration: 0.7 }}
        className="pointer-events-none absolute w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] rounded-full bg-[radial-gradient(circle,rgba(249,115,22,0.5)_0%,rgba(234,88,12,0.18)_45%,transparent_72%)] blur-2xl"
      />

      {/* Rising Multi-Color Balloons (12 balloons, 150ms stagger, 6-9s rise with sine sway) */}
      {showBalloons && !prefersReduced && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-20">
          {BALLOON_SPECS.map((b, idx) => (
            <motion.div
              key={idx}
              initial={{ y: '112vh', x: 0, opacity: 0.95 }}
              animate={{
                y: '-32vh',
                x: [0, b.sway, -b.sway * 0.7, b.sway * 0.5, 0],
                opacity: [0.95, 1, 1, 0.85],
              }}
              transition={{
                y: { duration: b.duration, delay: b.delay, ease: 'linear' },
                x: { duration: b.duration, delay: b.delay, ease: 'easeInOut' },
                opacity: { duration: b.duration, delay: b.delay },
              }}
              style={{ left: `${b.left}%` }}
              className="absolute bottom-0 will-change-transform"
            >
              <svg width="58" height="96" viewBox="0 0 58 96" fill="none">
                <defs>
                  <radialGradient id={`bal-${idx}`} cx="35%" cy="28%" r="65%">
                    <stop offset="0%" stopColor={b.highlight} />
                    <stop offset="55%" stopColor={b.color} />
                    <stop offset="100%" stopColor="#1f1215" stopOpacity="0.85" />
                  </radialGradient>
                </defs>
                <ellipse cx="29" cy="32" rx="22" ry="27" fill={`url(#bal-${idx})`} />
                <ellipse
                  cx="21"
                  cy="22"
                  rx="5.5"
                  ry="9.5"
                  transform="rotate(-22 21 22)"
                  fill="rgba(255,255,255,0.42)"
                />
                <polygon points="26,58 32,58 29,63" fill={b.color} />
                <path
                  d="M29 63 Q 25 73 30 81 T 28 95"
                  stroke="rgba(255,255,255,0.55)"
                  strokeWidth="1.2"
                  fill="none"
                />
              </svg>
            </motion.div>
          ))}
        </div>
      )}

      {/* GPU Canvas Particle Layer for Fire & Sparks */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 w-full h-full"
      />

      {/* Center Stage Number */}
      <div className="relative z-10 flex flex-col items-center justify-center px-6 text-center">
        <div className="relative h-[180px] sm:h-[240px] flex items-center justify-center">
          {/* Rolling / Settled 17 -> burns away */}
          {phase !== 'revealed' && (
            <motion.button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleIgnite();
              }}
              disabled={phase !== 'ready'}
              aria-label={`Age ${previousAge}. Click to ignite birthday reveal.`}
              animate={{
                y: rollOvershoot ? 8 : 0,
                scale: phase === 'burning' ? 1.05 : 1,
                opacity: phase === 'burning' ? Math.max(0, 1 - burnProgress * 1.15) : 1,
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 16 }}
              style={{ clipPath: dissolveClip }}
              className={`font-sans font-extrabold text-[clamp(7.5rem,26vw,13.5rem)] leading-none tracking-[-0.04em] tabular-nums text-white drop-shadow-[0_14px_44px_rgba(0,0,0,0.75)] focus-visible:outline-none ${
                phase === 'ready' ? 'cursor-pointer hover:scale-[1.03] transition-transform' : 'cursor-default'
              }`}
            >
              {displayRollNum}
            </motion.button>
          )}

          {/* Emerging 18 (scale 0.85 -> 1, blur 12 -> 0px, 800ms) */}
          {phase === 'revealed' && (
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.85, filter: 'blur(12px)' }
              }
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              transition={{ duration: prefersReduced ? 0.3 : 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="font-sans font-extrabold text-[clamp(8rem,28vw,14.5rem)] leading-none tracking-[-0.04em] tabular-nums text-white drop-shadow-[0_0_48px_rgba(249,148,39,0.55)]"
            >
              {targetAge}
            </motion.div>
          )}
        </div>

        {/* Prompt / Celebration Copy & Continue Button */}
        <div className="mt-6 min-h-[104px] flex flex-col items-center justify-start">
          {phase === 'ready' && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              onClick={(e) => {
                e.stopPropagation();
                handleIgnite();
              }}
              className="px-6 py-3 min-h-[46px] rounded-full bg-white/12 hover:bg-white/20 border border-white/20 backdrop-blur-md text-xs sm:text-sm font-medium tracking-wide text-[#fef3e6] active:scale-95 transition-all cursor-pointer"
            >
              {contentConfig.ageScreen.tapPrompt}
            </motion.button>
          )}

          {phase === 'revealed' && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center gap-4"
            >
              <p className="font-serif italic text-xl sm:text-2xl text-[#fde6c4] tracking-wide">
                {contentConfig.ageScreen.celebrationLine}
              </p>

              <motion.button
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: canContinue ? 1 : 0, y: canContinue ? 0 : 12 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                disabled={!canContinue}
                onClick={(e) => {
                  e.stopPropagation();
                  if (canContinue) onNext();
                }}
                className="btn-brand-orange min-h-[48px] cursor-pointer whitespace-nowrap"
              >
                {contentConfig.ageScreen.storyButtonLabel}
              </motion.button>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
};
