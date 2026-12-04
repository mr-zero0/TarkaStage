import type { Frame } from "./motion";
import { type PuppetList, type Shape, WORLD } from "./ship";

const CHANNEL: Record<Shape["layer"], string> = {
  near: "#ff0000",
  far: "#00ff00",
  dye: "#0000ff",
};

const FLAT: Record<Shape["layer"], string> = {
  near: "#24160f",
  far: "rgba(36, 22, 15, 0.55)",
  dye: "rgba(166, 58, 43, 0.85)",
};

function trace(context: CanvasRenderingContext2D, points: number[]): void {
  context.moveTo(points[0], points[1]);
  for (let index = 2; index < points.length; index += 2) {
    context.lineTo(points[index], points[index + 1]);
  }
  context.closePath();
}

function fill(context: CanvasRenderingContext2D, shape: Shape, colour: string): void {
  context.save();
  if (shape.clip) {
    context.beginPath();
    trace(context, shape.clip);
    context.clip();
  }
  context.globalAlpha = shape.alpha;
  context.fillStyle = colour;
  context.beginPath();
  trace(context, shape.points);
  if (shape.hole) {
    context.moveTo(shape.hole.x + shape.hole.r, shape.hole.y);
    context.arc(shape.hole.x, shape.hole.y, shape.hole.r, 0, Math.PI * 2);
  }
  // evenodd: the peg hole stays empty, so light passes through it.
  context.fill("evenodd");
  context.restore();
}

/** Draws each layer into its own colour channel, so the shader can blur them differently. */
export function drawMask(context: CanvasRenderingContext2D, list: PuppetList): void {
  const { width, height } = context.canvas;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = "source-over";
  context.globalAlpha = 1;
  context.fillStyle = "#000000";
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = "lighter";
  context.setTransform(width / WORLD.width, 0, 0, height / WORLD.height, 0, 0);
  for (const shape of list.shapes) {
    fill(context, shape, CHANNEL[shape.layer]);
  }
}

/** The picture without a shader: a lit screen and flat silhouettes. */
export function drawFlat(
  context: CanvasRenderingContext2D,
  list: PuppetList,
  frame: Frame,
  scale: number,
): void {
  const { width, height } = context.canvas;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = "source-over";
  context.globalAlpha = 1;
  const glow = context.createRadialGradient(
    width / 2,
    height * 0.4,
    0,
    width / 2,
    height * 0.4,
    Math.max(width, height) * 0.75,
  );
  const level = Math.round(frame.light * 100);
  glow.addColorStop(0, `hsl(39 84% ${Math.round(0.68 * level)}%)`);
  glow.addColorStop(1, `hsl(30 60% ${Math.round(0.24 * level)}%)`);
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  const zoom = scale * frame.zoom;
  context.setTransform(zoom, 0, 0, zoom, width / 2 - frame.camX * zoom, height / 2 - frame.camY * zoom);
  for (const shape of list.shapes) {
    fill(context, shape, FLAT[shape.layer]);
  }
  context.globalAlpha = 0.5;
  context.fillStyle = FLAT.near;
  context.fillRect(-WORLD.width, 462, WORLD.width * 3, WORLD.height);
}
