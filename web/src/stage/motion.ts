export interface Frame {
  /** Lamp brightness, 0 to 1. */
  light: number;
  /** 0 = the ship waits below the screen, 1 = in place. */
  enter: number;
  /** How many planks are new. Fractional while one plank is being swapped. */
  newPlanks: number;
  /** 0 to 1: the second ship being built from the old planks. */
  second: number;
  /** Puppet distance from the cloth: above 1 the shadows grow and soften. */
  zoom: number;
  /** World point shown at the centre of the screen. */
  camX: number;
  camY: number;
}

const FIELDS: readonly (keyof Frame)[] = [
  "light",
  "enter",
  "newPlanks",
  "second",
  "zoom",
  "camX",
  "camY",
];

export const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

export const easeInOut = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

export const easeOut = (t: number): number => 1 - (1 - t) ** 3;

export function mix(from: Frame, to: Frame, amount: number): Frame {
  const frame = { ...to };
  for (const field of FIELDS) {
    frame[field] = from[field] + (to[field] - from[field]) * amount;
  }
  return frame;
}

export class Motion {
  private from: Frame;
  private to: Frame;
  private start = 0;
  private duration = 0;

  constructor(initial: Frame) {
    this.from = initial;
    this.to = initial;
  }

  retarget(to: Frame, now: number, duration: number): void {
    this.from = this.at(now);
    this.to = to;
    this.start = now;
    this.duration = duration;
  }

  at(now: number): Frame {
    if (this.duration <= 0 || now >= this.start + this.duration) {
      return this.to;
    }
    if (now <= this.start) {
      return this.from;
    }
    return mix(this.from, this.to, easeInOut((now - this.start) / this.duration));
  }

  settled(now: number): boolean {
    return now >= this.start + this.duration;
  }
}
