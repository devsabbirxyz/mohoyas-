import React, { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Delete } from 'lucide-react';
import { contentConfig } from '../content.config';
import { SafeImage } from '../components/SafeImage';

interface LockScreenProps {
  onUnlock: () => void;
}

const KEYPAD_ROWS: Array<Array<{ value: string; letters?: string }>> = [
  [
    { value: '1', letters: '' },
    { value: '2', letters: 'ABC' },
    { value: '3', letters: 'DEF' },
  ],
  [
    { value: '4', letters: 'GHI' },
    { value: '5', letters: 'JKL' },
    { value: '6', letters: 'MNO' },
  ],
  [
    { value: '7', letters: 'PQRS' },
    { value: '8', letters: 'TUV' },
    { value: '9', letters: 'WXYZ' },
  ],
];

export const LockScreen: React.FC<LockScreenProps> = ({ onUnlock }) => {
  const prefersReduced = Boolean(useReducedMotion());
  const [digits, setDigits] = useState<string>('');
  const [error, setError] = useState<boolean>(false);
  const [unlocked, setUnlocked] = useState<boolean>(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const pinLength = contentConfig.pin.length;

  const verifyPin = useCallback(
    (candidate: string) => {
      if (candidate === contentConfig.pin) {
        setUnlocked(true);
        setError(false);
        // Shackle lifts 350ms, then dissolves into curtain screen
        window.setTimeout(() => {
          onUnlock();
        }, prefersReduced ? 300 : 750);
      } else {
        setError(true);
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(110);
          } catch {
            // ignore unsupported devices
          }
        }
        window.setTimeout(() => {
          setDigits('');
        }, 480);
      }
    },
    [onUnlock, prefersReduced]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (unlocked || digits.length >= pinLength) return;
      setError(false);
      setActiveKey(digit);
      window.setTimeout(() => setActiveKey(null), 200);

      const next = digits + digit;
      setDigits(next);

      if (next.length === pinLength) {
        window.setTimeout(() => verifyPin(next), 140);
      }
    },
    [digits, pinLength, unlocked, verifyPin]
  );

  const handleBackspace = useCallback(() => {
    if (unlocked || digits.length === 0) return;
    setError(false);
    setDigits((prev) => prev.slice(0, -1));
  }, [digits.length, unlocked]);

  const handleClear = useCallback(() => {
    if (unlocked) return;
    setError(false);
    setDigits('');
  }, [unlocked]);

  // Desktop keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape') {
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace, handleClear]);

  return (
    <section className="relative h-full w-full overflow-hidden bg-[#0c0a0b] text-white flex items-center justify-center px-5 py-8">
      {/* Blurred backdrop fading in over 400ms */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        aria-hidden="true"
        className="absolute inset-0"
      >
        <SafeImage
          src={contentConfig.lock.backdropPhoto}
          alt=""
          className="w-full h-full object-cover scale-110 blur-2xl opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-[#140e12]/72 to-black/85 backdrop-blur-md" />
      </motion.div>

      {/* Phone-style Passcode Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: unlocked ? 0.92 : 1, scale: unlocked ? 1.03 : 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[330px] flex flex-col items-center"
      >
        {/* Padlock icon with lifting shackle */}
        <div className="mb-4 flex items-center justify-center">
          <svg
            width="38"
            height="42"
            viewBox="0 0 38 42"
            fill="none"
            aria-hidden="true"
            className="text-white/95"
          >
            <motion.path
              d="M11.5 18V12.5C11.5 8.35786 14.8579 5 19 5C23.1421 5 26.5 8.35786 26.5 12.5V18"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              animate={
                unlocked
                  ? { y: -6, rotate: -14, originX: '11.5px', originY: '18px' }
                  : { y: 0, rotate: 0 }
              }
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            />
            <rect
              x="7.5"
              y="18"
              width="23"
              height="18"
              rx="4.5"
              fill={unlocked ? 'rgba(240,148,39,0.28)' : 'rgba(255,255,255,0.12)'}
              stroke="currentColor"
              strokeWidth="2.2"
            />
            <circle cx="19" cy="27" r="2.2" fill="currentColor" />
          </svg>
        </div>

        <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-white">
          {unlocked ? 'Unlocked' : contentConfig.lock.heading}
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-white/65 text-center">
          {contentConfig.lock.subheading}
        </p>

        {/* Four PIN Dots with spring fill & 6-step error shake */}
        <div
          className={`mt-7 mb-2 flex items-center justify-center gap-5 ${
            error ? 'animate-pin-shake' : ''
          }`}
          role="status"
          aria-live="polite"
          aria-label={`${digits.length} of ${pinLength} digits entered`}
        >
          {Array.from({ length: pinLength }).map((_, idx) => {
            const filled = idx < digits.length;
            return (
              <motion.span
                key={idx}
                animate={{
                  scale: filled ? 1.12 : 1,
                  backgroundColor: unlocked
                    ? '#f09427'
                    : error
                    ? '#fb7185'
                    : filled
                    ? '#ffffff'
                    : 'rgba(255,255,255,0)',
                  borderColor: unlocked
                    ? '#f09427'
                    : error
                    ? '#fb7185'
                    : 'rgba(255,255,255,0.75)',
                }}
                transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                className="w-3.5 h-3.5 rounded-full border-[1.5px]"
              />
            );
          })}
        </div>

        {/* Fixed-height error / status message area (zero layout jump) */}
        <div className="h-6 flex items-center justify-center mb-4">
          {error ? (
            <span className="text-xs font-medium text-[#fda4af]">
              {contentConfig.lock.errorText}
            </span>
          ) : (
            <span className="text-[11px] text-white/45 tracking-wide">
              {contentConfig.lock.hintLabel}
            </span>
          )}
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-x-6 gap-y-4 w-full max-w-[264px]">
          {KEYPAD_ROWS.flat().map((key) => {
            const isPressed = activeKey === key.value;
            return (
              <button
                key={key.value}
                type="button"
                disabled={unlocked}
                onClick={() => handleDigit(key.value)}
                className={`relative w-[70px] h-[70px] sm:w-[74px] sm:h-[74px] mx-auto rounded-full flex flex-col items-center justify-center border border-white/15 backdrop-blur-md transition-all duration-150 select-none active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  isPressed
                    ? 'bg-white/35 text-white scale-95'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <span className="text-2xl font-normal leading-none tabular-nums">
                  {key.value}
                </span>
                {key.letters && (
                  <span className="text-[9px] tracking-[0.18em] text-white/60 mt-1 leading-none">
                    {key.letters}
                  </span>
                )}
              </button>
            );
          })}

          {/* Bottom Row: Clear, 0, Backspace */}
          <button
            type="button"
            disabled={unlocked || digits.length === 0}
            onClick={handleClear}
            className="w-[70px] h-[70px] sm:w-[74px] sm:h-[74px] mx-auto rounded-full flex items-center justify-center text-xs font-medium text-white/65 hover:text-white disabled:opacity-30 transition-colors active:scale-95"
          >
            Clear
          </button>

          <button
            type="button"
            disabled={unlocked}
            onClick={() => handleDigit('0')}
            className={`w-[70px] h-[70px] sm:w-[74px] sm:h-[74px] mx-auto rounded-full flex items-center justify-center border border-white/15 backdrop-blur-md transition-all duration-150 select-none active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              activeKey === '0'
                ? 'bg-white/35 text-white scale-95'
                : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            <span className="text-2xl font-normal leading-none tabular-nums">0</span>
          </button>

          <button
            type="button"
            disabled={unlocked || digits.length === 0}
            onClick={handleBackspace}
            aria-label="Delete last digit"
            className="w-[70px] h-[70px] sm:w-[74px] sm:h-[74px] mx-auto rounded-full flex items-center justify-center text-white/75 hover:text-white disabled:opacity-30 transition-colors active:scale-95"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </motion.div>
    </section>
  );
};
