import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Pause, Play, Music2 } from 'lucide-react';
import { birthdayAudio, type AudioState } from '../utils/audioEngine';
import { contentConfig } from '../content.config';
import { SafeImage } from './SafeImage';

interface MusicPlayerCardProps {
  visible: boolean;
  dimmed?: boolean;
  /** On the Phone Chat screen, moves smoothly to top-right and shrinks to 60% */
  compactTopRight?: boolean;
}

function formatTime(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const MusicPlayerCard: React.FC<MusicPlayerCardProps> = ({
  visible,
  dimmed = false,
  compactTopRight = false,
}) => {
  const [audioState, setAudioState] = useState<AudioState>(() => birthdayAudio.getState());
  const [userPaused, setUserPaused] = useState(false);

  useEffect(() => {
    return birthdayAudio.subscribe(setAudioState);
  }, []);

  const handleToggle = async () => {
    if (audioState.isPlaying) {
      setUserPaused(true);
    } else {
      setUserPaused(false);
    }
    await birthdayAudio.toggle();
  };

  const showAutoplayChip = !audioState.isPlaying && !userPaused;

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          aria-label="Birthday music player"
          initial={{ y: 72, opacity: 0 }}
          animate={{
            y: 0,
            opacity: dimmed ? 0 : 1,
            scale: compactTopRight ? 0.6 : 1,
          }}
          exit={{ y: 72, opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className={`fixed z-[60] transition-[top,right,bottom,left] duration-500 ${
            compactTopRight
              ? 'top-3 right-3 origin-top-right'
              : 'bottom-3 left-3 sm:left-5 sm:bottom-4 origin-bottom-left'
          } ${dimmed ? 'pointer-events-none' : 'pointer-events-auto'}`}
        >
          <div className="w-[264px] sm:w-[290px] rounded-[20px] bg-[#161413]/92 backdrop-blur-md text-[#f7f3ec] border border-white/10 shadow-[0_14px_38px_rgba(0,0,0,0.4)] px-3 py-2.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-white/10">
              <SafeImage
                src={contentConfig.audio.coverArt}
                alt={contentConfig.audio.songTitle}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold truncate text-white leading-tight">
                {contentConfig.audio.songTitle}
              </p>
              <p className="text-[10px] text-white/60 truncate mt-0.5">
                {contentConfig.audio.artist}
              </p>

              {showAutoplayChip ? (
                <button
                  type="button"
                  onClick={handleToggle}
                  className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E8891A]/25 text-[#fbd3a0] text-[10px] font-medium hover:bg-[#E8891A]/40 transition-colors cursor-pointer"
                >
                  <Music2 className="w-2.5 h-2.5" />
                  <span>Tap to play music</span>
                </button>
              ) : (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1 flex-1 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-[#E8891A] rounded-full transition-transform duration-300 origin-left"
                      style={{ transform: `scaleX(${Math.max(0.03, audioState.progress)})` }}
                    />
                  </div>
                  <span className="text-[10px] tabular-nums text-white/55 shrink-0">
                    {formatTime(audioState.currentTime)}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggle}
              aria-label={audioState.isPlaying ? 'Pause music' : 'Play music'}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-white text-[#161413] flex items-center justify-center shrink-0 hover:bg-[#F3EFE6] active:scale-95 transition-transform shadow-sm cursor-pointer"
            >
              {audioState.isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
