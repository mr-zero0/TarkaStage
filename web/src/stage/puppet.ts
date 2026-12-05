export const WORLD = { width: 1024, height: 640 };

/** near: opaque puppet close to the cloth. far: puppet further back, softer. dye: translucent leather. */
export type Layer = "near" | "far" | "dye";

export interface Shape {
  role: string;
  layer: Layer;
  alpha: number;
  /** Polygon as x, y pairs in world units. */
  points: number[];
  /** A round hole the light passes through. */
  hole?: { x: number; y: number; r: number };
  /** Polygon the shape is cut to, for parts that follow a curved outline. */
  clip?: number[];
}

export interface PuppetList {
  shapes: Shape[];
}

export const rect = (x: number, y: number, w: number, h: number): number[] => [
  x,
  y,
  x + w,
  y,
  x + w,
  y + h,
  x,
  y + h,
];

/** Turns the polygon about its own centre, then shifts it. */
export function moved(points: number[], dx: number, dy: number, angle = 0): number[] {
  const count = points.length / 2;
  let centreX = 0;
  let centreY = 0;
  for (let index = 0; index < points.length; index += 2) {
    centreX += points[index] / count;
    centreY += points[index + 1] / count;
  }
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const result: number[] = [];
  for (let index = 0; index < points.length; index += 2) {
    const x = points[index] - centreX;
    const y = points[index + 1] - centreY;
    result.push(centreX + x * cos - y * sin + dx, centreY + x * sin + y * cos + dy);
  }
  return result;
}

/** Places a shape drawn around the origin: scaled, turned, then moved to x, y. */
export function placed(points: number[], x: number, y: number, scale = 1, angle = 0): number[] {
  const cos = Math.cos(angle) * scale;
  const sin = Math.sin(angle) * scale;
  const result: number[] = [];
  for (let index = 0; index < points.length; index += 2) {
    const px = points[index];
    const py = points[index + 1];
    result.push(x + px * cos - py * sin, y + px * sin + py * cos);
  }
  return result;
}

/** A circle as a polygon, for puppets that have no straight edges. */
export function disc(x: number, y: number, radius: number, sides = 18): number[] {
  const result: number[] = [];
  for (let index = 0; index < sides; index += 1) {
    const angle = (index / sides) * Math.PI * 2;
    result.push(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  return result;
}

/** A closed curve through the given points, for outlines with no straight edges. */
export function smooth(controls: number[], detail = 6): number[] {
  const count = controls.length / 2;
  const at = (index: number, axis: number): number =>
    controls[(((index % count) + count) % count) * 2 + axis];
  const points: number[] = [];
  for (let index = 0; index < count; index += 1) {
    for (let step = 0; step < detail; step += 1) {
      const t = step / detail;
      for (const axis of [0, 1]) {
        const [a, b, c, d] = [
          at(index - 1, axis),
          at(index, axis),
          at(index + 1, axis),
          at(index + 2, axis),
        ];
        points.push(
          0.5 *
            (2 * b +
              (c - a) * t +
              (2 * a - 5 * b + 4 * c - d) * t * t +
              (3 * b - a - 3 * c + d) * t * t * t),
        );
      }
    }
  }
  return points;
}

/** A limb along a line of points, as wide as `halfWidths` says at each, with a rounded end. */
export function limb(spine: number[], halfWidths: number[]): number[] {
  const count = spine.length / 2;
  const near: number[] = [];
  const back: number[] = [];
  let tipX = 0;
  let tipY = 0;
  for (let index = 0; index < count; index += 1) {
    const before = Math.max(0, index - 1);
    const after = Math.min(count - 1, index + 1);
    const dx = spine[after * 2] - spine[before * 2];
    const dy = spine[after * 2 + 1] - spine[before * 2 + 1];
    const length = Math.hypot(dx, dy);
    const x = spine[index * 2];
    const y = spine[index * 2 + 1];
    const half = halfWidths[index];
    near.push(x - (dy / length) * half, y + (dx / length) * half);
    back.unshift(x + (dy / length) * half, y - (dx / length) * half);
    tipX = x + (dx / length) * half;
    tipY = y + (dy / length) * half;
  }
  return smooth([...near, tipX, tipY, ...back], 4);
}

/** Part of an oval's edge between two angles. Angles grow clockwise on the screen, from the right. */
export function arc(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
  steps: number,
): number[] {
  const points: number[] = [];
  for (let step = 0; step <= steps; step += 1) {
    const angle = from + ((to - from) * step) / steps;
    points.push(cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry);
  }
  return points;
}

/** Two shallow curves that meet in a point at each side: an eye, or a leaf. */
export function almond(halfWidth: number, rise: number): number[] {
  const steps = 14;
  const points: number[] = [];
  for (let step = 0; step < steps * 2; step += 1) {
    const along = step < steps ? step : steps * 2 - step;
    const side = step < steps ? -1 : 1;
    points.push(
      -halfWidth + (2 * halfWidth * along) / steps,
      side * rise * Math.sin((Math.PI * along) / steps),
    );
  }
  return points;
}

/** The round lumps of a cloud, as centre and radius, and the flat base under them. */
const CLOUD_LUMPS = [
  [-110, 28, 38],
  [-55, 14, 46],
  [10, 6, 54],
  [75, 16, 44],
  [125, 30, 34],
];
const CLOUD_BASE = { left: -110, right: 125, bottom: 64 };

/** A cloud's outline, placed by the middle of its top. One outline, so it fades evenly. */
export function cloud(x: number, y: number, scale = 1): number[] {
  const steps = 48;
  const [left, right] = [-148, 159];
  const top: number[] = [];
  const underside: number[] = [];
  for (let step = 0; step <= steps; step += 1) {
    const at = left + ((right - left) * step) / steps;
    let high = Infinity;
    let low = at >= CLOUD_BASE.left && at <= CLOUD_BASE.right ? CLOUD_BASE.bottom : -Infinity;
    for (const [cx, cy, radius] of CLOUD_LUMPS) {
      const reach = radius * radius - (at - cx) ** 2;
      if (reach >= 0) {
        high = Math.min(high, cy - Math.sqrt(reach));
        low = Math.max(low, cy + Math.sqrt(reach));
      }
    }
    top.push(x + at * scale, y + high * scale);
    underside.unshift(x + at * scale, y + low * scale);
  }
  return [...top, ...underside];
}
