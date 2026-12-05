import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { contentConfig, type PhotoItem } from '../content.config';
import { SafeImage } from '../components/SafeImage';

interface IntroScreenProps {
  onOpenSurprise: () => void;
}

const SprocketRow: React.FC = () => (
  <div className="flex flex-col justify-between py-2 gap-2.5 w-3.5 shrink-0 items-center">
    {Array.from({ length: 6 }).map((_, idx) => (
      <span
        key={idx}
        className="w-2 h-3 rounded-[2px] bg-[#f4ece0]/85 shadow-inner"
      />
    ))}
  </div>
);

interface FilmStripColumnProps {
  photos: PhotoItem[];
  direction: 'top' | 'bottom';
  reducedMotion: boolean;
}

const FilmStripColumn: React.FC<FilmStripColumnProps> = ({
  photos,
  direction,
  reducedMotion,
}) => {
  // Duplicate frames for seamless 30s loop
  const looped = [...photos, ...photos, ...photos, ...photos];
  const enterY = direction === 'top' ? '-38vh' : '38vh';

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 0 } : { y: enterY, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{
        duration: reducedMotion ? 0.3 : 1.5,
        ease: [0.22, 1, 0.36, 1],
        delay: direction === 'top' ? 0.15 : 0.32,
      }}
      className="relative h-[165vh] w-[132px] sm:w-[164px] md:w-[186px] bg-[#121010] shadow-[0_20px_60px_rgba(0,0,0,0.65)] border-x border-white/10 overflow-hidden will-change-transform"
    >
      <div
        className={`flex flex-col ${
          reducedMotion
            ? ''
            : direction === 'top'
            ? 'animate-film-down'
            : 'animate-film-up'
        }`}
      >
        {looped.map((photo, index) => (
          <motion.div
            key={`${photo.id}-${index}`}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: 0.55,
              delay: Math.min(index, 5) * 0.12 + 0.25,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="flex items-stretch px-1 py-1.5 border-b border-white/10"
          >
            <SprocketRow />
            <div className="flex-1 flex flex-col">
              <div className="flex items-center justify-between px-1 pb-0.5 text-[8px] font-mono tracking-wider text-[#d9a76a]/80">
                <span>{(index % 12) + 18}A</span>
                <span>KODAK 400</span>
              </div>
              <div className="aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-[#221a1a]">
                <SafeImage
                  src={photo.src}
                  alt={photo.alt}
                  className="w-full h-full object-cover contrast-[1.04] sepia-[0.08]"
                />
              </div>
            </div>
            <SprocketRow />
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};

export const IntroScreen: React.FC<IntroScreenProps> = ({ onOpenSurprise }) => {
  const prefersReduced = Boolean(useReducedMotion());
  const [canClick, setCanClick] = useState(false);
  const [buttonPulse, setButtonPulse] = useState(false);
  const [clicked, setClicked] = useState(false);

  const nameChars = contentConfig.name.split('');

  useEffect(() => {
    const enableTimer = window.setTimeout(() => setCanClick(true), prefersReduced ? 350 : 1200);
    const pulseTimer = window.setTimeout(() => setButtonPulse(true), prefersReduced ? 500 : 3000);
    return () => {
      clearTimeout(enableTimer);
      clearTimeout(pulseTimer);
    };
  }, [prefersReduced]);

  const handleClick = () => {
    if (!canClick || clicked) return;
    setClicked(true);
    onOpenSurprise();
  };

  return (
    <section className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#5d0c1a] via-[#470712] to-[#280309] text-[#f8f1e5] flex items-center">
      {/* Warm velvet atmospheric vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_24%_44%,rgba(229,144,104,0.16),transparent_54%),radial-gradient(circle_at_85%_80%,rgba(0,0,0,0.45),transparent_55%)]"
      />

      {/* Two diagonally tilted film strips: top leans right, bottom sweeps left (~28deg like video), entering from TOP and BOTTOM */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-[-42vh] right-[2%] sm:right-[10%] md:right-[14%] lg:right-[16%] flex items-center gap-4 sm:gap-6 rotate-[28deg] origin-center opacity-45 sm:opacity-95"
      >
        <FilmStripColumn
          photos={contentConfig.intro.topStripPhotos}
          direction="top"
          reducedMotion={prefersReduced}
        />
        <FilmStripColumn
          photos={contentConfig.intro.bottomStripPhotos}
          direction="bottom"
          reducedMotion={prefersReduced}
        />
      </div>

      {/* Subtle left contrast gradient so typography stays crisp on 390px mobile */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#3a060f]/95 via-[#430712]/75 to-transparent sm:via-[#430712]/35"
      />

      {/* Foreground Hero Content (Center-Left) */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 md:px-16 flex flex-col justify-between min-h-[82dvh] sm:min-h-0 sm:justify-center py-12">
        <div className="my-auto max-w-xl">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 0.78, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-xs sm:text-sm tracking-[0.26em] uppercase text-[#e7cfb2] mb-3 font-medium"
          >
            Eighteenth Edition · Private Gift
          </motion.p>

          {/* Letter-by-letter masked script reveal (80ms per letter) */}
          <h1
            className="font-script text-[clamp(4.4rem,13vw,8.2rem)] leading-[1.04] text-[#fbf4e9] drop-shadow-[0_8px_28px_rgba(0,0,0,0.42)] flex flex-wrap"
            aria-label={contentConfig.name}
          >
            {nameChars.map((char, idx) => (
              <span key={`${char}-${idx}`} className="inline-block overflow-hidden py-1 pr-0.5">
                <motion.span
                  initial={prefersReduced ? { opacity: 0 } : { y: '110%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{
                    duration: prefersReduced ? 0.3 : 0.75,
                    delay: prefersReduced ? 0 : idx * 0.08 + 0.15,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="inline-block will-change-transform"
                >
                  {char}
                </motion.span>
              </span>
            ))}
          </h1>

          {/* Subtitle line underneath */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: prefersReduced ? 0.3 : 0.85,
              delay: prefersReduced ? 0.1 : 0.85,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-4 sm:mt-5 text-base sm:text-xl font-serif italic text-[#f3e4d0]/90 max-w-md leading-relaxed"
          >
            {contentConfig.intro.subtitle}
          </motion.p>

          {/* Bottom single CTA button — settles in 2.4s, soft pulse after 3s */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: prefersReduced ? 0.3 : 0.85,
              delay: prefersReduced ? 0.15 : 1.35,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-10 sm:mt-12"
          >
            <button
              type="button"
              onClick={handleClick}
              disabled={!canClick || clicked}
              className={`group relative inline-flex items-center justify-center min-h-[50px] px-8 py-3.5 rounded-lg bg-[#f6ecd9] text-[#450712] font-semibold text-sm sm:text-base tracking-wide shadow-[0_14px_38px_rgba(0,0,0,0.45)] transition-transform duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f6ecd9] whitespace-nowrap ${
                !canClick || clicked
                  ? 'opacity-60 cursor-wait'
                  : 'hover:bg-white cursor-pointer'
              } ${buttonPulse && !clicked && !prefersReduced ? 'animate-soft-pulse' : ''}`}
            >
              <span>{contentConfig.intro.buttonLabel}</span>
            </button>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
