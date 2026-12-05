import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { contentConfig } from '../content.config';
import { MagazinePage } from '../components/MagazinePages';

interface MagazineScreenProps {
  onNext: () => void;
  onFilmModeChange?: (active: boolean) => void;
}

/**
 * Desktop/Tablet (>= 700px) uses 10 spread steps:
 *   step 0: Page 1 alone (front cover)
 *   step 1..8: Two-page spreads (2-3, 4-5, ..., 16-17)
 *   step 9: Page 18 alone (back cover)
 * Phone (< 700px) uses single-page mode (steps 0..17 -> pages 1..18).
 */
interface ViewSlot {
  leftPage: number | null;
  rightPage: number | null;
  singlePage: number | null;
  counterLabel: string;
}

function buildDesktopSlots(): ViewSlot[] {
  const slots: ViewSlot[] = [
    { leftPage: null, rightPage: null, singlePage: 1, counterLabel: '1 / 18' },
  ];
  for (let p = 2; p <= 16; p += 2) {
    slots.push({
      leftPage: p,
      rightPage: p + 1,
      singlePage: null,
      counterLabel: `${p} – ${p + 1} / 18`,
    });
  }
  slots.push({
    leftPage: null,
    rightPage: null,
    singlePage: 18,
    counterLabel: '18 / 18',
  });
  return slots;
}

function buildPhoneSlots(): ViewSlot[] {
  return Array.from({ length: 18 }, (_, i) => ({
    leftPage: null,
    rightPage: null,
    singlePage: i + 1,
    counterLabel: `${i + 1} / 18`,
  }));
}

export const MagazineScreen: React.FC<MagazineScreenProps> = ({
  onNext,
  onFilmModeChange,
}) => {
  const prefersReduced = Boolean(useReducedMotion());
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const isSingleMode = viewport.w < 700;
  const slots = useMemo(
    () => (isSingleMode ? buildPhoneSlots() : buildDesktopSlots()),
    [isSingleMode]
  );

  // Track logical current page (1..18) so resizing between phone and desktop preserves the current page!
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [visitedPages, setVisitedPages] = useState<Set<number>>(() => new Set([1]));

  const slotIndex = useMemo(() => {
    const idx = slots.findIndex(
      (s) =>
        s.singlePage === currentPage ||
        s.leftPage === currentPage ||
        s.rightPage === currentPage
    );
    return idx >= 0 ? idx : 0;
  }, [currentPage, slots]);

  const [flip, setFlip] = useState<{
    direction: 'next' | 'prev';
    fromSlot: ViewSlot;
    toSlot: ViewSlot;
    targetPage: number;
    progress: number; // 0..1
  } | null>(null);

  const [dragPeel, setDragPeel] = useState<{
    direction: 'next' | 'prev';
    progress: number; // 0..1
    fromSlot: ViewSlot;
    toSlot: ViewSlot;
    targetPage: number;
  } | null>(null);

  const [autoFlip, setAutoFlip] = useState(false);
  const [filmMode, setFilmMode] = useState(false);
  const [fit16x9, setFit16x9] = useState(false);
  const [manualPauseUntil, setManualPauseUntil] = useState<number>(0);

  const bookRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{
    x: number;
    width: number;
    direction: 'next' | 'prev';
  } | null>(null);
  const flipRafRef = useRef<number | null>(null);

  useEffect(() => {
    const onResize = () =>
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    onFilmModeChange?.(filmMode);
    return () => onFilmModeChange?.(false);
  }, [filmMode, onFilmModeChange]);

  const markVisited = useCallback((slot: ViewSlot) => {
    setVisitedPages((prev) => {
      const next = new Set(prev);
      if (slot.singlePage) next.add(slot.singlePage);
      if (slot.leftPage) next.add(slot.leftPage);
      if (slot.rightPage) next.add(slot.rightPage);
      return next;
    });
  }, []);

  const commitSlot = useCallback(
    (targetIdx: number) => {
      const slot = slots[targetIdx];
      if (!slot) return;
      const newPage = slot.singlePage ?? slot.leftPage ?? 1;
      setCurrentPage(newPage);
      markVisited(slot);
    },
    [markVisited, slots]
  );

  // Smooth 900ms ease-in-out 3D page turn animation with sin(progress * pi) shadow curve
  const runFlipAnimation = useCallback(
    (
      direction: 'next' | 'prev',
      fromSlot: ViewSlot,
      toSlot: ViewSlot,
      targetIdx: number,
      startProgress = 0
    ) => {
      const targetPage = toSlot.singlePage ?? toSlot.leftPage ?? 1;
      if (prefersReduced) {
        commitSlot(targetIdx);
        return;
      }

      if (flipRafRef.current !== null) cancelAnimationFrame(flipRafRef.current);

      const remaining = Math.max(0.15, 1 - startProgress);
      const duration = 900 * remaining;
      const startTime = performance.now();

      const tick = (now: number) => {
        const raw = Math.min(1, (now - startTime) / duration);
        // ease-in-out cubic
        const eased =
          raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
        const progress = startProgress + eased * (1 - startProgress);

        if (raw < 1) {
          setFlip({ direction, fromSlot, toSlot, targetPage, progress });
          flipRafRef.current = requestAnimationFrame(tick);
        } else {
          setFlip(null);
          commitSlot(targetIdx);
        }
      };

      setFlip({ direction, fromSlot, toSlot, targetPage, progress: startProgress });
      flipRafRef.current = requestAnimationFrame(tick);
    },
    [commitSlot, prefersReduced]
  );

  useEffect(() => {
    return () => {
      if (flipRafRef.current !== null) cancelAnimationFrame(flipRafRef.current);
    };
  }, []);

  const flipToIndex = useCallback(
    (targetIdx: number, isManual = true) => {
      if (flip || dragPeel) return;
      if (targetIdx < 0 || targetIdx >= slots.length || targetIdx === slotIndex) return;

      if (isManual && autoFlip) {
        // Section 19: Any manual flip pauses Auto Flip for 6s
        setManualPauseUntil(Date.now() + 6000);
      }

      const direction = targetIdx > slotIndex ? 'next' : 'prev';
      runFlipAnimation(direction, slots[slotIndex], slots[targetIdx], targetIdx, 0);
    },
    [autoFlip, dragPeel, flip, runFlipAnimation, slotIndex, slots]
  );

  const goNext = useCallback(
    (isManual = true) => {
      if (slotIndex < slots.length - 1) {
        flipToIndex(slotIndex + 1, isManual);
      } else {
        setAutoFlip(false);
      }
    },
    [flipToIndex, slotIndex, slots.length]
  );

  const goPrev = useCallback(
    (isManual = true) => {
      if (slotIndex > 0) {
        flipToIndex(slotIndex - 1, isManual);
      }
    },
    [flipToIndex, slotIndex]
  );

  // Auto Flip timer (4s interval, respects hidden tab & 6s manual pause, stops at page 18)
  useEffect(() => {
    if (!autoFlip && !filmMode) return;
    let elapsed = 0;
    let lastTick = performance.now();

    const timer = window.setInterval(() => {
      if (document.hidden || flip || dragPeel || Date.now() < manualPauseUntil) {
        lastTick = performance.now();
        return;
      }
      const now = performance.now();
      elapsed += now - lastTick;
      lastTick = now;

      if (elapsed >= 4000) {
        elapsed = 0;
        if (slotIndex >= slots.length - 1) {
          setAutoFlip(false);
        } else {
          goNext(false);
        }
      }
    }, 150);

    return () => clearInterval(timer);
  }, [autoFlip, dragPeel, filmMode, flip, goNext, manualPauseUntil, slotIndex, slots.length]);

  // Keyboard navigation: ArrowLeft / ArrowRight, Esc exits Film & Share
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goNext(true);
      else if (e.key === 'ArrowLeft') goPrev(true);
      else if (e.key === 'Escape' && filmMode) {
        setFilmMode(false);
        setAutoFlip(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filmMode, goNext, goPrev]);

  // Pointer drag-to-peel + swipe handling (completes past 30% width, otherwise snaps back!)
  const handleBookPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (flip || !bookRef.current) return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;

    const rect = bookRef.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const direction: 'next' | 'prev' = relX >= 0.5 ? 'next' : 'prev';

    if (direction === 'next' && slotIndex >= slots.length - 1) return;
    if (direction === 'prev' && slotIndex <= 0) return;

    dragStartRef.current = { x: e.clientX, width: rect.width, direction };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleBookPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || flip) return;

    const dx = e.clientX - start.x;
    const rawProgress =
      start.direction === 'next'
        ? Math.max(0, Math.min(1, -dx / (start.width * 0.72)))
        : Math.max(0, Math.min(1, dx / (start.width * 0.72)));

    if (rawProgress > 0.03) {
      const targetIdx = start.direction === 'next' ? slotIndex + 1 : slotIndex - 1;
      const toSlot = slots[targetIdx];
      if (!toSlot) return;
      setDragPeel({
        direction: start.direction,
        progress: rawProgress,
        fromSlot: slots[slotIndex],
        toSlot,
        targetPage: toSlot.singlePage ?? toSlot.leftPage ?? 1,
      });
    }
  };

  const handleBookPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    dragStartRef.current = null;

    const dx = Math.abs(e.clientX - start.x);
    const targetIdx = start.direction === 'next' ? slotIndex + 1 : slotIndex - 1;

    if (dragPeel) {
      const peelProgress = dragPeel.progress;
      const fromSlot = dragPeel.fromSlot;
      const toSlot = dragPeel.toSlot;
      setDragPeel(null);

      if (peelProgress >= 0.3) {
        if (autoFlip) setManualPauseUntil(Date.now() + 6000);
        runFlipAnimation(start.direction, fromSlot, toSlot, targetIdx, peelProgress);
      }
      // If < 30%, snaps back smoothly to current spread
    } else if (dx < 10) {
      // Clean tap/click on right or left half
      flipToIndex(targetIdx, true);
    }
  };

  const handleStartFilmMode = () => {
    setFilmMode(true);
    setAutoFlip(true);
    if (slotIndex === slots.length - 1) {
      setCurrentPage(1);
    }
  };

  const activeSlot = slots[slotIndex] || slots[0];
  const activeTurn = flip || dragPeel;
  const isAtBackCover = slotIndex === slots.length - 1;

  // Dynamic turning shadow intensity sin(progress * pi) * 0.35
  const turnProgress = activeTurn?.progress ?? 0;
  const shadowAlpha = Math.sin(turnProgress * Math.PI) * 0.35;

  // Determine exact book sizing (aspect 3:4 per page, opened spread 3:2)
  const isSingleCardNow = activeSlot.singlePage !== null && !activeTurn;

  return (
    <section className="relative h-full w-full paper-cream text-[#111111] overflow-hidden flex flex-col items-center justify-between px-3 sm:px-6 pt-4 pb-20 sm:pb-8 select-none">
      {/* Faint background doodles at 6% opacity */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 w-full h-full z-0 opacity-[0.06] text-[#3B2B20]"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <path
          d="M95 140 L102 158 L120 165 L102 172 L95 190 L88 172 L70 165 L88 158 Z"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path
          d="M1070 640 C1055 615, 1085 600, 1100 618 C1115 600, 1145 615, 1130 640 C1115 662, 1100 676, 1100 676 C1100 676, 1085 662, 1070 640 Z"
          stroke="currentColor"
          strokeWidth="1.8"
        />
      </svg>

      {/* Top-left tiny script logo "Mohuya Editorial" (fades out in Film & Share mode over 300ms) */}
      <motion.header
        animate={{ opacity: filmMode ? 0 : 1, y: filmMode ? -10 : 0 }}
        transition={{ duration: 0.3 }}
        className={`relative z-20 w-full max-w-6xl flex items-center justify-between px-1 ${
          filmMode ? 'pointer-events-none' : ''
        }`}
      >
        <span className="font-hand text-2xl sm:text-[26px] text-[#3B2B20] leading-none">
          {contentConfig.magazine.brandLogo}
        </span>
        <span className="text-[11px] font-serif text-[#8C877F] hidden sm:inline">
          Click or drag page edges to flip
        </span>
      </motion.header>

      {/* Invisible 48px top-right exit target during Film & Share mode (Section 19) */}
      {filmMode && (
        <button
          type="button"
          onClick={() => {
            setFilmMode(false);
            setAutoFlip(false);
          }}
          aria-label="Exit Film and Share mode"
          className="fixed top-2 right-2 z-[70] w-12 h-12 rounded-full opacity-0 hover:opacity-60 focus-visible:opacity-100 bg-[#3B2B20] text-[#F3EFE6] text-[10px] font-medium flex items-center justify-center cursor-pointer transition-opacity"
        >
          ESC
        </button>
      )}

      {/* Centered Book Stage with 500ms smooth Rotate (16:9) letterbox toggle */}
      <div className="relative z-[30] flex-1 w-full flex items-center justify-center overflow-hidden py-2">
        <motion.div
          animate={
            fit16x9
              ? { scale: 0.9, borderRadius: 12 }
              : { scale: filmMode ? 1.04 : 1, borderRadius: 0 }
          }
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className={`flex items-center justify-center transition-colors duration-500 ${
            fit16x9
              ? 'w-[min(92vw,960px)] aspect-video bg-[#141210] p-3 sm:p-5 shadow-2xl'
              : 'w-full h-full'
          }`}
        >
          {/* Initial subtle 3D tilt (rotateY -4°) settling flat in 800ms */}
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, rotateY: -4, y: 14 }}
            animate={{ opacity: 1, rotateY: 0, y: 0 }}
            transition={{ duration: prefersReduced ? 0.3 : 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="magazine-perspective relative flex items-center justify-center w-full h-full"
          >
            <div
              ref={bookRef}
              onPointerDown={handleBookPointerDown}
              onPointerMove={handleBookPointerMove}
              onPointerUp={handleBookPointerUp}
              onPointerCancel={handleBookPointerUp}
              style={{
                height: fit16x9
                  ? '100%'
                  : filmMode
                  ? 'min(78dvh, 660px)'
                  : isSingleMode
                  ? 'min(64dvh, 520px)'
                  : 'min(68dvh, 570px)',
                maxWidth: '94vw',
                aspectRatio: isSingleCardNow || isSingleMode ? '3 / 4' : '3 / 2',
              }}
              className="relative cursor-pointer touch-pan-y shadow-[0_24px_60px_rgba(40,30,20,0.24)] rounded-[4px] overflow-visible"
            >
              {/* SINGLE PAGE MODE (Phones < 700px, or Desktop Cover / Back Cover alone) */}
              {isSingleCardNow || isSingleMode ? (
                <div className="relative w-full h-full rounded-[4px] overflow-hidden bg-[#FBF8F2] border border-[#D9D2C4]">
                  {/* Underneath target page visible while turning */}
                  <MagazinePage
                    pageNumber={
                      activeTurn
                        ? activeTurn.toSlot.singlePage ?? activeTurn.targetPage
                        : activeSlot.singlePage ?? currentPage
                    }
                    animateEntrance={
                      !activeTurn && !visitedPages.has(-(activeSlot.singlePage ?? currentPage))
                    }
                    onFinishMagazine={onNext}
                  />

                  {/* Moving shadow on base page */}
                  {activeTurn && (
                    <div
                      aria-hidden="true"
                      style={{ opacity: shadowAlpha }}
                      className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/80 via-black/30 to-transparent z-10"
                    />
                  )}

                  {/* Turning 3D single leaf */}
                  {activeTurn && (
                    <div
                      style={{
                        transformOrigin:
                          activeTurn.direction === 'next' ? 'left center' : 'right center',
                        transform: `rotateY(${
                          activeTurn.direction === 'next'
                            ? -activeTurn.progress * 180
                            : (1 - activeTurn.progress) * 180 - 180
                        }deg)`,
                      }}
                      className="preserve-3d absolute inset-0 z-20 pointer-events-none will-change-transform"
                    >
                      <div className="backface-hidden absolute inset-0 overflow-hidden shadow-[-10px_0_28px_rgba(0,0,0,0.25)]">
                        <MagazinePage
                          pageNumber={activeTurn.fromSlot.singlePage ?? currentPage}
                          animateEntrance={false}
                        />
                        <div
                          style={{ opacity: shadowAlpha }}
                          className="absolute inset-0 bg-gradient-to-l from-black/55 via-white/25 to-transparent"
                        />
                        <div className="absolute inset-y-0 right-0 w-[2px] bg-white/55" />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* TWO-PAGE SPREAD MODE (Desktop & Tablet >= 700px) */
                <div className="relative w-full h-full grid grid-cols-2 rounded-[4px] overflow-hidden bg-[#FBF8F2] border border-[#D9D2C4]">
                  {/* Left Page */}
                  <div className="relative w-full h-full overflow-hidden border-r border-[#D9D2C4]">
                    <MagazinePage
                      pageNumber={
                        activeTurn && activeTurn.direction === 'prev'
                          ? activeTurn.toSlot.leftPage ?? activeTurn.toSlot.singlePage ?? 1
                          : activeSlot.leftPage ?? activeSlot.singlePage ?? 1
                      }
                      animateEntrance={!activeTurn}
                      onFinishMagazine={onNext}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-black/14 via-black/4 to-transparent"
                    />
                    {activeTurn && (
                      <div
                        aria-hidden="true"
                        style={{ opacity: shadowAlpha }}
                        className="pointer-events-none absolute inset-0 bg-gradient-to-l from-black/60 to-transparent"
                      />
                    )}
                  </div>

                  {/* Right Page */}
                  <div className="relative w-full h-full overflow-hidden">
                    <MagazinePage
                      pageNumber={
                        activeTurn && activeTurn.direction === 'next'
                          ? activeTurn.toSlot.rightPage ?? activeTurn.toSlot.singlePage ?? 18
                          : activeSlot.rightPage ?? activeSlot.singlePage ?? 18
                      }
                      animateEntrance={!activeTurn}
                      onFinishMagazine={onNext}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/14 via-black/4 to-transparent"
                    />
                    {activeTurn && (
                      <div
                        aria-hidden="true"
                        style={{ opacity: shadowAlpha }}
                        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/60 to-transparent"
                      />
                    )}
                  </div>

                  {/* Turning 3D Leaf anchored at spine (left center of right half) */}
                  {activeTurn && (
                    <div
                      style={{
                        transformOrigin: 'left center',
                        transform: `rotateY(${
                          activeTurn.direction === 'next'
                            ? -activeTurn.progress * 180
                            : -(1 - activeTurn.progress) * 180
                        }deg)`,
                      }}
                      className="preserve-3d absolute inset-y-0 right-0 w-1/2 z-30 pointer-events-none will-change-transform"
                    >
                      {/* Front face of turning sheet */}
                      <div className="backface-hidden absolute inset-0 overflow-hidden shadow-[-14px_0_32px_rgba(0,0,0,0.22)]">
                        <MagazinePage
                          pageNumber={
                            activeTurn.direction === 'next'
                              ? activeTurn.fromSlot.rightPage ?? activeTurn.fromSlot.singlePage ?? 1
                              : activeTurn.toSlot.rightPage ?? activeTurn.toSlot.singlePage ?? 1
                          }
                          animateEntrance={false}
                        />
                        <div
                          style={{ opacity: shadowAlpha }}
                          className="absolute inset-0 bg-gradient-to-r from-black/45 via-white/30 to-black/20"
                        />
                        <div className="absolute inset-y-0 right-0 w-[2px] bg-white/60" />
                      </div>

                      {/* Back face of turning sheet */}
                      <div
                        style={{ transform: 'rotateY(180deg)' }}
                        className="backface-hidden absolute inset-0 overflow-hidden shadow-[14px_0_32px_rgba(0,0,0,0.22)]"
                      >
                        <MagazinePage
                          pageNumber={
                            activeTurn.direction === 'next'
                              ? activeTurn.toSlot.leftPage ?? activeTurn.toSlot.singlePage ?? 18
                              : activeTurn.fromSlot.leftPage ?? activeTurn.fromSlot.singlePage ?? 18
                          }
                          animateEntrance={false}
                        />
                        <div
                          style={{ opacity: shadowAlpha }}
                          className="absolute inset-0 bg-gradient-to-l from-black/45 via-white/30 to-black/20"
                        />
                        <div className="absolute inset-y-0 left-0 w-[2px] bg-white/60" />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Floating Bottom-Center Dark-Brown Pill Control Bar (#3B2B20, beige text, z-40) */}
      <motion.div
        animate={{ opacity: filmMode ? 0 : 1, y: filmMode ? 16 : 0 }}
        transition={{ duration: 0.3 }}
        className={`relative z-[40] flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 px-2.5 py-1.5 rounded-[999px] bg-[#3B2B20] text-[#F3EFE6] shadow-[0_14px_34px_rgba(40,30,20,0.3)] border border-white/10 max-w-full ${
          filmMode ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        <button
          type="button"
          onClick={() => goPrev(true)}
          disabled={slotIndex === 0 || Boolean(flip)}
          className="min-h-[40px] px-3 rounded-full text-[11px] sm:text-xs font-semibold tracking-wider uppercase text-[#F3EFE6] hover:bg-white/10 disabled:opacity-35 transition-colors cursor-pointer whitespace-nowrap"
        >
          ‹ PREV
        </button>

        <span className="px-2 text-[11px] sm:text-xs font-serif tabular-nums text-[#E9DDC8] whitespace-nowrap">
          {activeSlot.counterLabel}
        </span>

        <button
          type="button"
          onClick={() => goNext(true)}
          disabled={slotIndex === slots.length - 1 || Boolean(flip)}
          className="min-h-[40px] px-3 rounded-full text-[11px] sm:text-xs font-semibold tracking-wider uppercase text-[#F3EFE6] hover:bg-white/10 disabled:opacity-35 transition-colors cursor-pointer whitespace-nowrap"
        >
          NEXT ›
        </button>

        <span aria-hidden="true" className="h-4 w-px bg-white/15 hidden sm:block" />

        <button
          type="button"
          onClick={() => {
            setManualPauseUntil(0);
            setAutoFlip((prev) => !prev);
          }}
          className={`min-h-[40px] px-3 rounded-full text-[11px] sm:text-xs font-semibold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
            autoFlip
              ? 'bg-[#E8891A] text-white'
              : 'text-[#F3EFE6] hover:bg-white/10'
          }`}
        >
          AUTO FLIP
        </button>

        <button
          type="button"
          onClick={handleStartFilmMode}
          className="min-h-[40px] px-3 rounded-full text-[11px] sm:text-xs font-semibold tracking-wider uppercase text-[#F3EFE6] hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
        >
          FILM &amp; SHARE
        </button>

        <button
          type="button"
          onClick={() => setFit16x9((prev) => !prev)}
          className={`min-h-[40px] px-3 rounded-full text-[11px] sm:text-xs font-semibold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
            fit16x9
              ? 'bg-[#E9DDC8] text-[#3B2B20]'
              : 'text-[#F3EFE6] hover:bg-white/10'
          }`}
        >
          ROTATE (16:9)
        </button>

        {/* On back cover while auto flip is off, also surface the final CTA right in the control bar */}
        {isAtBackCover && !autoFlip && (
          <button
            type="button"
            onClick={onNext}
            className="min-h-[40px] px-4 rounded-full bg-[#E8891A] hover:bg-[#F29A2E] text-white text-[11px] sm:text-xs font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap shadow-[0_4px_14px_rgba(232,137,26,0.4)]"
          >
            {contentConfig.magazine.backCover.continueButtonLabel}
          </button>
        )}
      </motion.div>
    </section>
  );
};
