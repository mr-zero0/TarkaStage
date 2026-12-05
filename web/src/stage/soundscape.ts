export type SoundCue = "step" | "pick" | "slide";

export interface Soundscape {
  playCue(cue: SoundCue): void;
  stopAll(): void;
}

const CUE_NOTES: Record<SoundCue, readonly number[]> = {
  step: [293.66, 440],
  pick: [392, 587.33],
  slide: [523.25],
};

/**
 * Lazy Web Audio synthesizer for Interactive mode semantic cues.
 * Only constructs an AudioContext when explicitly called after user permission.
 */
export function createSoundscape(): Soundscape {
  let ctx: AudioContext | null = null;
  let lastSlide = 0;

  const ensureContext = (): AudioContext | null => {
    if (ctx) {
      if (ctx.state === "suspended") {
        ctx.resume?.().catch(() => {});
      }
      return ctx;
    }
    const Ctor =
      typeof window !== "undefined"
        ? (window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
        : undefined;
    if (!Ctor) {
      return null;
    }
    try {
      ctx = new Ctor();
      return ctx;
    } catch {
      return null;
    }
  };

  return {
    playCue(cue) {
      const nowMs = performance.now();
      if (cue === "slide") {
        if (nowMs - lastSlide < 110) {
          return;
        }
        lastSlide = nowMs;
      }

      const audio = ensureContext();
      if (!audio) {
        return;
      }

      try {
        const start = audio.currentTime;
        const notes = CUE_NOTES[cue];
        const peak = cue === "slide" ? 0.018 : 0.04;
        const decay = cue === "slide" ? 0.08 : cue === "pick" ? 0.34 : 0.24;

        notes.forEach((freq, index) => {
          const osc = audio.createOscillator();
          const gain = audio.createGain();
          osc.type = cue === "slide" ? "sine" : "triangle";
          osc.frequency.setValueAtTime(freq, start + index * 0.05);

          gain.gain.setValueAtTime(0.0001, start + index * 0.05);
          gain.gain.exponentialRampToValueAtTime(peak, start + index * 0.05 + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + index * 0.05 + decay);

          osc.connect(gain);
          gain.connect(audio.destination);
          osc.start(start + index * 0.05);
          osc.stop(start + index * 0.05 + decay + 0.02);
        });
      } catch {
        // Ignore browser audio-device restrictions quietly.
      }
    },
    stopAll() {
      if (!ctx) {
        return;
      }
      const closing = ctx;
      ctx = null;
      closing.close?.().catch(() => {});
    },
  };
}
