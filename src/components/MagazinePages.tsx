import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { contentConfig } from '../content.config';
import { SafeImage } from './SafeImage';

/** Exact 18-page editorial magazine renderer matching Mohuya's birthday edition. */

interface MagazinePageProps {
  pageNumber: number; // 1..18
  animateEntrance?: boolean;
  onFinishMagazine?: () => void;
}

const BarcodeGraphic: React.FC<{ code: string; darkMode?: boolean }> = ({
  code,
  darkMode = false,
}) => (
  <div
    className={`w-[70px] h-[34px] px-1.5 py-1 rounded-[2px] flex flex-col items-center justify-between ${
      darkMode ? 'bg-white/95' : 'bg-white'
    }`}
  >
    <div className="flex items-end gap-[1.3px] h-[18px] w-full justify-center">
      {[2, 1, 2.5, 1, 1.5, 1, 2, 1, 3, 1, 1.5, 2, 1, 2].map((w, i) => (
        <span key={i} className="bg-[#111111] h-full" style={{ width: `${w}px` }} />
      ))}
    </div>
    <span className="text-[5.5px] font-mono tracking-[0.12em] text-[#111111] leading-none">
      {code}
    </span>
  </div>
);

const WashiTape: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    aria-hidden="true"
    className={`pointer-events-none absolute w-10 h-3 bg-[#E9C46A]/70 shadow-[0_1px_2px_rgba(0,0,0,0.08)] ${className}`}
  />
);

const FeatherSvg: React.FC = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 64 64"
    fill="none"
    className="w-9 h-9 sm:w-11 sm:h-11 text-[#8C877F]/60"
  >
    <path
      d="M52 10 C38 12, 22 24, 14 42 L10 54 L22 50 C40 42, 52 26, 52 10 Z"
      stroke="currentColor"
      strokeWidth="1.2"
      fill="rgba(185, 138, 90, 0.08)"
    />
    <path d="M52 10 L10 54" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    <path d="M36 26 L26 24 M30 32 L21 31 M42 20 L34 18 M25 38 L27 46" stroke="currentColor" strokeWidth="0.9" />
  </svg>
);

const CountUpStat: React.FC<{
  target: number | null;
  display: string;
  active: boolean;
}> = ({ target, display, active }) => {
  const [val, setVal] = useState<number>(target === null ? 0 : 0);

  useEffect(() => {
    if (target === null) return;
    if (!active) {
      setVal(target);
      return;
    }
    const start = performance.now();
    const duration = 1200;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(eased * target));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, target]);

  return <span>{target === null ? display : val}</span>;
};

const PageFooterNumber: React.FC<{ num: number; align: 'left' | 'right' }> = ({
  num,
  align,
}) => (
  <span
    className={`absolute bottom-2.5 ${
      align === 'left' ? 'left-3.5' : 'right-3.5'
    } font-serif text-[10px] text-[#8C877F] tabular-nums select-none`}
  >
    {String(num).padStart(2, '0')}
  </span>
);

const BackCoverPage: React.FC<{ onFinishMagazine?: () => void }> = ({
  onFinishMagazine,
}) => {
  const [showBtn, setShowBtn] = useState(false);
  const mag = contentConfig.magazine.backCover;

  useEffect(() => {
    const t = window.setTimeout(() => setShowBtn(true), 1000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="relative w-full h-full bg-[#15110E] text-[#FBF8F2] flex flex-col items-center justify-center p-6 text-center select-none overflow-hidden">
      <div className="my-auto flex flex-col items-center gap-5">
        <p className="font-hand text-3xl sm:text-4xl text-[#F3EFE6]">
          {mag.title}
        </p>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: showBtn ? 1 : 0, y: showBtn ? 0 : 10 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {onFinishMagazine && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onFinishMagazine();
              }}
              className="btn-brand-orange min-h-[46px] text-sm sm:text-base cursor-pointer whitespace-nowrap"
            >
              {mag.continueButtonLabel}
            </button>
          )}
        </motion.div>

        <div className="mt-2">
          <BarcodeGraphic code={mag.barcodeCode} darkMode />
        </div>
      </div>
      <span className="absolute bottom-3 text-[9px] font-serif tracking-[0.22em] text-[#8C877F]">
        18 / 18
      </span>
    </div>
  );
};

export const MagazinePage: React.FC<MagazinePageProps> = ({
  pageNumber,
  animateEntrance = true,
  onFinishMagazine,
}) => {
  const mag = contentConfig.magazine;
  const itemAnim = (idx: number) =>
    animateEntrance
      ? {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.4,
            delay: idx * 0.08,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        }
      : { initial: false as const, animate: { opacity: 1, y: 0 } };

  switch (pageNumber) {
    // PAGE 1: FRONT COVER
    case 1:
      return (
        <div className="relative w-full h-full overflow-hidden bg-[#1e1916] text-white select-none">
          <SafeImage
            src={mag.coverPhoto}
            alt="Mohuya Birthday Magazine Front Cover"
            className="w-full h-full object-cover object-top"
          />
          {/* Dark top gradient (45% black to transparent over top 35%) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[35%] bg-gradient-to-b from-black/45 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-black/60 via-black/20 to-transparent"
          />

          {/* Masthead "MOHUYA" (Didone-style Playfair Display, ~80% width, tight tracking) */}
          <div className="absolute inset-x-0 top-3 sm:top-4 px-4 flex flex-col items-center">
            <h2 className="w-[88%] text-center font-display font-bold tracking-[-0.02em] leading-[0.88] text-[clamp(2.4rem,7vw,4.3rem)] text-white drop-shadow-[0_3px_14px_rgba(0,0,0,0.45)]">
              {mag.masthead}
            </h2>
            <p className="w-[88%] text-right mt-1 text-[8px] sm:text-[10px] tracking-[0.22em] uppercase text-white/90 font-serif">
              {mag.issueLine}
            </p>
          </div>

          {/* Left column vertically around 40% to 75% */}
          <div className="absolute left-4 sm:left-6 top-[44%] max-w-[78%]">
            <p className="text-[7px] sm:text-[9px] tracking-[0.2em] uppercase text-white/95 font-medium drop-shadow">
              {mag.coverKicker}
            </p>
            <p className="mt-1 font-display font-semibold text-[clamp(1.7rem,5.2vw,3.1rem)] leading-[0.95] text-white tracking-[-0.01em] drop-shadow-[0_4px_18px_rgba(0,0,0,0.5)]">
              {mag.coverBigWord}
            </p>
            <p className="mt-1 font-serif italic text-xs sm:text-base tracking-[0.16em] uppercase text-[#F3EFE6] drop-shadow">
              {mag.coverSubWord}
            </p>
          </div>

          {/* Bottom strip: Featuring left + 70x34px barcode right */}
          <div className="absolute inset-x-4 sm:inset-x-5 bottom-4 flex items-end justify-between gap-2">
            <p className="text-[8px] sm:text-[9px] tracking-[0.14em] uppercase text-white/95 max-w-[65%] leading-snug drop-shadow">
              {mag.coverFeaturing}
            </p>
            <BarcodeGraphic code={mag.barcodeCode} />
          </div>
        </div>
      );

    // PAGE 2: INSIDE FRONT COVER
    case 2:
      return (
        <div className="relative w-full h-full bg-[#FBF8F2] p-3 overflow-hidden select-none">
          <div className="relative w-full h-full overflow-hidden">
            <SafeImage
              src={mag.insideFrontPhoto}
              alt="Inside front cover portrait of Mohuya"
              className="w-full h-full object-cover"
            />
            <span className="absolute right-2.5 bottom-2 font-hand text-sm sm:text-base text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]">
              {mag.insideFrontCredit}
            </span>
          </div>
          <PageFooterNumber num={2} align="left" />
        </div>
      );

    // PAGE 3: TABLE OF CONTENTS
    case 3:
      return (
        <div className="relative w-full h-full bg-[#FBF8F2] p-3.5 sm:p-5 flex gap-2 sm:gap-3 text-[#111111] overflow-hidden select-none">
          {/* Left vertical TABLE OF CONTENTS (-90 deg) */}
          <div className="w-4 shrink-0 flex items-center justify-center">
            <span
              className="text-[8px] sm:text-[10px] tracking-[0.28em] uppercase text-[#8C877F] whitespace-nowrap font-serif"
              style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
            >
              {mag.tocLabel}
            </span>
          </div>

          {/* Center 10 numbered rows */}
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <div className="divide-y divide-[#D9D2C4]">
              {mag.tocRows.map((row, idx) => (
                <motion.div
                  key={row.number}
                  {...itemAnim(idx)}
                  className="py-[3px] sm:py-[4px] flex items-baseline gap-1.5"
                >
                  <span className="font-serif text-[10px] sm:text-[11px] text-[#E8891A] tabular-nums shrink-0">
                    {row.number}
                  </span>
                  <div className="min-w-0 leading-tight">
                    <span className="block font-serif text-[9px] sm:text-[10px] uppercase tracking-[0.08em] font-semibold text-[#111111] truncate">
                      {row.title}
                    </span>
                    <span className="block font-serif italic text-[8px] sm:text-[9.5px] text-[#5E5A54] truncate">
                      {row.caption}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Right half: 3 x 4 photo grid fading in 60ms apart */}
          <div className="w-[42%] shrink-0 grid grid-cols-3 grid-rows-4 gap-[4px] sm:gap-[6px] py-1">
            {mag.tocGridPhotos.map((src, idx) => (
              <motion.div
                key={idx}
                initial={animateEntrance ? { opacity: 0 } : false}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                className="overflow-hidden rounded-[1px]"
              >
                <SafeImage
                  src={src}
                  alt={`Table of contents preview ${idx + 1}`}
                  fallbackIndex={idx}
                  className="w-full h-full object-cover"
                />
              </motion.div>
            ))}
          </div>

          <PageFooterNumber num={3} align="right" />
        </div>
      );

    // PAGE 4: EDITORIAL LETTER (LEFT)
    case 4:
      return (
        <div className="relative w-full h-full bg-[#FBF8F2] p-5 sm:p-8 flex flex-col justify-between text-[#111111] overflow-hidden select-none">
          <div className="my-auto">
            <motion.h3
              {...itemAnim(0)}
              className="font-display text-[22px] sm:text-[28px] text-[#111111] leading-tight border-b border-[#D9D2C4] pb-2"
            >
              {mag.editorialLetter.title}
            </motion.h3>

            <motion.p
              {...itemAnim(1)}
              className="mt-4 font-serif text-[12px] sm:text-[14px] leading-[1.7] text-[#3B2B20]"
            >
              <span className="float-left font-display text-[50px] sm:text-[64px] leading-[0.78] pr-2 pt-1 text-[#111111]">
                {mag.editorialLetter.dropCap}
              </span>
              {mag.editorialLetter.bodyAfterDropCap}
            </motion.p>

            <motion.p
              {...itemAnim(2)}
              className="mt-6 font-hand text-[22px] sm:text-[26px] text-[#5E5A54]"
            >
              {mag.editorialLetter.signature}
            </motion.p>
          </div>
          <PageFooterNumber num={4} align="left" />
        </div>
      );

    // PAGE 5: EDITORIAL LETTER (RIGHT)
    case 5:
      return (
        <div className="relative w-full h-full bg-[#FBF8F2] p-5 sm:p-7 flex flex-col items-center justify-center overflow-hidden select-none">
          <motion.div
            {...itemAnim(0)}
            className="w-[84%] h-[80%] bg-white p-[8px] sm:p-[10px] shadow-[0_10px_24px_rgba(40,30,20,0.14)] rotate-[1.5deg] flex flex-col"
          >
            <div className="flex-1 overflow-hidden">
              <SafeImage
                src={mag.editorialLetter.rightPhoto}
                alt="Editorial letter portrait of Mohuya"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
          <motion.p
            {...itemAnim(1)}
            className="mt-3 font-hand text-base sm:text-xl text-[#5E5A54]"
          >
            {mag.editorialLetter.rightCaption}
          </motion.p>
          <PageFooterNumber num={5} align="right" />
        </div>
      );

    // PAGE 6: WHO IS MOHUYA (LEFT) — SVG TORN-PAPER BOTTOM EDGE
    case 6:
      return (
        <div className="relative w-full h-full bg-[#FBF8F2] p-5 sm:p-7 flex flex-col overflow-hidden select-none">
          <motion.span
            {...itemAnim(0)}
            className="text-[9px] sm:text-[10px] tracking-[0.26em] uppercase text-[#8C877F] font-serif mb-2.5"
          >
            {mag.whoIsMohuya.kicker}
          </motion.span>

          <motion.div {...itemAnim(1)} className="relative flex-1 w-full overflow-hidden">
            <svg width="0" height="0" className="absolute">
              <defs>
                <clipPath id="tornPaperClip" clipPathUnits="objectBoundingBox">
                  <path d="M 0 0 L 1 0 L 1 0.90 L 0.94 0.94 L 0.88 0.89 L 0.82 0.95 L 0.75 0.91 L 0.68 0.96 L 0.60 0.90 L 0.53 0.95 L 0.45 0.91 L 0.37 0.97 L 0.29 0.90 L 0.22 0.95 L 0.14 0.90 L 0.06 0.94 L 0 0.91 Z" />
                </clipPath>
              </defs>
            </svg>
            <div
              className="w-full h-full overflow-hidden"
              style={{ clipPath: 'url(#tornPaperClip)' }}
            >
              <SafeImage
                src={mag.whoIsMohuya.leftPhoto}
                alt="Cover story portrait of Mohuya"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
          <PageFooterNumber num={6} align="left" />
        </div>
      );

    // PAGE 7: WHO IS MOHUYA (RIGHT) — THREE COUNT-UP STATS
    case 7:
      return (
        <div className="relative w-full h-full bg-[#FBF8F2] p-6 sm:p-9 flex flex-col justify-center text-[#111111] overflow-hidden select-none">
          <div className="divide-y divide-[#D9D2C4]">
            {mag.whoIsMohuya.stats.map((stat, idx) => (
              <motion.div
                key={stat.label}
                {...itemAnim(idx)}
                className="py-4 sm:py-6 flex flex-col items-center text-center"
              >
                <span className="font-display text-4xl sm:text-6xl leading-none text-[#111111] tabular-nums">
                  <CountUpStat
                    target={stat.target}
                    display={stat.display}
                    active={animateEntrance}
                  />
                </span>
                <span className="mt-2 font-serif text-[9px] sm:text-[11px] tracking-[0.22em] uppercase text-[#5E5A54]">
                  {stat.label}
                </span>
              </motion.div>
            ))}
          </div>
          <PageFooterNumber num={7} align="right" />
        </div>
      );

    // PAGE 8: THE GALLERY (LEFT) — 4-PHOTO ASYMMETRIC COLLAGE WITH WASHI TAPE
    case 8:
      return (
        <div className="relative w-full h-full bg-[#FBF8F2] p-4 sm:p-6 overflow-hidden select-none">
          <div className="relative w-full h-full grid grid-cols-12 grid-rows-12 gap-2.5">
            <motion.div
              {...itemAnim(0)}
              style={{ transform: `rotate(${mag.gallery.collagePhotos[0].rotation}deg)` }}
              className="relative col-span-7 row-span-6 bg-white p-1.5 shadow-md"
            >
              <WashiTape className="-top-1.5 left-1/3 -rotate-6" />
              <SafeImage
                src={mag.gallery.collagePhotos[0].src}
                alt={mag.gallery.collagePhotos[0].alt}
                className="w-full h-full object-cover"
              />
            </motion.div>

            <motion.div
              {...itemAnim(1)}
              style={{ transform: `rotate(${mag.gallery.collagePhotos[1].rotation}deg)` }}
              className="relative col-span-5 row-span-5 mt-3 bg-white p-1.5 shadow-md"
            >
              <WashiTape className="-top-1.5 right-2 rotate-12" />
              <SafeImage
                src={mag.gallery.collagePhotos[1].src}
                alt={mag.gallery.collagePhotos[1].alt}
                className="w-full h-full object-cover"
              />
            </motion.div>

            <motion.div
              {...itemAnim(2)}
              style={{ transform: `rotate(${mag.gallery.collagePhotos[2].rotation}deg)` }}
              className="relative col-span-5 row-span-6 bg-white p-1.5 shadow-md"
            >
              <WashiTape className="-top-1.5 left-2 rotate-6" />
              <SafeImage
                src={mag.gallery.collagePhotos[2].src}
                alt={mag.gallery.collagePhotos[2].alt}
                className="w-full h-full object-cover"
              />
            </motion.div>

            <motion.div
              {...itemAnim(3)}
              style={{ transform: `rotate(${mag.gallery.collagePhotos[3].rotation}deg)` }}
              className="relative col-span-7 row-span-6 bg-white p-1.5 shadow-md"
            >
              <WashiTape className="-top-1.5 right-1/4 -rotate-3" />
              <SafeImage
                src={mag.gallery.collagePhotos[3].src}
                alt={mag.gallery.collagePhotos[3].alt}
                className="w-full h-full object-cover"
              />
            </motion.div>
          </div>
          <PageFooterNumber num={8} align="left" />
        </div>
      );

    // PAGE 9: THE GALLERY (RIGHT)
    case 9:
      return (
        <div className="relative w-full h-full bg-[#FBF8F2] p-5 sm:p-7 flex flex-col justify-between overflow-hidden select-none">
          <motion.div {...itemAnim(0)} className="h-[52%] w-full overflow-hidden bg-white p-1.5 shadow-sm">
            <SafeImage
              src={mag.gallery.rightLargePhoto}
              alt="Sunset gallery frame of Mohuya"
              className="w-full h-full object-cover"
            />
          </motion.div>

          <div className="mt-3 flex items-center gap-3.5 flex-1">
            <motion.div {...itemAnim(1)} className="w-[46%] h-[88%] overflow-hidden bg-white p-1.5 shadow-sm shrink-0">
              <SafeImage
                src={mag.gallery.rightSmallPhoto}
                alt="Cafe gallery frame of Mohuya"
                className="w-full h-full object-cover"
              />
            </motion.div>
            <motion.p
              {...itemAnim(2)}
              className="font-hand text-xl sm:text-2xl leading-snug text-[#3B2B20]"
            >
              “{mag.gallery.quote}”
            </motion.p>
          </div>
          <PageFooterNumber num={9} align="right" />
        </div>
      );

    // PAGE 10: THINGS ABOUT MOHUYA (LEFT)
    case 10:
      return (
        <div className="relative w-full h-full bg-[#FBF8F2] p-5 sm:p-7 flex flex-col justify-between overflow-hidden select-none">
          <div>
            <motion.span
              {...itemAnim(0)}
              className="block font-serif text-[9px] sm:text-[10px] tracking-[0.26em] uppercase text-[#8C877F]"
            >
              {mag.thingsAbout.kicker}
            </motion.span>
            <motion.h3
              {...itemAnim(1)}
              className="font-display text-2xl sm:text-4xl text-[#111111] leading-none mt-1"
            >
              {mag.thingsAbout.title}
            </motion.h3>
            <motion.p
              {...itemAnim(2)}
              className="font-serif italic text-[11px] sm:text-[13px] text-[#5E5A54] mt-1"
            >
              {mag.thingsAbout.subtitle}
            </motion.p>
          </div>

          <motion.div {...itemAnim(3)} className="relative flex-1 mt-4 mb-3">
            <div className="w-[64%] h-[86%] overflow-hidden shadow-md">
              <SafeImage
                src={mag.thingsAbout.largePhoto}
                alt="Featured photo of Mohuya"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute right-0 bottom-0 w-[48%] aspect-[3/3.6] bg-white p-1.5 shadow-[0_12px_26px_rgba(40,30,20,0.2)]">
              <SafeImage
                src={mag.thingsAbout.overlapPhoto}
                alt="Overlapping detail portrait of Mohuya"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </motion.div>

          <PageFooterNumber num={10} align="left" />
        </div>
      );

    // PAGE 11: THINGS ABOUT MOHUYA (RIGHT) — 12 ITEMS IN 2 COLS + 28PX VERTICAL STRIP OF 6 PHOTOS
    case 11:
      return (
        <div className="relative w-full h-full bg-[#FBF8F2] p-3.5 sm:p-5 flex gap-2.5 text-[#111111] overflow-hidden select-none">
          <div className="flex-1 grid grid-cols-2 gap-x-2.5 gap-y-1.5 content-center">
            {mag.thingsAbout.items.map((item, idx) => (
              <motion.div
                key={item.number}
                {...itemAnim(idx)}
                className="border-t border-[#D9D2C4] pt-1"
              >
                <div className="flex items-baseline gap-1">
                  <span className="font-serif text-[10px] sm:text-[11px] font-semibold text-[#E8891A] tabular-nums">
                    {item.number}
                  </span>
                  <span className="font-serif text-[8.5px] sm:text-[10px] uppercase tracking-[0.06em] font-bold text-[#111111] truncate">
                    {item.title}
                  </span>
                </div>
                <p className="font-serif text-[8px] sm:text-[9.5px] text-[#5E5A54] leading-tight mt-0.5 line-clamp-2">
                  {item.caption}
                </p>
              </motion.div>
            ))}
          </div>

          {/* Far right vertical strip of 6 small photos (28px wide) */}
          <div className="w-[28px] shrink-0 flex flex-col gap-1 justify-between py-2">
            {mag.thingsAbout.stripPhotos.map((src, idx) => (
              <div key={idx} className="flex-1 overflow-hidden rounded-[1px]">
                <SafeImage
                  src={src}
                  alt={`Mohuya strip frame ${idx + 1}`}
                  fallbackIndex={idx}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>

          <PageFooterNumber num={11} align="right" />
        </div>
      );

    // PAGE 12: HER SMILE (LEFT) — FULL-BLEED PHOTO
    case 12:
      return (
        <div className="relative w-full h-full overflow-hidden bg-[#1e1a17] select-none">
          <SafeImage
            src={mag.herSmile.photo}
            alt="Full-bleed portrait of Mohuya smiling"
            className="w-full h-full object-cover"
          />
          <PageFooterNumber num={12} align="left" />
        </div>
      );

    // PAGE 13: HER SMILE (RIGHT) — CENTERED PULL QUOTE
    case 13:
      return (
        <div className="relative w-full h-full bg-[#FBF8F2] p-6 sm:p-10 flex flex-col items-center justify-center text-center overflow-hidden select-none">
          <motion.blockquote
            {...itemAnim(0)}
            className="font-display italic text-[22px] sm:text-[30px] leading-[1.32] text-[#111111] max-w-[85%]"
          >
            “{mag.herSmile.pullQuote}”
          </motion.blockquote>
          <motion.span
            {...itemAnim(1)}
            className="mt-4 font-serif text-[9px] sm:text-[10px] tracking-[0.24em] uppercase text-[#8C877F]"
          >
            {mag.herSmile.credit}
          </motion.span>
          <PageFooterNumber num={13} align="right" />
        </div>
      );

    // PAGE 14: FIVE REASONS (LEFT)
    case 14:
      return (
        <div className="relative w-full h-full bg-[#FBF8F2] p-4 sm:p-6 flex flex-col justify-between text-[#111111] overflow-hidden select-none">
          <div>
            <motion.h3
              {...itemAnim(0)}
              className="font-hand text-[24px] sm:text-[32px] leading-none text-[#111111]"
            >
              {mag.fiveReasons.title}
            </motion.h3>
            <motion.p
              {...itemAnim(1)}
              className="font-serif italic text-[10px] sm:text-[12px] text-[#5E5A54] mt-1"
            >
              {mag.fiveReasons.subtitle}
            </motion.p>

            <div className="mt-3 sm:mt-4 divide-y divide-[#D9D2C4]">
              {mag.fiveReasons.items.map((reason, idx) => (
                <motion.div
                  key={reason.number}
                  {...itemAnim(idx + 1)}
                  className="py-2 flex items-center gap-2.5"
                >
                  <div className="w-[32px] h-[32px] sm:w-[36px] sm:h-[36px] rounded-full overflow-hidden shrink-0 border border-[#D9D2C4]">
                    <SafeImage
                      src={reason.thumb}
                      alt={reason.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-serif text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.08em] text-[#111111] leading-tight">
                      <span className="text-[#E8891A] mr-1 tabular-nums">{reason.number}</span>
                      {reason.title}
                    </p>
                    <p className="font-serif text-[10px] sm:text-[11.5px] text-[#5E5A54] leading-snug truncate">
                      {reason.line}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
          <PageFooterNumber num={14} align="left" />
        </div>
      );

    // PAGE 15: FIVE REASONS (RIGHT) — LARGE TILTED COLOR POLAROID WITH TAPE
    case 15:
      return (
        <div className="relative w-full h-full bg-[#FBF8F2] p-5 sm:p-7 flex flex-col items-center justify-center overflow-hidden select-none">
          <motion.div
            {...itemAnim(0)}
            className="relative w-[78%] max-w-[235px] bg-white pt-2.5 px-2.5 pb-8 sm:pt-3 sm:px-3 sm:pb-10 rounded-[3px] shadow-[0_12px_28px_rgba(40,30,20,0.18)] rotate-[3deg]"
          >
            <WashiTape className="-top-2 left-1/2 -translate-x-1/2 -rotate-2" />
            <div className="aspect-[3/3.5] w-full overflow-hidden">
              <SafeImage
                src={mag.fiveReasons.polaroidPhoto}
                alt={mag.fiveReasons.polaroidCaption}
                className="w-full h-full object-cover"
              />
            </div>
            <p className="absolute inset-x-2 bottom-2 text-center font-hand text-base sm:text-xl text-[#3B2B20]">
              {mag.fiveReasons.polaroidCaption}
            </p>
          </motion.div>

          <motion.p
            {...itemAnim(1)}
            className="mt-5 font-serif italic text-[10px] sm:text-[11px] text-[#8C877F]"
          >
            {mag.fiveReasons.polaroidSubCaption}
          </motion.p>
          <PageFooterNumber num={15} align="right" />
        </div>
      );

    // PAGE 16: MY ONLY LOVE (LEFT) — 15-PHOTO HEART COLLAGE (ROWS 2, 3, 4, 3, 2, 1) + FEATHER
    case 16: {
      const heartRows = [
        [0, 1],
        [2, 3, 4],
        [5, 6, 7, 8],
        [9, 10, 11],
        [12, 13],
        [14],
      ];
      return (
        <div className="relative w-full h-full bg-[#FBF8F2] p-4 sm:p-6 flex flex-col items-center justify-between overflow-hidden select-none">
          {/* Small feather illustration top right */}
          <div className="absolute top-3 right-3 pointer-events-none">
            <FeatherSvg />
          </div>

          <motion.h3
            {...itemAnim(0)}
            className="font-hand text-[28px] sm:text-[38px] leading-none text-[#111111] mt-1"
          >
            {mag.myOnlyLove.title}
          </motion.h3>

          {/* 15 square photos in rows of 2, 3, 4, 3, 2, 1 popping in 70ms apart */}
          <div className="flex flex-col items-center gap-[3px] sm:gap-[4px] my-1">
            {heartRows.map((rowIndices, rIdx) => (
              <div
                key={rIdx}
                className={`flex items-center justify-center ${
                  rIdx === 0 ? 'gap-[18px] sm:gap-[24px]' : 'gap-[3px] sm:gap-[4px]'
                }`}
              >
                {rowIndices.map((photoIdx) => {
                  const p = mag.myOnlyLove.photos[photoIdx % mag.myOnlyLove.photos.length];
                  const rot = (photoIdx % 2 === 0 ? -1 : 1) * ((photoIdx % 3) + 1);
                  return (
                    <motion.div
                      key={photoIdx}
                      initial={
                        animateEntrance
                          ? { opacity: 0, scale: 0.6, rotate: rot * 3 }
                          : false
                      }
                      animate={{ opacity: 1, scale: 1, rotate: rot }}
                      transition={{
                        type: 'spring',
                        stiffness: 240,
                        damping: 18,
                        delay: photoIdx * 0.07,
                      }}
                      className="w-[30px] h-[30px] sm:w-[42px] sm:h-[42px] overflow-hidden rounded-[2px] shadow-sm bg-white p-[1.5px]"
                    >
                      <SafeImage
                        src={p.src}
                        alt={p.alt}
                        fallbackIndex={photoIdx}
                        className="w-full h-full object-cover rounded-[1px]"
                      />
                    </motion.div>
                  );
                })}
              </div>
            ))}
          </div>

          <p className="font-serif italic text-[10px] sm:text-[13px] text-center text-[#5E5A54] leading-snug max-w-[88%] mb-2">
            {mag.myOnlyLove.closingLine}
          </p>
          <PageFooterNumber num={16} align="left" />
        </div>
      );
    }

    // PAGE 17: SIGN-OFF (RIGHT) — FULL-BLEED SUNSET PHOTO + "Yours Boyfriend ♡"
    case 17:
      return (
        <div className="relative w-full h-full overflow-hidden bg-[#1e1a17] select-none">
          <SafeImage
            src={mag.signOff.sunsetPhoto}
            alt="Sunset sign-off photograph"
            className="w-full h-full object-cover object-bottom"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-black/50 via-black/20 to-transparent"
          />
          <div className="absolute inset-x-4 top-8 sm:top-12 text-center">
            <motion.p
              {...itemAnim(0)}
              className="font-hand text-[28px] sm:text-[36px] text-white drop-shadow-[0_3px_12px_rgba(0,0,0,0.55)] leading-none"
            >
              {mag.signOff.signature}
            </motion.p>
            <motion.p
              {...itemAnim(1)}
              className="mt-1.5 text-[9px] sm:text-[10px] tracking-[0.24em] uppercase text-white/90 drop-shadow"
            >
              {mag.signOff.caption}
            </motion.p>
          </div>
          <PageFooterNumber num={17} align="right" />
        </div>
      );

    // PAGE 18: BACK COVER
    case 18:
    default:
      return <BackCoverPage onFinishMagazine={onFinishMagazine} />;
  }
};
