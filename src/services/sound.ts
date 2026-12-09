/**
 * Lightweight sound effects synthesized with the Web Audio API so the app
 * ships no audio binaries. All playback is best-effort and silently no-ops
 * when audio is unavailable (e.g. in tests or before a user gesture).
 */

type SoundName = 'correct' | 'wrong' | 'finish' | 'tick';

let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  return ctx;
}

/** Call once from a user gesture to unlock audio on mobile browsers. */
export function unlockAudio(): void {
  const audio = getContext();
  if (audio && audio.state === 'suspended') {
    void audio.resume().catch(() => undefined);
  }
}

interface Tone {
  freq: number;
  start: number; // seconds offset
  duration: number;
  type?: OscillatorType;
  gain?: number;
}

const PATTERNS: Record<SoundName, Tone[]> = {
  // Bright ascending two-note chirp.
  correct: [
    { freq: 660, start: 0, duration: 0.1 },
    { freq: 880, start: 0.08, duration: 0.14 }
  ],
  // Low descending buzz.
  wrong: [
    { freq: 200, start: 0, duration: 0.18, type: 'sawtooth', gain: 0.18 },
    { freq: 140, start: 0.1, duration: 0.2, type: 'sawtooth', gain: 0.18 }
  ],
  // Little victory arpeggio.
  finish: [
    { freq: 523, start: 0, duration: 0.12 },
    { freq: 659, start: 0.12, duration: 0.12 },
    { freq: 784, start: 0.24, duration: 0.12 },
    { freq: 1047, start: 0.36, duration: 0.22 }
  ],
  // Soft tick for the final timer seconds.
  tick: [{ freq: 440, start: 0, duration: 0.05, gain: 0.12 }]
};

export function playSound(name: SoundName): void {
  const audio = getContext();
  if (!audio) return;
  if (audio.state === 'suspended') void audio.resume().catch(() => undefined);

  const now = audio.currentTime;
  for (const tone of PATTERNS[name]) {
    try {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = tone.type ?? 'sine';
      osc.frequency.value = tone.freq;

      const peak = tone.gain ?? 0.2;
      const t0 = now + tone.start;
      const t1 = t0 + tone.duration;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t1);

      osc.connect(gain).connect(audio.destination);
      osc.start(t0);
      osc.stop(t1 + 0.02);
    } catch {
      /* ignore individual tone failures */
    }
  }
}
