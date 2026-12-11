/** What every scene tells the stage, whatever its puppets are. */
export interface StageFrame {
  /** Lamp brightness, 0 to 1. */
  light: number;
  /** Puppet distance from the cloth: above 1 the shadows grow and soften. */
  zoom: number;
  /** World point shown at the centre of the screen. */
  camX: number;
  camY: number;
  /** Where the lamp stands behind the cloth, as a share of the screen. Centre-high when left out. */
  lampX?: number;
  lampY?: number;
  /** Rain falling behind the cloth, 0 to 1. */
  rain?: number;
}

/** The Ship scene's frame. */
export interface Frame extends StageFrame {
  /** 0 = the ship waits below the screen, 1 = in place. */
  enter: number;
  /** How many planks are new. Fractional while one plank is being swapped. */
  newPlanks: number;
  /** 0 to 1: the second ship being built from the old planks. */
  second: number;
}

export const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** Clamps a 0-100 scene setting from params/slider, falling back cleanly when unset. */
export function readPercent(
  params: Record<string, unknown>,
  key: string,
  slider: number | null,
  fallback = 50,
): number {
  const own = typeof params[key] === "number" ? params[key] : fallback;
  return Math.min(100, Math.max(0, slider ?? own));
}

export const easeInOut = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

export const easeOut = (t: number): number => 1 - (1 - t) ** 3;

/** Blends every number the two frames share; anything else is taken from the target. */
export function mix<F extends StageFrame>(from: F, to: F, amount: number): F {
  const frame = { ...to };
  for (const key of Object.keys(to) as (keyof F)[]) {
    const start = from[key];
    const end = to[key];
    if (typeof start === "number" && typeof end === "number") {
      (frame[key] as number) = start + (end - start) * amount;
    }
  }
  return frame;
}

export class Motion<F extends StageFrame = Frame> {
  private from: F;
  private to: F;
  private start = 0;
  private duration = 0;

  constructor(initial: F) {
    this.from = initial;
    this.to = initial;
  }

  retarget(to: F, now: number, duration: number): void {
    this.from = this.at(now);
    this.to = to;
    this.start = now;
    this.duration = duration;
  }

  at(now: number): F {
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
