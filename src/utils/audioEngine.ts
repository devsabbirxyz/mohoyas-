/**
 * Smooth Web Audio & HTML5 Audio Engine
 * - Fades in from 0 to 0.8 over 1.5s on the first user tap
 * - Pause and resume fade smoothly over 300ms (never cuts abruptly)
 * - Uses custom audio file if configured in content.config.ts, otherwise synthesizes
 *   a warm, dreamy acoustic music-box / electric-piano romantic birthday waltz.
 */

export interface AudioState {
  isPlaying: boolean;
  progress: number; // 0..1
  currentTime: number;
  duration: number;
}

type Listener = (state: AudioState) => void;

class BirthdayAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private isPlaying = false;
  private initialized = false;
  private usingCustomFile = false;
  private loopTimer: number | null = null;
  private progressTimer: number | null = null;
  private listeners = new Set<Listener>();
  private elapsedSeconds = 0;
  private readonly synthLoopDuration = 48; // 48s warm romantic phrase loop
  private noteIndex = 0;
  private lastTickTime = 0;

  // Romantic music-box / piano arpeggio + gentle "Happy Birthday" inspired tender motif in F major
  private readonly sequence: Array<{ freq: number; bass?: number; dur: number }> = [
    // Warm introduction arpeggio (Fmaj7 -> Dm7 -> Bbmaj7 -> C9)
    { freq: 349.23, bass: 174.61, dur: 0.75 }, // F4
    { freq: 440.0, dur: 0.75 },                // A4
    { freq: 523.25, dur: 0.75 },               // C5
    { freq: 659.25, dur: 1.1 },                // E5
    { freq: 587.33, bass: 146.83, dur: 0.75 }, // D5
    { freq: 523.25, dur: 0.75 },               // C5
    { freq: 440.0, dur: 1.1 },                 // A4
    // Gentle tender birthday melody motif
    { freq: 392.0, bass: 130.81, dur: 0.55 },  // G4
    { freq: 392.0, dur: 0.35 },                // G4
    { freq: 440.0, bass: 174.61, dur: 0.9 },   // A4
    { freq: 392.0, dur: 0.9 },                 // G4
    { freq: 523.25, bass: 130.81, dur: 0.9 },  // C5
    { freq: 493.88, dur: 1.4 },                // B4
    { freq: 392.0, bass: 130.81, dur: 0.55 },  // G4
    { freq: 392.0, dur: 0.35 },                // G4
    { freq: 440.0, bass: 146.83, dur: 0.9 },   // A4
    { freq: 392.0, dur: 0.9 },                 // G4
    { freq: 587.33, bass: 196.0, dur: 0.9 },   // D5
    { freq: 523.25, bass: 130.81, dur: 1.4 },  // C5
    { freq: 392.0, bass: 174.61, dur: 0.55 },  // G4
    { freq: 392.0, dur: 0.35 },                // G4
    { freq: 783.99, bass: 174.61, dur: 0.9 },  // G5
    { freq: 659.25, dur: 0.9 },                // E5
    { freq: 523.25, bass: 146.83, dur: 0.9 },  // C5
    { freq: 493.88, dur: 0.9 },                // B4
    { freq: 440.0, bass: 116.54, dur: 1.3 },   // A4
    { freq: 698.46, bass: 116.54, dur: 0.55 }, // F5
    { freq: 698.46, dur: 0.35 },               // F5
    { freq: 659.25, bass: 130.81, dur: 0.9 },  // E5
    { freq: 523.25, dur: 0.9 },                // C5
    { freq: 587.33, bass: 196.0, dur: 0.9 },   // D5
    { freq: 523.25, bass: 174.61, dur: 1.8 },  // C5
  ];

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): AudioState {
    if (this.usingCustomFile && this.audioEl) {
      const duration = Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0 ? this.audioEl.duration : 1;
      return {
        isPlaying: this.isPlaying,
        progress: Math.min(1, this.audioEl.currentTime / duration),
        currentTime: this.audioEl.currentTime,
        duration,
      };
    }
    return {
      isPlaying: this.isPlaying,
      progress: (this.elapsedSeconds % this.synthLoopDuration) / this.synthLoopDuration,
      currentTime: this.elapsedSeconds % this.synthLoopDuration,
      duration: this.synthLoopDuration,
    };
  }

  private emit() {
    const state = this.getState();
    this.listeners.forEach((fn) => fn(state));
  }

  async startOnFirstTap(songFile?: string): Promise<void> {
    if (this.initialized) {
      if (!this.isPlaying) {
        await this.resume();
      }
      return;
    }

    this.initialized = true;

    if (songFile && songFile.trim().length > 0) {
      try {
        const audio = new Audio(songFile);
        audio.loop = true;
        audio.volume = 0;
        await audio.play();
        this.audioEl = audio;
        this.usingCustomFile = true;
        this.isPlaying = true;
        this.fadeHtmlAudio(0, 0.8, 1500);
        this.startProgressTicker();
        this.emit();
        return;
      } catch {
        // Fallback seamlessly to Web Audio synthesizer
        this.usingCustomFile = false;
      }
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(0.8, this.ctx.currentTime + 1.5);
      this.masterGain.connect(this.ctx.destination);

      this.isPlaying = true;
      this.lastTickTime = performance.now();
      this.scheduleNextNote();
      this.startProgressTicker();
      this.emit();
    } catch {
      this.isPlaying = false;
      this.emit();
    }
  }

  private fadeHtmlAudio(from: number, to: number, durationMs: number, onComplete?: () => void) {
    if (!this.audioEl) return;
    const start = performance.now();
    const step = (now: number) => {
      if (!this.audioEl) return;
      const t = Math.min(1, (now - start) / durationMs);
      this.audioEl.volume = Math.max(0, Math.min(1, from + (to - from) * t));
      if (t < 1) {
        requestAnimationFrame(step);
      } else if (onComplete) {
        onComplete();
      }
    };
    requestAnimationFrame(step);
  }

  private playBellPianoTone(freq: number, gainPeak: number, durationSec: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + durationSec * 1.4);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.09, now);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(gainPeak, now + 0.035);
    noteGain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec * 1.65);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec * 1.75);
    osc2.stop(now + durationSec * 1.75);
  }

  private scheduleNextNote() {
    if (!this.isPlaying || this.usingCustomFile) return;

    const step = this.sequence[this.noteIndex % this.sequence.length];
    this.noteIndex += 1;

    this.playBellPianoTone(step.freq, 0.14, step.dur);
    if (step.bass) {
      this.playBellPianoTone(step.bass, 0.09, step.dur * 1.9);
    }

    this.loopTimer = window.setTimeout(() => {
      this.scheduleNextNote();
    }, step.dur * 1000);
  }

  private startProgressTicker() {
    if (this.progressTimer !== null) return;
    this.lastTickTime = performance.now();
    this.progressTimer = window.setInterval(() => {
      const now = performance.now();
      if (this.isPlaying && !this.usingCustomFile) {
        this.elapsedSeconds += (now - this.lastTickTime) / 1000;
      }
      this.lastTickTime = now;
      this.emit();
    }, 250);
  }

  async toggle(): Promise<void> {
    if (!this.initialized) {
      await this.startOnFirstTap();
      return;
    }
    if (this.isPlaying) {
      this.pause();
    } else {
      await this.resume();
    }
  }

  pause(): void {
    if (!this.isPlaying) return;
    this.isPlaying = false;

    if (this.usingCustomFile && this.audioEl) {
      const currentVol = this.audioEl.volume;
      this.fadeHtmlAudio(currentVol, 0, 300, () => {
        if (!this.isPlaying && this.audioEl) {
          this.audioEl.pause();
        }
      });
    } else if (this.ctx && this.masterGain) {
      if (this.loopTimer !== null) {
        clearTimeout(this.loopTimer);
        this.loopTimer = null;
      }
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.3);
    }

    this.emit();
  }

  async resume(): Promise<void> {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.lastTickTime = performance.now();

    if (this.usingCustomFile && this.audioEl) {
      try {
        await this.audioEl.play();
        this.fadeHtmlAudio(0, 0.8, 300);
      } catch {
        this.isPlaying = false;
      }
    } else if (this.ctx && this.masterGain) {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(0.8, now + 0.3);
      this.scheduleNextNote();
    }

    this.emit();
  }
}

export const birthdayAudio = new BirthdayAudioEngine();
