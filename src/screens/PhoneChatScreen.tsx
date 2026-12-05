import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ArrowUp, RotateCcw } from 'lucide-react';
import { contentConfig } from '../content.config';
import { SafeImage } from '../components/SafeImage';

interface PhoneChatScreenProps {
  onReplay: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'me' | 'mohuya';
  text: string;
}

/**
 * Visibility-aware timer queue so tab-switching pauses all scheduled
 * typing / reply animations and resumes smoothly when visible again.
 */
function useVisibilityTimeout() {
  const timersRef = useRef<
    Array<{
      fn: () => void;
      remaining: number;
      startedAt: number;
      id: number | null;
      done: boolean;
    }>
  >([]);

  const schedule = useCallback((fn: () => void, delayMs: number) => {
    const entry = {
      fn,
      remaining: Math.max(0, delayMs),
      startedAt: performance.now(),
      id: null as number | null,
      done: false,
    };

    const startEntry = () => {
      if (entry.done) return;
      entry.startedAt = performance.now();
      entry.id = window.setTimeout(() => {
        entry.done = true;
        entry.id = null;
        entry.fn();
      }, entry.remaining);
    };

    timersRef.current.push(entry);
    if (!document.hidden) {
      startEntry();
    }
  }, []);

  const clearAll = useCallback(() => {
    for (const entry of timersRef.current) {
      if (entry.id !== null) {
        window.clearTimeout(entry.id);
      }
      entry.done = true;
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      const now = performance.now();
      if (document.hidden) {
        for (const entry of timersRef.current) {
          if (!entry.done && entry.id !== null) {
            window.clearTimeout(entry.id);
            entry.id = null;
            entry.remaining = Math.max(0, entry.remaining - (now - entry.startedAt));
          }
        }
      } else {
        for (const entry of timersRef.current) {
          if (!entry.done && entry.id === null) {
            entry.startedAt = now;
            entry.id = window.setTimeout(() => {
              entry.done = true;
              entry.id = null;
              entry.fn();
            }, entry.remaining);
          }
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      clearAll();
    };
  }, [clearAll]);

  return { schedule, clearAll };
}

const TypingIndicator: React.FC = () => (
  <motion.div
    initial={{ opacity: 0, scale: 0.85, y: 6 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    exit={{ opacity: 0, scale: 0.85 }}
    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    aria-label="Mohuya is typing"
    className="self-start inline-flex items-center gap-1.5 rounded-[20px_20px_20px_6px] bg-[#26262B] px-4 py-3"
  >
    {[0, 1, 2].map((dot) => (
      <motion.span
        key={dot}
        animate={{ y: [0, -4, 0], opacity: [0.45, 1, 0.45] }}
        transition={{
          duration: 0.9,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: dot * 0.16,
        }}
        className="w-1.5 h-1.5 rounded-full bg-[#B4B4BC]"
      />
    ))}
  </motion.div>
);

export const PhoneChatScreen: React.FC<PhoneChatScreenProps> = ({ onReplay }) => {
  const prefersReduced = Boolean(useReducedMotion());
  const { schedule, clearAll } = useVisibilityTimeout();

  const [showTimestamp, setShowTimestamp] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [readyToSend, setReadyToSend] = useState(false);
  const [hasSent, setHasSent] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTypingReply, setIsTypingReply] = useState(false);
  const [showFooter, setShowFooter] = useState(false);
  const [replayLocked, setReplayLocked] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const fullOutgoingText = contentConfig.phoneChat.autoTypedMessage;

  // Auto-scroll messages container smoothly whenever bubbles or typing indicator change
  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, isTypingReply]);

  // Entrance timeline: 700ms timestamp, 1700ms start auto-typing (60ms per letter)
  useEffect(() => {
    clearAll();
    const tsDelay = prefersReduced ? 200 : 700;
    const typeStartDelay = prefersReduced ? 450 : 1700;
    const charInterval = prefersReduced ? 18 : 60;

    schedule(() => {
      setShowTimestamp(true);
    }, tsDelay);

    for (let i = 1; i <= fullOutgoingText.length; i += 1) {
      schedule(() => {
        setTypedText(fullOutgoingText.slice(0, i));
        if (i === fullOutgoingText.length) {
          setReadyToSend(true);
        }
      }, typeStartDelay + (i - 1) * charInterval);
    }

    return () => clearAll();
  }, [clearAll, fullOutgoingText, prefersReduced, schedule]);

  // Click-gated send handler: runs exact 3-reply sequence + footer reveal
  const handleSend = useCallback(() => {
    if (!readyToSend || hasSent) return;
    setHasSent(true);
    setReadyToSend(false);
    setTypedText('');

    const sendPopDelay = prefersReduced ? 120 : 300;
    const waitBetween = prefersReduced ? 350 : 900;
    const typingDur = prefersReduced ? 450 : 1400;
    const footerDelay = prefersReduced ? 250 : 600;

    // 300ms after send: sent blue bubble pops in
    schedule(() => {
      setMessages([{ id: 'sent-1', sender: 'me', text: fullOutgoingText }]);
    }, sendPopDelay);

    // 3 incoming replies, each preceded by 900ms pause + 1.4s typing dots
    let cursor = sendPopDelay;
    contentConfig.phoneChat.replies.forEach((reply, idx) => {
      cursor += waitBetween;
      const showTypingAt = cursor;
      schedule(() => {
        setIsTypingReply(true);
      }, showTypingAt);

      cursor += typingDur;
      const deliverAt = cursor;
      schedule(() => {
        setIsTypingReply(false);
        setMessages((prev) => [
          ...prev,
          { id: reply.id, sender: 'mohuya', text: reply.text },
        ]);
      }, deliverAt);

      if (idx === contentConfig.phoneChat.replies.length - 1) {
        schedule(() => {
          setShowFooter(true);
        }, deliverAt + footerDelay);
      }
    });
  }, [fullOutgoingText, hasSent, prefersReduced, readyToSend, schedule]);

  // Keyboard Enter shortcut when ready to send
  useEffect(() => {
    if (!readyToSend || hasSent) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSend();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSend, hasSent, readyToSend]);

  const handleReplayClick = () => {
    if (replayLocked) return;
    setReplayLocked(true);
    onReplay();
  };

  return (
    <section
      aria-label="Birthday message chat with Mohuya"
      className="relative h-[100dvh] w-full overflow-hidden flex flex-col items-center justify-center px-4 py-5"
      style={{
        background: 'linear-gradient(110deg, #E58C86 0%, #C9A0B5 45%, #9FB9E3 100%)',
      }}
    >
      {/* Centered Phone Frame rising from bottom */}
      <motion.div
        initial={prefersReduced ? { opacity: 0 } : { y: 140, opacity: 0 }}
        animate={prefersReduced ? { opacity: 1 } : { y: 0, opacity: 1 }}
        transition={
          prefersReduced
            ? { duration: 0.3 }
            : { type: 'spring', stiffness: 120, damping: 18, mass: 1 }
        }
        className="relative z-10 w-[min(86vw,340px)] sm:w-[300px] h-[min(620px,78dvh)] rounded-[44px] bg-[#0B0B0D] p-[10px] shadow-[0_32px_80px_rgba(18,12,24,0.44),0_6px_20px_rgba(0,0,0,0.28)] ring-1 ring-white/20 flex flex-col"
      >
        {/* Inner OLED Screen (#0D0D10) */}
        <div className="relative flex-1 rounded-[35px] bg-[#0D0D10] overflow-hidden flex flex-col text-white">
          {/* Status bar + Dynamic Island */}
          <div className="relative px-5 pt-3 pb-2 flex items-center justify-between text-[11px] font-semibold tracking-tight text-white/90 shrink-0">
            <span>{contentConfig.phoneChat.statusTime}</span>

            {/* Dynamic Island 96x28px */}
            <div
              aria-hidden="true"
              className="absolute left-1/2 -translate-x-1/2 top-2.5 w-[96px] h-[26px] rounded-full bg-black flex items-center justify-end pr-3"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#13141C] ring-1 ring-white/10" />
            </div>

            {/* Subtle iOS-style status bars */}
            <div aria-hidden="true" className="flex items-center gap-1.5 opacity-85">
              <div className="flex items-end gap-[1.5px] h-2.5">
                <span className="w-[2px] h-1 bg-white rounded-full" />
                <span className="w-[2px] h-1.5 bg-white rounded-full" />
                <span className="w-[2px] h-2 bg-white rounded-full" />
                <span className="w-[2px] h-2.5 bg-white rounded-full" />
              </div>
              <div className="w-5 h-2.5 rounded-[3px] border border-white/75 p-[1.5px] flex items-center">
                <div className="h-full w-full rounded-[1px] bg-white" />
              </div>
            </div>
          </div>

          {/* Contact Header Row */}
          <header className="px-4 pt-2 pb-3 flex items-center gap-3 border-b border-white/10 shrink-0">
            <div className="w-[34px] h-[34px] rounded-full overflow-hidden shrink-0 ring-1 ring-white/15">
              <SafeImage
                src={contentConfig.phoneChat.avatar}
                alt={contentConfig.phoneChat.contactName}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="min-w-0 flex-1 text-left">
              <p className="text-[15px] font-bold text-white leading-tight truncate">
                {contentConfig.phoneChat.contactName}
              </p>
              <p className="text-[11px] text-[#8C877F] leading-tight mt-0.5 truncate">
                {contentConfig.phoneChat.contactStatus}
              </p>
            </div>
          </header>

          {/* Messages Viewport */}
          <div
            ref={chatScrollRef}
            className="flex-1 overflow-y-auto px-3.5 py-4 flex flex-col gap-2.5"
          >
            {/* Timestamp */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: showTimestamp ? 1 : 0 }}
              transition={{ duration: 0.4 }}
              className="text-center text-[10px] font-medium uppercase tracking-[0.14em] text-[#8C877F] mb-2 select-none"
            >
              {contentConfig.phoneChat.dayLabel}
            </motion.p>

            {/* Message Bubbles */}
            <AnimatePresence initial={false}>
              {messages.map((msg) => {
                const isMe = msg.sender === 'me';
                return (
                  <motion.div
                    key={msg.id}
                    initial={
                      prefersReduced
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.8, y: 8 }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={
                      prefersReduced
                        ? { duration: 0.25 }
                        : { type: 'spring', stiffness: 320, damping: 24 }
                    }
                    className={`max-w-[74%] px-3.5 py-2.5 text-[14.5px] leading-[1.35] break-words ${
                      isMe
                        ? 'self-end bg-[#2F7BFF] text-white rounded-[20px_20px_6px_20px]'
                        : 'self-start bg-[#26262B] text-[#F2F2F5] rounded-[20px_20px_20px_6px]'
                    }`}
                  >
                    {msg.text}
                  </motion.div>
                );
              })}

              {isTypingReply && <TypingIndicator key="typing-dots" />}
            </AnimatePresence>
          </div>

          {/* Bottom iMessage Input Bar */}
          <div className="px-3 pb-3.5 pt-2 shrink-0 bg-[#0D0D10]">
            <div className="h-[44px] rounded-full bg-[#1C1C20] border border-[#2B2B31] pl-4 pr-1 flex items-center justify-between gap-2">
              <div
                onClick={readyToSend ? handleSend : undefined}
                className={`min-w-0 flex-1 text-[14px] truncate text-left select-none ${
                  typedText ? 'text-white' : 'text-[#8C877F]'
                } ${readyToSend ? 'cursor-pointer' : ''}`}
              >
                {typedText || 'iMessage'}
                {!readyToSend && !hasSent && typedText.length > 0 && (
                  <span className="inline-block w-[1.5px] h-3.5 bg-[#F28C28] ml-0.5 align-middle animate-pulse" />
                )}
              </div>

              <motion.button
                type="button"
                onClick={handleSend}
                disabled={!readyToSend || hasSent}
                aria-label="Send birthday message"
                animate={
                  readyToSend && !prefersReduced
                    ? {
                        scale: [1, 1.1, 1],
                        boxShadow: [
                          '0 0 0 0 rgba(242, 140, 40, 0.55)',
                          '0 0 0 8px rgba(242, 140, 40, 0)',
                          '0 0 0 0 rgba(242, 140, 40, 0)',
                        ],
                      }
                    : { scale: 1, boxShadow: '0 0 0 0 rgba(0,0,0,0)' }
                }
                transition={
                  readyToSend
                    ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
                    : { duration: 0.2 }
                }
                className={`relative w-[36px] h-[36px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  readyToSend
                    ? 'bg-[#F28C28] text-white cursor-pointer hover:bg-[#ff9c3b]'
                    : 'bg-[#F28C28]/35 text-white/60 cursor-default'
                }`}
              >
                {/* Invisible 44px touch target extension */}
                <span className="absolute -inset-1" aria-hidden="true" />
                <ArrowUp className="w-4 h-4 stroke-[2.75]" />
              </motion.button>
            </div>

            {/* Subtle iOS home indicator */}
            <div
              aria-hidden="true"
              className="mx-auto mt-2.5 w-[108px] h-[4px] rounded-full bg-white/25"
            />
          </div>
        </div>
      </motion.div>

      {/* Footer text beneath phone — fades in 600ms after 3rd bubble */}
      <motion.p
        initial={{ opacity: 0, y: 6 }}
        animate={showFooter ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 mt-5 text-[11px] font-medium uppercase tracking-[0.28em] text-white/85 text-center select-none"
      >
        {contentConfig.phoneChat.footerText}
      </motion.p>

      {/* Bottom-right Replay button — returns to Curtain without repeating PIN lock */}
      <button
        type="button"
        onClick={handleReplayClick}
        disabled={replayLocked}
        className="fixed bottom-4 right-4 z-30 min-h-[44px] px-4 py-2 rounded-full bg-black/20 hover:bg-black/32 backdrop-blur-md text-white/95 text-[13px] font-medium tracking-wide inline-flex items-center gap-1.5 border border-white/20 transition-colors cursor-pointer"
      >
        <span>{contentConfig.phoneChat.replayButtonLabel.replace('↺', '').trim()}</span>
        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </section>
  );
};
