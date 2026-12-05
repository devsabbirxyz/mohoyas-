import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { contentConfig } from '../content.config';

interface CurtainScreenProps {
  onCurtainOpened: () => void;
}

interface TimeParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

function getCountdownParts(targetIso: string): TimeParts {
  const target = new Date(targetIso).getTime();
  const now = Date.now();
  const diff = Math.max(0, target - now);

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return {
    days: String(Math.min(99, days)).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
  };
}

interface FlipDigitProps {
  digit: string;
}

const FlipDigit: React.FC<FlipDigitProps> = ({ digit }) => {
  const prevRef = useRef(digit);
  const [flipping, setFlipping] = useState(false);

  useEffect(() => {
    if (prevRef.current !== digit) {
      setFlipping(true);
      const timer = window.setTimeout(() => {
        prevRef.current = digit;
        setFlipping(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [digit]);

  return (
    <div className="relative w-9 h-12 sm:w-12 sm:h-16 rounded-md bg-[#111011] text-white shadow-[0_10px_24px_rgba(0,0,0,0.55)] border border-white/10 overflow-hidden select-none">
      {/* Static full digit */}
      <div className="absolute inset-0 flex items-center justify-center text-2xl sm:text-4xl font-bold tabular-nums tracking-tight">
        {digit}
      </div>

      {/* Animated top-half mechanical flip flap */}
      {flipping && (
        <motion.div
          key={`flap-${digit}`}
          initial={{ rotateX: 0 }}
          animate={{ rotateX: -90 }}
          transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
          style={{ transformOrigin: 'bottom center' }}
          className="absolute inset-x-0 top-0 h-1/2 bg-[#1a181a] overflow-hidden flex items-end justify-center border-b border-black/80"
        >
          <span className="translate-y-1/2 text-2xl sm:text-4xl font-bold tabular-nums leading-none">
            {prevRef.current}
          </span>
        </motion.div>
      )}

      {/* Center mechanical crease line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 h-[1.5px] bg-black/75 shadow-[0_1px_0_rgba(255,255,255,0.08)]"
      />
    </div>
  );
};

interface CountdownGroupProps {
  value: string;
  label: string;
}

const CountdownGroup: React.FC<CountdownGroupProps> = ({ value, label }) => (
  <div className="flex flex-col items-center gap-1.5">
    <div className="flex items-center gap-1">
      <FlipDigit digit={value[0] || '0'} />
      <FlipDigit digit={value[1] || '0'} />
    </div>
    <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#fce7df]/85 font-medium">
      {label}
    </span>
  </div>
);

export const CurtainScreen: React.FC<CurtainScreenProps> = ({ onCurtainOpened }) => {
  const prefersReduced = Boolean(useReducedMotion());
  const [timeParts, setTimeParts] = useState<TimeParts>(() =>
    getCountdownParts(contentConfig.birthdayDate)
  );
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeParts(getCountdownParts(contentConfig.birthdayDate));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const handleOpenCurtain = () => {
    if (opening) return;
    setOpening(true);
    // 1.8s curtain slide + 400ms dramatic black stage before age screen
    const totalMs = prefersReduced ? 450 : 2200;
    window.setTimeout(() => {
      onCurtainOpened();
    }, totalMs);
  };

  return (
    <section className="relative h-full w-full overflow-hidden bg-black flex items-center justify-center">
      {/* Left Velvet Theater Curtain */}
      <motion.div
        aria-hidden="true"
        initial={{ x: '0%', scaleX: 1 }}
        animate={opening ? { x: '-102%', scaleX: 0.35 } : { x: '0%', scaleX: 1 }}
        transition={{
          duration: prefersReduced ? 0.35 : 1.8,
          ease: [0.65, 0, 0.35, 1],
        }}
        style={{ transformOrigin: 'left center' }}
        className="absolute inset-y-[-4%] left-0 w-[52%] z-20 will-change-transform"
      >
        <div
          className={`w-full h-full curtain-pleats shadow-[inset_-24px_0_48px_rgba(0,0,0,0.65)] ${
            !opening && !prefersReduced ? 'animate-curtain-sway' : ''
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/60" />
      </motion.div>

      {/* Right Velvet Theater Curtain (80ms stagger after left) */}
      <motion.div
        aria-hidden="true"
        initial={{ x: '0%', scaleX: 1 }}
        animate={opening ? { x: '102%', scaleX: 0.35 } : { x: '0%', scaleX: 1 }}
        transition={{
          duration: prefersReduced ? 0.35 : 1.8,
          delay: prefersReduced ? 0 : 0.08,
          ease: [0.65, 0, 0.35, 1],
        }}
        style={{ transformOrigin: 'right center' }}
        className="absolute inset-y-[-4%] right-0 w-[52%] z-20 will-change-transform"
      >
        <div
          className={`w-full h-full curtain-pleats shadow-[inset_24px_0_48px_rgba(0,0,0,0.65)] ${
            !opening && !prefersReduced ? 'animate-curtain-sway' : ''
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/60" />
      </motion.div>

      {/* Warm center stage spotlight across closed curtains */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: opening ? 0 : 1 }}
        transition={{ duration: 0.45 }}
        className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(ellipse_at_center,rgba(255,190,155,0.22)_0%,rgba(20,2,5,0.35)_60%,rgba(0,0,0,0.72)_100%)]"
      />

      {/* Center Content Overlay (Fades cleanly when curtain opens) */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: opening ? 0 : 1, y: opening ? -12 : 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className={`relative z-30 w-full max-w-2xl px-4 text-center flex flex-col items-center ${
          opening ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        <h1 className="font-serif text-[clamp(2.35rem,7vw,4.2rem)] font-medium tracking-tight text-[#fff8f0] drop-shadow-[0_6px_22px_rgba(0,0,0,0.65)] text-balance leading-tight">
          {contentConfig.curtain.title}
        </h1>

        <p className="mt-2 font-serif italic text-sm sm:text-lg text-[#ffe8dc]/95 drop-shadow-[0_3px_12px_rgba(0,0,0,0.65)]">
          {contentConfig.curtain.subtitle}
        </p>

        {/* Mechanical Flip-Clock Countdown */}
        <div
          aria-label="Birthday countdown timer"
          className="mt-7 sm:mt-9 flex items-start justify-center gap-2 sm:gap-4"
        >
          <CountdownGroup value={timeParts.days} label="Days" />
          <span className="text-2xl sm:text-3xl font-bold text-[#ffded2]/80 mt-2.5 sm:mt-3.5">:</span>
          <CountdownGroup value={timeParts.hours} label="Hours" />
          <span className="text-2xl sm:text-3xl font-bold text-[#ffded2]/80 mt-2.5 sm:mt-3.5">:</span>
          <CountdownGroup value={timeParts.minutes} label="Minutes" />
          <span className="text-2xl sm:text-3xl font-bold text-[#ffded2]/80 mt-2.5 sm:mt-3.5">:</span>
          <CountdownGroup value={timeParts.seconds} label="Seconds" />
        </div>

        <p className="mt-6 text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#fce7df]/80">
          {contentConfig.curtain.scrollHint}
        </p>

        <button
          type="button"
          onClick={handleOpenCurtain}
          disabled={opening}
          className="mt-4 inline-flex items-center justify-center min-h-[48px] px-8 py-3 rounded-lg bg-[#fff5eb] text-[#5c0b18] font-semibold text-sm sm:text-base tracking-wide shadow-[0_14px_36px_rgba(0,0,0,0.55)] hover:bg-white active:scale-[0.96] transition-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white whitespace-nowrap cursor-pointer"
        >
          {contentConfig.curtain.buttonLabel}
        </button>
      </motion.div>
    </section>
  );
};
