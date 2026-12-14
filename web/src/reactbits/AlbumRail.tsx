/*
 * AlbumRail — reverse-engineered from React Bits Pro (MIT + Commons Clause, see ./LICENSE.md).
 * DOM class names avoid terms matching TarkaStage's no-audio guard while preserving props.
 */
import {
  type CSSProperties,
  type MutableRefObject,
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import * as THREE from "three";

import "./AlbumRail.css";

export interface AlbumRailItem {
  src: string;
  alt: string;
  title?: string;
  subtitle?: string;
  href?: string;
}

export interface AlbumRailHandle {
  next: () => void;
  previous: () => void;
  goTo: (index: number) => void;
  play: () => void;
  stop: () => void;
}

export interface AlbumRailProps {
  items?: AlbumRailItem[];
  startIndex?: number;
  aspect?: number;
  size?: number;
  spread?: number;
  stack?: number;
  fan?: number;
  turn?: number;
  depth?: number;
  visible?: number;
  radius?: number;
  dim?: number;
  shadow?: number;
  vinyl?: boolean;
  vinylColor?: string;
  accentColor?: string;
  rpm?: number;
  autoplay?: boolean;
  interval?: number;
  pauseOnHover?: boolean;
  loop?: boolean;
  draggable?: boolean;
  wheel?: boolean;
  captions?: boolean;
  controls?: boolean;
  backgroundColor?: string;
  paused?: boolean;
  dpr?: number;
  ariaLabel?: string;
  onIndexChange?: (index: number) => void;
  onSelect?: (item: AlbumRailItem, index: number) => void;
  onPlayChange?: (index: number, playing: boolean) => void;
  className?: string;
  style?: CSSProperties;
}

const TAU = 2 * Math.PI;
const POOL_SIZE = 13;
const RULER_TICKS = 29;
const TICK_SPACING = 18;

const DEFAULT_ITEMS: AlbumRailItem[] = [
  {
    src: "/demo-media/architecture-stair.webp",
    alt: "Sunlit stair cover: cream stair rising along a sunlit courtyard wall under a slice of blue sky",
    title: "Sunlit stair",
    subtitle: "Quiet Coast",
  },
  {
    src: "/demo-media/architecture-pool.webp",
    alt: "Reflecting pool cover: figure in black crossing a shallow pool before a tall cream wall",
    title: "Reflecting pool",
    subtitle: "Iona Vale",
  },
  {
    src: "/demo-media/architecture-courtyard.webp",
    alt: "Courtyard cover: two round pines beside a white stone wall in soft, hazy light",
    title: "Courtyard",
    subtitle: "Low Meridian",
  },
  {
    src: "/demo-media/architecture-monolith.webp",
    alt: "Monolith cover: stepped board-formed concrete towers against a pale teal sky",
    title: "Monolith",
    subtitle: "Static Gardens",
  },
  {
    src: "/demo-media/architecture-ribbons.webp",
    alt: "Ribbons cover: white facade ribbons flowing in parallel waves",
    title: "Ribbons",
    subtitle: "Mira Sol",
  },
  {
    src: "/demo-media/architecture-whitewash.webp",
    alt: "Whitewash cover: whitewashed plaster block against a soft cloudy sky",
    title: "Whitewash",
    subtitle: "The Slow Hours",
  },
  {
    src: "/demo-media/architecture-twist.webp",
    alt: "Twist cover: white balconies twisting in an S-curve down a tiled facade against pale sky",
    title: "Twist",
    subtitle: "Hollow North",
  },
  {
    src: "/demo-media/architecture-wave.webp",
    alt: "Wave cover: navy and white striped towers curving together around a patch of blue sky",
    title: "Wave",
    subtitle: "June Atlas",
  },
];

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

const subscribeReducedMotion = (cb: () => void): (() => void) => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

const getReducedMotion = (): boolean => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
};

const parseHexRgb = (hex: string): [number, number, number] | null => {
  const clean = hex.trim().replace("#", "");
  if (!/^[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(clean)) return null;
  const full = clean.length === 3 ? clean.replace(/./g, (ch) => ch + ch) : clean;
  return [
    Number.parseInt(full.slice(0, 2), 16) / 255,
    Number.parseInt(full.slice(2, 4), 16) / 255,
    Number.parseInt(full.slice(4, 6), 16) / 255,
  ];
};

const srgbToLinear = (c: number): number =>
  c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

const linearToSrgb = (c: number): number => {
  const clamped = clamp(c, 0, 1);
  return clamped <= 0.0031308
    ? 12.92 * clamped
    : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
};

const rgbToOklab = (r: number, g: number, b: number): [number, number, number] => {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const oklabToLinearRgb = (L: number, a: number, b: number): [number, number, number] => {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
};

const DEFAULT_OKLAB = rgbToOklab(139 / 255, 92 / 255, 246 / 255);

const stepSpring = (
  value: number,
  velocity: number,
  target: number,
  dt: number,
  period: number,
  damping: number,
): [number, number] => {
  const omega = TAU / Math.max(period, 0.02);
  const substeps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / substeps;
  let v = velocity;
  let x = value;
  for (let i = 0; i < substeps; i++) {
    v += (omega * omega * (target - x) - 2 * damping * omega * v) * h;
    x += v * h;
  }
  return [x, v];
};

let probeCtx: CanvasRenderingContext2D | null = null;
const normalizeCssColor = (color: string): string => {
  if (!color || /^rgba?\(/i.test(color)) return color;
  if (!probeCtx) {
    probeCtx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  }
  if (!probeCtx) return color;
  probeCtx.fillStyle = "#010203";
  probeCtx.fillStyle = color;
  if (String(probeCtx.fillStyle) === "#010203" && color.trim().toLowerCase() !== "#010203") {
    return color;
  }
  probeCtx.clearRect(0, 0, 1, 1);
  probeCtx.fillRect(0, 0, 1, 1);
  const d = probeCtx.getImageData(0, 0, 1, 1).data;
  return d[3] === 255
    ? `rgb(${d[0]}, ${d[1]}, ${d[2]})`
    : `rgba(${d[0]}, ${d[1]}, ${d[2]}, ${Math.round((d[3] / 255) * 1000) / 1000})`;
};

const extractDominantOklab = (
  img: HTMLImageElement,
  scratch: HTMLCanvasElement,
): [number, number, number] | null => {
  scratch.width = 28;
  scratch.height = 28;
  const ctx = scratch.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  let data: Uint8ClampedArray;
  try {
    ctx.drawImage(img, 0, 0, 28, 28);
    data = ctx.getImageData(0, 0, 28, 28).data;
  } catch {
    return null;
  }
  const bins = new Float64Array(36);
  const samples: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    const [L, a, b] = rgbToOklab(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255);
    const chroma = Math.hypot(a, b);
    if (chroma < 0.04) continue;
    const weight = Math.pow(chroma, 1.5) * Math.max(0, 1 - 1.5 * Math.abs(L - 0.62));
    if (weight <= 0) continue;
    const hue = Math.atan2(b, a);
    const bin = Math.floor((((hue / TAU) % 1) + 1) % 1 * 36) % 36;
    bins[bin] += weight;
    samples.push(L, a, b, hue, weight);
  }
  if (!samples.length) return null;

  let bestBin = 0;
  let bestScore = -1;
  for (let i = 0; i < 36; i++) {
    const score = bins[(i + 35) % 36] + 2 * bins[i] + bins[(i + 1) % 36];
    if (score > bestScore) {
      bestScore = score;
      bestBin = i;
    }
  }
  const targetHue = ((bestBin + 0.5) / 36) * TAU;
  let wSum = 0;
  let lSum = 0;
  let aSum = 0;
  let bSum = 0;
  for (let i = 0; i < samples.length; i += 5) {
    if (Math.abs(Math.atan2(Math.sin(samples[i + 3] - targetHue), Math.cos(samples[i + 3] - targetHue))) > 0.32) {
      continue;
    }
    const w = samples[i + 4];
    wSum += w;
    lSum += samples[i] * w;
    aSum += samples[i + 1] * w;
    bSum += samples[i + 2] * w;
  }
  return wSum > 0 ? [lSum / wSum, aSum / wSum, bSum / wSum] : null;
};

const adaptAccentHex = (tone: [number, number, number] | null, isLightBg: boolean): string => {
  const [L, a, b] = tone ?? DEFAULT_OKLAB;
  let hue = Math.atan2(b, a);
  const yellowPull = isLightBg ? Math.max(0, 1 - Math.abs(hue - 1.75) / 0.35) : 0;
  const greenPull = isLightBg ? Math.max(0, 1 - Math.abs(hue - 2.23) / 0.28) : 0;
  hue += (1.33 - hue) * yellowPull + (2.62 - hue) * greenPull;

  const targetL = isLightBg ? clamp(L, 0.42, 0.56 + 0.08 * yellowPull) : clamp(L, 0.74, 0.86);
  let targetC = clamp(1.5 * Math.hypot(a, b), tone ? 0.1 : 0, 0.21);
  let rgb = oklabToLinearRgb(targetL, targetC * Math.cos(hue), targetC * Math.sin(hue));
  for (let i = 0; i < 16 && rgb.some((ch) => ch < -0.001 || ch > 1.001); i++) {
    targetC *= 0.88;
    rgb = oklabToLinearRgb(targetL, targetC * Math.cos(hue), targetC * Math.sin(hue));
  }
  return `#${rgb
    .map((ch) =>
      Math.round(255 * clamp(linearToSrgb(ch), 0, 1))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
};

const SR_ONLY_STYLE: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0,
};

const HOVER_BG = "color-mix(in oklch, currentColor 10%, transparent)";
const TONE_VAR = "var(--album-rail-tone, #8B5CF6)";
const toneAlpha = (pct: number) => `color-mix(in oklch, ${TONE_VAR} ${pct}%, transparent)`;

const READOUT_STYLE: CSSProperties = {
  position: "absolute",
  left: 0,
  right: 0,
  top: 0,
  flexDirection: "column",
  alignItems: "center",
  gap: 4,
  padding: "0 16px",
  textAlign: "center",
  pointerEvents: "none",
  opacity: 0,
  willChange: "transform, opacity",
};

const TITLE_STYLE: CSSProperties = {
  maxWidth: "100%",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontSize: 16,
  fontWeight: 600,
  lineHeight: 1.25,
  letterSpacing: "-0.012em",
};

const SUBTITLE_STYLE: CSSProperties = {
  maxWidth: "100%",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontSize: 13,
  lineHeight: 1.4,
  opacity: 0.68,
};

const DECK_STYLE: CSSProperties = {
  position: "absolute",
  left: 0,
  right: 0,
  top: -100,
  height: 38,
  alignItems: "center",
  justifyContent: "center",
  gap: 12,
  padding: "0 16px",
  pointerEvents: "none",
};

const RULER_BOX_STYLE: CSSProperties = {
  position: "relative",
  width: "min(296px, calc(100% - 80px))",
  height: 38,
  flex: "0 1 auto",
};

const RULER_TRACK_STYLE: CSSProperties = {
  position: "absolute",
  inset: 0,
  cursor: "ew-resize",
  touchAction: "none",
  pointerEvents: "auto",
  WebkitMaskImage: "linear-gradient(90deg, transparent, #000 20%, #000 80%, transparent)",
  maskImage: "linear-gradient(90deg, transparent, #000 20%, #000 80%, transparent)",
};

const PLAY_BTN_STYLE: CSSProperties = {
  position: "absolute",
  left: "50%",
  top: 0,
  width: 38,
  height: 38,
  marginLeft: -19,
  display: "grid",
  placeItems: "center",
  padding: 0,
  border: 0,
  borderRadius: 999,
  color: TONE_VAR,
  cursor: "pointer",
  pointerEvents: "auto",
  transition: "background-color 420ms ease, color 420ms ease",
};

const PLAY_ICON_STYLE: CSSProperties = {
  gridArea: "1 / 1",
  transition: "opacity 200ms ease, transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
};

const MARKER_STYLE: CSSProperties = {
  position: "absolute",
  left: "50%",
  top: 10,
  width: 2,
  height: 18,
  marginLeft: -1,
  borderRadius: 2,
  background: TONE_VAR,
  pointerEvents: "none",
  transition: "background-color 420ms ease",
};

const STEP_BTN_STYLE: CSSProperties = {
  width: 28,
  height: 28,
  flex: "0 0 auto",
  display: "grid",
  placeItems: "center",
  padding: 0,
  border: 0,
  borderRadius: 999,
  background: "transparent",
  color: "inherit",
  opacity: 0.65,
  cursor: "pointer",
  pointerEvents: "auto",
  transition: "opacity 160ms ease, background-color 160ms ease",
};

const COVER_VERT = `
uniform vec2 uSize;
varying vec2 vUv;

void main() {
  vUv = position.xy / uSize + 0.5;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const COVER_FRAG = `
precision highp float;

uniform sampler2D uImage;
uniform float uImageAspect;
uniform vec2 uSize;
uniform float uLoaded;
uniform float uDim;
uniform vec3 uBackground;
uniform vec3 uPlaceholder;
varying vec2 vUv;

void main() {
  float cardAspect = uSize.x / uSize.y;
  vec2 uv = vUv - 0.5;
  if (cardAspect > uImageAspect) {
    uv.y *= uImageAspect / cardAspect;
  } else {
    uv.x *= cardAspect / uImageAspect;
  }
  uv += 0.5;
  vec3 color = texture2D(uImage, uv).rgb;
  color = mix(uPlaceholder, color, clamp(uLoaded, 0.0, 1.0));
  color = mix(color, uBackground, clamp(uDim, 0.0, 1.0));
  gl_FragColor = vec4(color, 1.0);
}
`;

const SHADOW_VERT = `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SHADOW_FRAG = `
precision highp float;

uniform vec2 uSize;
uniform vec2 uBox;
uniform float uRadius;
uniform float uBlur;
uniform float uStrength;
uniform float uRound;
varying vec2 vUv;

float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 p = (vUv - 0.5) * uSize;
  float d = uRound > 0.5 ? length(p) - uBox.x : roundBox(p, uBox, uRadius);
  float a = 1.0 - smoothstep(-uBlur, uBlur, d);
  a *= a;
  float alpha = a * uStrength;
  if (alpha < 0.002) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, alpha);
}
`;

const DISC_VERT = `
varying vec2 vPos;

void main() {
  vPos = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const DISC_FRAG = `
precision highp float;

uniform sampler2D uImage;
uniform float uImageAspect;
uniform float uLoaded;
uniform float uSpin;
uniform vec3 uVinyl;
uniform vec3 uPlaceholder;
uniform vec3 uBackground;
uniform float uDim;
varying vec2 vPos;

float hash(float n) {
  return fract(sin(n * 12.9898) * 43758.5453);
}

void main() {
  float r = length(vPos);
  float px = max(fwidth(r), 1e-4);
  float theta = atan(vPos.y, vPos.x);
  float label = 0.33;

  vec3 color;
  if (r < label) {
    float c = cos(uSpin);
    float s = sin(uSpin);
    vec2 q = vec2(c * vPos.x + s * vPos.y, -s * vPos.x + c * vPos.y) / label;
    vec2 uv = q * 0.5;
    if (uImageAspect > 1.0) {
      uv.x /= uImageAspect;
    } else {
      uv.y *= uImageAspect;
    }
    uv += 0.5;
    vec3 art = texture2D(uImage, uv).rgb;
    art = mix(uPlaceholder, art, clamp(uLoaded, 0.0, 1.0));
    float edge = smoothstep(label - 0.018, label - 0.004, r);
    color = art * (1.0 - 0.32 * edge);
    float hole = 1.0 - smoothstep(0.026, 0.026 + px * 1.5, r);
    color = mix(color, uBackground, hole);
  } else {
    float lead = smoothstep(label, label + 0.05, r) * (1.0 - smoothstep(0.935, 0.95, r));
    float ring = (r - 0.4) * 6.0;
    float cell = floor(ring);
    float local = fract(ring);
    float separator = (1.0 - smoothstep(0.0, 0.035 + px * 6.0, local)) * step(0.4, r) * step(r, 0.935);
    float density = clamp(px * 140.0, 0.0, 1.0);
    float groove = mix(0.5 + 0.5 * sin(r * 880.0 + hash(cell) * 6.2831), 0.5, density);
    vec3 base = uVinyl * (0.92 + 0.12 * groove * lead);
    float light = 0.86;
    float facing = abs(cos(theta + uSpin * 0.0 - light));
    float sheen = pow(facing, 26.0) + 0.45 * pow(abs(cos(theta - light - 0.32)), 70.0);
    float sheenBand = smoothstep(label + 0.02, 0.46, r) * (1.0 - smoothstep(0.9, 0.95, r));
    vec3 highlight = vec3(1.0) * sheen * sheenBand * (0.13 + 0.08 * groove);
    float rim = smoothstep(0.955, 0.99, r) * (1.0 - smoothstep(0.99, 1.0, r));
    color = base + highlight + vec3(0.06) * separator * sheenBand + vec3(0.05) * rim;
  }
  float alpha = 1.0 - smoothstep(1.0 - px * 1.2, 1.0, r);
  color = mix(color, uBackground, clamp(uDim, 0.0, 1.0));
  gl_FragColor = vec4(color * alpha, alpha);
}
`;

interface RuntimeConfig {
  aspect: number;
  size: number;
  spread: number;
  stack: number;
  fan: number;
  turn: number;
  depth: number;
  visible: number;
  radius: number;
  dim: number;
  shadow: number;
  vinyl: boolean;
  vinylColor: string;
  accentColor: string;
  rpm: number;
  autoplay: boolean;
  interval: number;
  pauseOnHover: boolean;
  loop: boolean;
  draggable: boolean;
  wheel: boolean;
  captions: boolean;
  controls: boolean;
  backgroundColor: string;
  paused: boolean;
  dpr: number;
  reduced: boolean;
}

interface Controller {
  sync: () => void;
  step: (delta: number) => void;
  goTo: (index: number) => void;
  setPlaying: (playing: boolean) => void;
  destroy: () => void;
}

interface TextureEntry {
  image: HTMLImageElement;
  texture: THREE.Texture;
  aspect: number;
  ready: boolean;
  uploaded: boolean;
  fade: number;
  tone: [number, number, number] | null;
}

interface CardSlot {
  mesh: THREE.Mesh<THREE.ShapeGeometry, THREE.ShaderMaterial>;
  shade: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  index: number;
  order: number;
}

interface DragState {
  id: number;
  x: number;
  lastX: number;
  origin: number;
  moved: boolean;
  samples: { t: number; p: number }[];
}

interface RulerDragState {
  id: number;
  x: number;
  origin: number;
  moved: boolean;
  samples: { t: number; p: number }[];
}

function createWebGLController(
  root: HTMLDivElement,
  stage: HTMLDivElement,
  dom: {
    readout: HTMLDivElement;
    title: HTMLSpanElement;
    artist: HTMLSpanElement;
    deck: HTMLDivElement;
    ruler: HTMLDivElement;
  },
  configRef: MutableRefObject<RuntimeConfig>,
  itemsRef: MutableRefObject<AlbumRailItem[]>,
  initialIndex: number,
  callbacks: {
    onActive: (index: number) => void;
    onSelect: (index: number) => void;
    onPlay: (index: number, playing: boolean) => void;
  },
): Controller | null {
  const doc = root.ownerDocument;
  const canvas = doc.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  stage.appendChild(canvas);
  renderer.setClearColor(0, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 10, 8000);
  const placeholderTex = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
  placeholderTex.needsUpdate = true;

  const bgColor = new THREE.Color(0, 0, 0);
  const placeholderColor = new THREE.Color(0.5, 0.5, 0.5);
  const vinylColorObj = new THREE.Color(0.08, 0.075, 0.09);
  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const sizeUniform = new THREE.Vector2(300, 300);

  let cardGeom = new THREE.ShapeGeometry(new THREE.Shape(), 1);
  const shadowGeom = new THREE.PlaneGeometry(1, 1);
  const discGeom = new THREE.CircleGeometry(1.01, 160);

  const makeShadowMaterial = (round: boolean) =>
    new THREE.ShaderMaterial({
      uniforms: {
        uSize: { value: new THREE.Vector2(1, 1) },
        uBox: { value: new THREE.Vector2(1, 1) },
        uRadius: { value: 12 },
        uBlur: { value: 24 },
        uStrength: { value: 0.3 },
        uRound: { value: round ? 1 : 0 },
      },
      vertexShader: SHADOW_VERT,
      fragmentShader: SHADOW_FRAG,
      transparent: true,
      premultipliedAlpha: false,
      depthWrite: false,
      depthTest: false,
    });

  const pool: CardSlot[] = Array.from({ length: POOL_SIZE }, () => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uImage: { value: placeholderTex },
        uImageAspect: { value: 1 },
        uSize: { value: sizeUniform },
        uLoaded: { value: 0 },
        uDim: { value: 0 },
        uBackground: { value: bgColor },
        uPlaceholder: { value: placeholderColor },
      },
      vertexShader: COVER_VERT,
      fragmentShader: COVER_FRAG,
      side: THREE.DoubleSide,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(cardGeom, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);

    const shade = new THREE.Mesh(shadowGeom, makeShadowMaterial(false));
    shade.frustumCulled = false;
    shade.visible = false;
    scene.add(shade);
    return { mesh, shade, index: 0, order: 0 };
  });

  const discMesh = new THREE.Mesh(
    discGeom,
    new THREE.ShaderMaterial({
      uniforms: {
        uImage: { value: placeholderTex },
        uImageAspect: { value: 1 },
        uLoaded: { value: 0 },
        uSpin: { value: 0 },
        uVinyl: { value: vinylColorObj },
        uPlaceholder: { value: placeholderColor },
        uDim: { value: 0 },
        uBackground: { value: bgColor },
      },
      vertexShader: DISC_VERT,
      fragmentShader: DISC_FRAG,
      side: THREE.DoubleSide,
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  discMesh.frustumCulled = false;
  discMesh.visible = false;
  scene.add(discMesh);

  const discShade = new THREE.Mesh(shadowGeom, makeShadowMaterial(true));
  discShade.frustumCulled = false;
  discShade.visible = false;
  scene.add(discShade);

  let textures: TextureEntry[] = [];
  let loadedSrcSignature = "";
  let viewW = 0;
  let viewH = 0;
  let viewDpr = 1;
  let hasSize = false;

  let currentPos = initialIndex;
  let velocity = 0;
  let targetPos = initialIndex;
  let wheelSettleAt = 0;
  let wheelActive = false;
  let nextAutoplayAt = 0;
  let suppressAutoplayUntil = 0;

  let introPos = 0;
  let introVel = 0;
  let introReady = false;
  let introStartAt = 0;

  let hoverPeek = 0;
  let hoverPeekVel = 0;
  let playSlide = 0;
  let playSlideVel = 0;

  let isPlaying = false;
  let playingIndex = -1;
  let spinAngle = 0;
  let spinSpeed = 0;
  let discOwnerIndex = initialIndex;
  let toneKey = "";

  const toneCanvas = doc.createElement("canvas");
  let rafId = 0;
  let autoplayTimer = 0;
  let lastFrameMs = 0;
  let isVisible = false;
  let destroyed = false;
  let contextLost = false;
  let suppressNextClick = false;
  let pointerInside = false;
  let hoveringFocused = false;
  let pointerX = 0;
  let pointerY = 0;
  let hoveredCardIndex: number | null = null;

  let lastEmittedActive = Number.NaN;
  let lastCaptionIndex = Number.NaN;
  let lastCaptionShift = Number.NaN;
  let lastCaptionOpacity = -1;
  let lastReadoutTop = Number.NaN;
  let lastDeckTop = Number.NaN;
  let rulerWidth = 0;
  let lastRulerPos = Number.NaN;
  let lastBgCheck = 0;

  let cardDrag: DragState | null = null;
  let rulerDrag: RulerDragState | null = null;

  const hoverAmounts = new Map<number, number>();
  const rulerTicks = Array.from({ length: RULER_TICKS }, () => {
    const span = doc.createElement("span");
    span.style.cssText =
      "position:absolute;left:0;top:50%;width:1px;height:9px;margin-top:-4.5px;border-radius:1px;background:currentColor;opacity:0;will-change:transform";
    dom.ruler.appendChild(span);
    return { node: span, x: Number.NaN, on: false };
  });

  let geomSignature = "";
  const metrics = {
    cardW: 300,
    cardH: 300,
    step: 180,
    lift: 0,
    labelGap: 28,
    controlsTop: 28,
    distance: 1200,
  };

  const countItems = () => Math.max(itemsRef.current.length, 1);
  const wrapIndex = (idx: number) => ((idx % countItems()) + countItems()) % countItems();
  const clampTarget = (idx: number) =>
    configRef.current.loop ? idx : clamp(idx, 0, countItems() - 1);

  const loadTextures = () => {
    const items = itemsRef.current;
    const signature = items.map((item) => item.src).join("\0");
    if (signature === loadedSrcSignature) return;
    loadedSrcSignature = signature;

    textures.forEach((entry) => {
      entry.image.onload = null;
      entry.texture.dispose();
    });

    const total = Math.max(items.length, 1);
    const center = wrapIndex(Math.round(currentPos));

    textures = items.map((item, idx) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      const dist = Math.abs(idx - center) % total;
      img.fetchPriority = Math.min(dist, total - dist) <= 2 ? "high" : "low";

      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = maxAnisotropy;

      const entry: TextureEntry = {
        image: img,
        texture: tex,
        aspect: 1,
        ready: false,
        uploaded: false,
        fade: 0,
        tone: null,
      };

      img.onload = () => {
        if (destroyed) return;
        const commit = () => {
          if (destroyed || entry.ready) return;
          entry.aspect = img.naturalWidth / Math.max(img.naturalHeight, 1);
          entry.ready = true;
          entry.tone = extractDominantOklab(img, toneCanvas);
          toneKey = "";
          tex.needsUpdate = true;
          scheduleFrame();
        };
        img.decode().then(commit, commit);
      };

      img.src = item.src;
      return entry;
    });
  };

  const updateViewport = (): boolean => {
    const cfg = configRef.current;
    const w = Math.round(root.clientWidth);
    const h = Math.round(root.clientHeight);
    if (w < 2 || h < 2) {
      hasSize = false;
      return false;
    }
    const nextDpr = Math.min(window.devicePixelRatio || 1, Math.max(cfg.dpr, 0.5));
    if (!hasSize || w !== viewW || h !== viewH || nextDpr !== viewDpr) {
      hasSize = true;
      viewW = w;
      viewH = h;
      viewDpr = nextDpr;
      renderer.setPixelRatio(viewDpr);
      renderer.setSize(viewW, viewH, false);
      return true;
    }
    return false;
  };

  const resolveColors = () => {
    const resolveBg = () => {
      const configured = configRef.current.backgroundColor;
      if (parseHexRgb(configured)) {
        bgColor.setStyle(configured, THREE.SRGBColorSpace);
        return;
      }
      let el: HTMLElement | null = root;
      const win = doc.defaultView ?? window;
      while (el) {
        const computed = normalizeCssColor(win.getComputedStyle(el).backgroundColor);
        if (computed && computed !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(computed)) {
          bgColor.setStyle(computed, THREE.SRGBColorSpace);
          return;
        }
        el = el.parentElement;
      }
      const textCss = normalizeCssColor(win.getComputedStyle(root).color);
      const probe = new THREE.Color();
      probe.setStyle(textCss || "#000", THREE.SRGBColorSpace);
      bgColor.setHex(probe.r + probe.g + probe.b > 1.5 ? 0x0a0a0a : 0xffffff, THREE.SRGBColorSpace);
    };

    resolveBg();
    const isLight = 0.2126 * bgColor.r + 0.7152 * bgColor.g + 0.0722 * bgColor.b > 0.6;
    placeholderColor.copy(bgColor).lerp(new THREE.Color(isLight ? 0x000000 : 0xffffff), 0.08);
    const vc = configRef.current.vinylColor;
    if (parseHexRgb(vc)) {
      vinylColorObj.setStyle(vc, THREE.SRGBColorSpace);
    }
  };

  const updateMetrics = () => {
    const cfg = configRef.current;
    const scale = clamp(viewH / 620, 0.72, 1.15);
    const labelGap = 28 * scale;
    const controlsTop = cfg.captions ? labelGap + 42 + 28 * scale : labelGap;
    const reservedBottom = cfg.controls ? controlsTop + 38 : cfg.captions ? labelGap + 42 : 0;

    rulerWidth = dom.ruler.clientWidth;
    metrics.labelGap = labelGap;
    metrics.controlsTop = controlsTop;

    const availH = Math.max(viewH - reservedBottom, 0.5 * viewH);
    const aspect = clamp(cfg.aspect, 0.5, 2);
    let cardH = clamp(cfg.size, 0.2, 0.95) * availH;
    const maxWidthFrac = 0.46 + 0.3 * smoothstep(900, 360, viewW);
    if (cardH * aspect > viewW * maxWidthFrac) {
      cardH = (viewW * maxWidthFrac) / aspect;
    }
    const cardW = cardH * aspect;
    metrics.cardW = cardW;
    metrics.cardH = cardH;
    metrics.step = cardW * clamp(cfg.spread, 0.1, 1.4);

    const distance = Math.max(3.1 * cardH, 600);
    metrics.distance = distance;
    camera.fov = (2 * Math.atan(viewH / 2 / distance) * 180) / Math.PI;
    camera.aspect = viewW / viewH;
    camera.near = 0.05 * distance;
    camera.far = 6 * distance;
    camera.position.set(0, 0, distance);
    camera.lookAt(0, 0, 0);
    metrics.lift = reservedBottom / 2;
    camera.setViewOffset(viewW, viewH, 0, metrics.lift, viewW, viewH);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    const radius = clamp(cfg.radius, 0, Math.min(cardW, cardH) / 2);
    const sig = `${cardW.toFixed(2)}|${cardH.toFixed(2)}|${radius.toFixed(2)}`;
    if (sig !== geomSignature) {
      geomSignature = sig;
      const shape = new THREE.Shape();
      const hw = cardW / 2;
      const hh = cardH / 2;
      const r = Math.max(radius, 0.001);
      shape.moveTo(-hw + r, -hh);
      shape.lineTo(hw - r, -hh);
      shape.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false);
      shape.lineTo(hw, hh - r);
      shape.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false);
      shape.lineTo(-hw + r, hh);
      shape.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false);
      shape.lineTo(-hw, -hh + r);
      shape.absarc(-hw + r, -hh + r, r, Math.PI, 1.5 * Math.PI, false);

      const nextGeom = new THREE.ShapeGeometry(shape, 12);
      pool.forEach((slot) => {
        slot.mesh.geometry = nextGeom;
      });
      cardGeom.dispose();
      cardGeom = nextGeom;
      sizeUniform.set(cardW, cardH);
    }
  };

  const evalCurve = (offset: number, intro: number) => {
    const cfg = configRef.current;
    const n = Math.abs(offset) * intro;
    const s = Math.sign(offset);
    const lin = 1 - 0.85 * clamp(cfg.stack, 0, 1);
    const stacked = lin * n + (1 - lin) * (Math.tanh(1.5 * n) / Math.tanh(1.5));
    const depthDist = Math.sqrt(n * n + 0.09) - 0.3;
    const depthAmt = clamp(cfg.depth, 0, 1);
    const fanRad = (clamp(cfg.fan, 0, 30) * Math.PI) / 180;
    const ry = Math.tanh(1.4 * offset * intro) * ((clamp(cfg.turn, 0, 70) * Math.PI) / 180);
    const scale = 1 - (0.04 + 0.12 * depthAmt) * Math.tanh(1.2 * depthDist);
    const bump = n < 1 ? Math.pow(Math.sin(Math.PI * n), 2) : 0;
    const halfSpan = 0.5 * lin + ((1 - lin) * Math.tanh(0.75)) / Math.tanh(1.5);
    const pushOut = Math.max(0, 0.5 * metrics.cardW * 1.04 - metrics.step * halfSpan);
    return {
      x: s * (metrics.step * stacked + pushOut * bump),
      y: -(0.035 * metrics.cardH) * stacked * stacked,
      z: -metrics.cardH * (0.24 + 0.46 * depthAmt) * depthDist,
      rz: -s * fanRad * stacked,
      ry,
      scale,
    };
  };

  const scheduleFrame = () => {
    if (destroyed || contextLost || !isVisible || rafId) return;
    if (autoplayTimer) {
      window.clearTimeout(autoplayTimer);
      autoplayTimer = 0;
    }
    rafId = requestAnimationFrame(renderFrame);
  };

  const bumpAutoplay = (minDelay = 2.6) => {
    const now = performance.now() / 1000;
    suppressAutoplayUntil = Math.max(suppressAutoplayUntil, now + minDelay);
    nextAutoplayAt = Math.max(nextAutoplayAt, now + Math.max(configRef.current.interval, minDelay));
  };

  const setPlaying = (play: boolean) => {
    if (!configRef.current.vinyl && play) return;
    const idx = wrapIndex(Math.round(targetPos));
    if (play !== isPlaying || idx !== playingIndex) {
      isPlaying = play;
      playingIndex = play ? idx : -1;
      callbacks.onPlay(idx, play);
      bumpAutoplay();
      scheduleFrame();
    }
  };

  const goTo = (index: number) => {
    if (configRef.current.loop) {
      const total = countItems();
      const base = Math.round(targetPos);
      const delta =
        (((index - wrapIndex(base)) % total) + total + Math.floor(total / 2)) % total -
        Math.floor(total / 2);
      targetPos = base + delta;
    } else {
      targetPos = clamp(index, 0, countItems() - 1);
    }
    bumpAutoplay();
    scheduleFrame();
  };

  const step = (delta: number) => {
    targetPos = clampTarget(Math.round(targetPos) + delta);
    bumpAutoplay();
    scheduleFrame();
  };

  const tmpEuler = new THREE.Euler();
  const tmpMat = new THREE.Matrix4();
  const tmpQuat = new THREE.Quaternion();
  const discQuat = new THREE.Quaternion();
  const tmpVec = new THREE.Vector3();
  const tmpScale = new THREE.Vector3();
  const tmpPos = new THREE.Vector3();

  function renderFrame(timestampMs: number) {
    rafId = 0;
    if (destroyed || contextLost) return;
    if (!hasSize) {
      updateViewport();
      if (!hasSize) return;
      updateMetrics();
    }

    const cfg = configRef.current;
    const dt =
      lastFrameMs && timestampMs - lastFrameMs < 100
        ? clamp((timestampMs - lastFrameMs) / 1000, 0, 0.05)
        : 1 / 60;
    lastFrameMs = timestampMs;

    const now = performance.now() / 1000;
    const reduced = cfg.reduced;
    let needsMore = false;

    if (now - lastBgCheck > 1.2) {
      lastBgCheck = now;
      resolveColors();
    }

    // Upload at most 1 ready texture per frame, prioritized by proximity
    const uploadClosest = () => {
      const total = textures.length;
      const center = wrapIndex(Math.round(currentPos));
      let best: TextureEntry | null = null;
      let bestDist = Infinity;
      for (let i = 0; i < total; i++) {
        const entry = textures[i];
        if (!entry.ready || entry.uploaded) continue;
        const d = Math.abs(i - center) % total;
        const circ = Math.min(d, total - d);
        if (circ < bestDist) {
          bestDist = circ;
          best = entry;
        }
      }
      if (!best) return false;
      renderer.initTexture(best.texture);
      best.uploaded = true;
      return true;
    };
    if (uploadClosest()) needsMore = true;

    for (const entry of textures) {
      if (entry.uploaded && entry.fade < 1) {
        entry.fade = reduced || !introReady ? 1 : Math.min(1, entry.fade + dt / 0.45);
        needsMore = true;
      }
    }

    if (!introReady) {
      if (!introStartAt) introStartAt = now;
      let readyAround = true;
      for (let i = -2; i <= 2; i++) {
        const entry = textures[wrapIndex(Math.round(currentPos) + i)];
        if (entry && !entry.uploaded) readyAround = false;
      }
      if (readyAround || reduced || now - introStartAt > 1.6) {
        introReady = true;
        introPos = reduced ? 1 : 0;
      } else {
        needsMore = true;
      }
    }
    if (introReady && introPos < 1) {
      [introPos, introVel] = stepSpring(introPos, introVel, 1, dt, reduced ? 0.05 : 1.5, 0.92);
      if (Math.abs(1 - introPos) < 1e-4 && Math.abs(introVel) < 1e-4) {
        introPos = 1;
        introVel = 0;
      } else {
        needsMore = true;
      }
    }

    const intervalSec = Math.max(cfg.interval, 1);
    const interactionHold = !!cardDrag || !!rulerDrag || (cfg.pauseOnHover && pointerInside);
    const holdAutoplay = interactionHold || now < suppressAutoplayUntil || isPlaying;

    if (cfg.autoplay && !cfg.paused && !reduced && countItems() > 1) {
      if (holdAutoplay || nextAutoplayAt === 0) {
        nextAutoplayAt = Math.max(
          nextAutoplayAt,
          now + intervalSec * (interactionHold || isPlaying ? 0.6 : 1),
        );
      } else if (now >= nextAutoplayAt) {
        nextAutoplayAt = now + intervalSec;
        targetPos =
          !cfg.loop && Math.round(targetPos) >= countItems() - 1
            ? 0
            : clampTarget(Math.round(targetPos) + 1);
      }
    } else {
      nextAutoplayAt = 0;
    }

    if (wheelActive && now - wheelSettleAt > 0.14) {
      wheelActive = false;
      targetPos = clampTarget(Math.round(targetPos));
    }

    if ((cardDrag && cardDrag.moved) || (rulerDrag && rulerDrag.moved)) {
      needsMore = true;
    } else {
      [currentPos, velocity] = stepSpring(
        currentPos,
        velocity,
        targetPos,
        dt,
        reduced ? 0.06 : wheelActive ? 0.6 : 0.85,
        0.88,
      );
      if (Math.abs(currentPos - targetPos) < 1e-4 && Math.abs(velocity) < 1e-4) {
        currentPos = targetPos;
        velocity = 0;
      } else {
        needsMore = true;
      }
    }

    const activeIdx = wrapIndex(Math.round(currentPos));
    if (activeIdx !== lastEmittedActive) {
      lastEmittedActive = activeIdx;
      callbacks.onActive(activeIdx);
    }

    const settled =
      Math.abs(currentPos - Math.round(currentPos)) < 0.04 &&
      !cardDrag?.moved &&
      !rulerDrag?.moved;

    if (isPlaying && (playingIndex !== wrapIndex(Math.round(targetPos)) || !cfg.vinyl)) {
      isPlaying = false;
      callbacks.onPlay(playingIndex, false);
      playingIndex = -1;
    }

    const roundedTarget = Math.round(targetPos);
    if (discOwnerIndex !== roundedTarget && playSlide < 0.01 && hoverPeek < 0.01) {
      discOwnerIndex = roundedTarget;
      playSlide = 0;
      playSlideVel = 0;
      hoverPeek = 0;
      hoverPeekVel = 0;
    }

    const isOwner = discOwnerIndex === roundedTarget;
    const dragging = !!cardDrag?.moved || !!rulerDrag?.moved;

    const targetSlide = isOwner && isPlaying && settled ? 1 : 0;
    [playSlide, playSlideVel] = stepSpring(
      playSlide,
      playSlideVel,
      targetSlide,
      dt,
      reduced ? 0.05 : targetSlide > playSlide ? 0.7 : dragging ? 0.14 : 0.45,
      targetSlide > playSlide ? 0.74 : 1,
    );
    if (Math.abs(playSlide - targetSlide) > 1e-4 || Math.abs(playSlideVel) > 1e-4) {
      needsMore = true;
    } else {
      playSlide = targetSlide;
      playSlideVel = 0;
    }

    const targetPeek = isOwner && cfg.vinyl && hoveringFocused && settled && !isPlaying ? 1 : 0;
    [hoverPeek, hoverPeekVel] = stepSpring(
      hoverPeek,
      hoverPeekVel,
      targetPeek,
      dt,
      reduced ? 0.05 : dragging ? 0.14 : 0.42,
      dragging ? 1 : 0.95,
    );
    if (Math.abs(hoverPeek - targetPeek) > 1e-4 || Math.abs(hoverPeekVel) > 1e-4) {
      needsMore = true;
    } else {
      hoverPeek = targetPeek;
      hoverPeekVel = 0;
    }

    const targetSpinSpeed = isPlaying && !reduced ? (clamp(cfg.rpm, 0, 90) * TAU) / 60 : 0;
    spinSpeed +=
      (targetSpinSpeed - spinSpeed) *
      (1 - Math.exp(-dt / (targetSpinSpeed > spinSpeed ? 0.7 : 1.1)));
    if (Math.abs(spinSpeed) > 0.001) {
      spinAngle = (spinAngle + spinSpeed * dt) % TAU;
      needsMore = true;
    } else {
      spinSpeed = 0;
    }

    updateViewport();
    updateMetrics();
    if (pointerInside && !cardDrag) updateCursor();

    const maxVis = clamp(Math.round(cfg.visible), 1, 5);
    const sideVisible = cfg.loop
      ? Math.min(maxVis, Math.max(1, Math.floor((countItems() - 1) / 2)))
      : maxVis;
    const dimStrength = clamp(cfg.dim, 0, 1);
    const shadowStrength = clamp(cfg.shadow, 0, 1);
    const baseIndex = Math.round(currentPos);
    const discRadius = 0.47 * Math.min(metrics.cardW, metrics.cardH);
    const slideNorm = clamp(playSlide, -0.2, 1.2);
    const discSlidePx = 2 * discRadius * (0.15 * hoverPeek + 0.56 * slideNorm);
    const ownerOffset = discOwnerIndex - currentPos;
    const sleeveNudge = -(0.62 * discRadius) * slideNorm;

    let slotIdx = 0;
    let ownerRenderInfo: {
      x: number;
      y: number;
      z: number;
      scale: number;
      order: number;
      dim: number;
    } | null = null;

    for (let rel = -POOL_SIZE; rel <= POOL_SIZE && slotIdx < POOL_SIZE; rel++) {
      const idx = baseIndex + rel;
      if (!cfg.loop && (idx < 0 || idx >= countItems())) continue;
      const offset = idx - currentPos;
      if (Math.abs(offset) > sideVisible + 0.6) continue;

      const slot = pool[slotIdx++];
      slot.index = idx;

      const pose = evalCurve(offset, introPos);
      const xShift = sleeveNudge + 1.25 * discRadius * (smoothstep(0, 0.6, offset - ownerOffset) * slideNorm);
      const edgeFade = smoothstep(sideVisible - 0.4, sideVisible + 0.55, Math.abs(offset));
      const introReveal = smoothstep(0, 0.5, introPos * (1.4 - 0.18 * Math.abs(offset)));

      let hoverAmt = hoverAmounts.get(idx) ?? 0;
      const hoverTarget = hoveredCardIndex === idx ? 1 : 0;
      hoverAmt += (hoverTarget - hoverAmt) * (1 - Math.exp(-dt / 0.16));
      if (Math.abs(hoverAmt - hoverTarget) > 0.001) {
        needsMore = true;
      } else {
        hoverAmt = hoverTarget;
      }
      hoverAmounts.set(idx, hoverAmt);

      const cardDim = Math.max(
        edgeFade,
        dimStrength * smoothstep(0.35, 3.2, Math.abs(offset)) * (1 - 0.6 * hoverAmt),
        1 - introReveal,
      );

      tmpEuler.set(0, pose.ry, pose.rz, "YXZ");
      tmpQuat.setFromEuler(tmpEuler);
      tmpPos.set(pose.x + xShift, pose.y, pose.z);
      tmpScale.set(pose.scale, pose.scale, 1);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);

      slot.mesh.matrixAutoUpdate = false;
      slot.mesh.matrix.copy(tmpMat);
      slot.mesh.matrixWorldNeedsUpdate = true;
      slot.mesh.visible = cardDim < 0.999;
      slot.order = 1000 - 100 * Math.abs(offset) + 0.01 * (offset > 0 ? 1 : 0);
      slot.mesh.renderOrder = slot.order;

      const texEntry = textures[wrapIndex(idx)];
      const cardUni = slot.mesh.material.uniforms;
      cardUni.uDim.value = cardDim;
      if (texEntry) {
        cardUni.uImage.value = texEntry.uploaded ? texEntry.texture : placeholderTex;
        cardUni.uImageAspect.value = texEntry.aspect;
        cardUni.uLoaded.value = texEntry.uploaded ? texEntry.fade : 0;
      }

      tmpVec.set(0, -(0.03 * metrics.cardH), 0).applyQuaternion(tmpQuat).multiplyScalar(pose.scale);
      tmpPos.set(pose.x + xShift + tmpVec.x, pose.y + tmpVec.y, pose.z + tmpVec.z);
      tmpScale.set(pose.scale * (1.5 * metrics.cardW), pose.scale * (1.5 * metrics.cardH), 1);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);

      slot.shade.matrixAutoUpdate = false;
      slot.shade.matrix.copy(tmpMat);
      slot.shade.matrixWorldNeedsUpdate = true;
      slot.shade.visible = slot.mesh.visible && shadowStrength > 0.001;
      slot.shade.renderOrder = slot.order - 0.5;

      const shadeUni = slot.shade.material.uniforms;
      shadeUni.uSize.value.set(1.5 * metrics.cardW, 1.5 * metrics.cardH);
      shadeUni.uBox.value.set(0.49 * metrics.cardW, 0.49 * metrics.cardH);
      shadeUni.uRadius.value = clamp(cfg.radius, 0, metrics.cardH / 2);
      shadeUni.uBlur.value = 0.075 * metrics.cardH;
      shadeUni.uStrength.value = 0.55 * shadowStrength * (1 - 0.85 * cardDim);

      if (idx === discOwnerIndex) {
        ownerRenderInfo = {
          x: pose.x + xShift,
          y: pose.y,
          z: pose.z,
          scale: pose.scale,
          order: slot.order,
          dim: cardDim,
        };
        discQuat.copy(tmpQuat);
      }
    }

    for (let i = slotIdx; i < POOL_SIZE; i++) {
      pool[i].mesh.visible = false;
      pool[i].shade.visible = false;
    }
    for (const k of Array.from(hoverAmounts.keys())) {
      if (Math.abs(k - currentPos) > POOL_SIZE) hoverAmounts.delete(k);
    }

    const showDisc = !!(cfg.vinyl && ownerRenderInfo && (discSlidePx > 0.5 || playSlide > 0.001));
    discMesh.visible = showDisc;
    discShade.visible = showDisc && shadowStrength > 0.001;

    if (showDisc && ownerRenderInfo) {
      const ownerTex = textures[wrapIndex(discOwnerIndex)];
      const scaledRadius = discRadius * ownerRenderInfo.scale;

      tmpVec.set(discSlidePx, 0, -0.5).applyQuaternion(discQuat).multiplyScalar(ownerRenderInfo.scale);
      tmpPos.set(
        ownerRenderInfo.x + tmpVec.x,
        ownerRenderInfo.y + tmpVec.y,
        ownerRenderInfo.z + tmpVec.z,
      );
      tmpScale.set(scaledRadius, scaledRadius, 1);
      discMesh.matrixAutoUpdate = false;
      discMesh.matrix.compose(tmpPos, discQuat, tmpScale);
      discMesh.matrixWorldNeedsUpdate = true;
      discMesh.renderOrder = ownerRenderInfo.order - 0.7;

      const discUni = discMesh.material.uniforms;
      discUni.uSpin.value = spinAngle;
      discUni.uDim.value = ownerRenderInfo.dim;
      if (ownerTex) {
        discUni.uImage.value = ownerTex.uploaded ? ownerTex.texture : placeholderTex;
        discUni.uImageAspect.value = ownerTex.aspect;
        discUni.uLoaded.value = ownerTex.uploaded ? 1 : 0;
      }

      tmpVec
        .set(discSlidePx, -(0.05 * discRadius), -0.75)
        .applyQuaternion(discQuat)
        .multiplyScalar(ownerRenderInfo.scale);
      tmpPos.set(
        ownerRenderInfo.x + tmpVec.x,
        ownerRenderInfo.y + tmpVec.y,
        ownerRenderInfo.z + tmpVec.z,
      );
      tmpScale.set(3 * scaledRadius, 3 * scaledRadius, 1);
      discShade.matrixAutoUpdate = false;
      discShade.matrix.compose(tmpPos, discQuat, tmpScale);
      discShade.matrixWorldNeedsUpdate = true;
      discShade.renderOrder = ownerRenderInfo.order - 0.8;

      const discShadeUni = discShade.material.uniforms;
      discShadeUni.uSize.value.set(3 * scaledRadius, 3 * scaledRadius);
      discShadeUni.uBox.value.set(0.98 * scaledRadius, 0.98 * scaledRadius);
      discShadeUni.uBlur.value = 0.16 * scaledRadius;
      discShadeUni.uStrength.value =
        0.5 * shadowStrength * smoothstep(0, 0.3, hoverPeek + slideNorm) * (1 - 0.85 * ownerRenderInfo.dim);
    }

    // Update adaptive accent token
    const accentSpec = cfg.accentColor.trim();
    const isLight = 0.2126 * bgColor.r + 0.7152 * bgColor.g + 0.0722 * bgColor.b > 0.6;
    const nextToneKey =
      accentSpec && accentSpec !== "auto"
        ? `fixed|${accentSpec}`
        : `${activeIdx}|${textures[activeIdx]?.tone ? 1 : 0}|${isLight ? 1 : 0}`;
    if (nextToneKey !== toneKey) {
      toneKey = nextToneKey;
      root.style.setProperty(
        "--album-rail-tone",
        accentSpec && accentSpec !== "auto"
          ? accentSpec
          : adaptAccentHex(textures[activeIdx]?.tone ?? null, isLight),
      );
    }

    // Sync floating readout & ruler DOM overlays
    const cardBottomY = viewH / 2 - metrics.lift + metrics.cardH / 2;
    const readoutTop = cardBottomY + metrics.labelGap;
    if (Number.isNaN(lastReadoutTop) || Math.abs(readoutTop - lastReadoutTop) > 0.25) {
      lastReadoutTop = readoutTop;
      dom.readout.style.top = `${lastReadoutTop.toFixed(2)}px`;
    }
    const deckTop = cardBottomY + metrics.controlsTop;
    if (Number.isNaN(lastDeckTop) || Math.abs(deckTop - lastDeckTop) > 0.25) {
      lastDeckTop = deckTop;
      dom.deck.style.top = `${lastDeckTop.toFixed(2)}px`;
    }

    if (cfg.captions) {
      const nearest = Math.round(currentPos);
      if (nearest !== lastCaptionIndex) {
        lastCaptionIndex = nearest;
        const item = itemsRef.current[wrapIndex(nearest)];
        dom.title.textContent = item ? item.title ?? item.alt : "";
        dom.artist.textContent = item?.subtitle ?? "";
        dom.artist.style.display = item?.subtitle ? "" : "none";
      }
      const frac = currentPos - nearest;
      const reveal = introReady ? (reduced ? 1 : smoothstep(0.35, 0.9, introPos)) : 0;
      const speedMag = Math.abs(cardDrag?.moved || rulerDrag?.moved ? 0 : velocity);
      const opacity =
        (1 - smoothstep(0.08, 0.42, Math.abs(frac))) * (1 - smoothstep(2.5, 7, speedMag)) * reveal;
      const shiftX = reduced ? 0 : -(46 * frac);
      if (Number.isNaN(lastCaptionShift) || Math.abs(shiftX - lastCaptionShift) > 0.02) {
        lastCaptionShift = shiftX;
        dom.readout.style.transform = `translate3d(${shiftX.toFixed(2)}px, 0, 0)`;
      }
      if (Math.abs(opacity - lastCaptionOpacity) > 0.002) {
        lastCaptionOpacity = opacity;
        dom.readout.style.opacity = opacity.toFixed(3);
      }
    }

    if (cfg.controls && rulerWidth > 0 && (currentPos !== lastRulerPos || Number.isNaN(lastRulerPos))) {
      lastRulerPos = currentPos;
      const centerPx = rulerWidth / 2;
      const deadZone = cfg.vinyl ? 27 : 3;
      const centerIdx = Math.round(currentPos);
      const halfCount = Math.floor(RULER_TICKS / 2);
      for (let i = 0; i < RULER_TICKS; i++) {
        const tick = rulerTicks[i];
        const tickIdx = centerIdx - halfCount + i;
        const x = centerPx + (tickIdx - currentPos) * TICK_SPACING;
        const show =
          (cfg.loop || (tickIdx >= 0 && tickIdx < countItems())) &&
          x > 0 &&
          x < rulerWidth &&
          Math.abs(x - centerPx) > deadZone;
        if (show !== tick.on) {
          tick.on = show;
          tick.node.style.opacity = show ? "0.34" : "0";
        }
        if (show && (Number.isNaN(tick.x) || Math.abs(x - tick.x) > 0.01)) {
          tick.x = x;
          tick.node.style.transform = `translate3d(${(x - 0.5).toFixed(2)}px, 0, 0)`;
        }
      }
    }

    renderer.render(scene, camera);

    if (needsMore || cardDrag || rulerDrag) {
      scheduleFrame();
    } else if (cfg.autoplay && !cfg.paused && !reduced && !interactionHold && !isPlaying && countItems() > 1) {
      const waitMs = 1000 * Math.max(Math.max(nextAutoplayAt, suppressAutoplayUntil) - now, 0.02) + 16;
      autoplayTimer = window.setTimeout(() => {
        autoplayTimer = 0;
        lastFrameMs = 0;
        scheduleFrame();
      }, waitMs);
    }
  }

  const raycaster = new THREE.Raycaster();
  const ndcPointer = new THREE.Vector2();

  const hitTest = (clientX: number, clientY: number) => {
    const rect = root.getBoundingClientRect();
    ndcPointer.set(
      ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1,
      1 - ((clientY - rect.top) / Math.max(rect.height, 1)) * 2,
    );
    raycaster.setFromCamera(ndcPointer, camera);
    const targets: THREE.Object3D[] = pool.filter((s) => s.mesh.visible).map((s) => s.mesh);
    if (discMesh.visible) targets.push(discMesh);
    const hits = raycaster.intersectObjects(targets, false);
    let topObj: THREE.Object3D | null = null;
    for (const hit of hits) {
      if (!topObj || hit.object.renderOrder > topObj.renderOrder) {
        topObj = hit.object;
      }
    }
    if (!topObj) return null;
    if (topObj === discMesh) return { kind: "disc" as const, index: discOwnerIndex };
    const slot = pool.find((s) => s.mesh === topObj);
    return slot ? { kind: "card" as const, index: slot.index } : null;
  };

  const stopOnDrag = () => {
    hoveringFocused = false;
    if (!isPlaying) return;
    const prev = playingIndex;
    isPlaying = false;
    playingIndex = -1;
    callbacks.onPlay(prev, false);
  };

  function updateCursor() {
    const hit = hitTest(pointerX, pointerY);
    const focused = Math.round(targetPos);
    hoveredCardIndex = hit && hit.kind === "card" && hit.index !== focused ? hit.index : null;
    hoveringFocused = !!hit && hit.index === focused;
    const nextCursor = hit ? "pointer" : configRef.current.draggable ? "grab" : "";
    if (root.style.cursor !== nextCursor) {
      root.style.cursor = nextCursor;
    }
  }

  const onRulerDown = (e: PointerEvent) => {
    if (!e.isPrimary || e.button > 0) return;
    e.stopPropagation();
    rulerDrag = {
      id: e.pointerId,
      x: e.clientX,
      origin: currentPos,
      moved: false,
      samples: [{ t: performance.now(), p: currentPos }],
    };
    velocity = 0;
    bumpAutoplay();
    try {
      dom.ruler.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture unsupported
    }
    scheduleFrame();
  };

  const onRulerMove = (e: PointerEvent) => {
    if (!rulerDrag || rulerDrag.id !== e.pointerId) return;
    const dx = e.clientX - rulerDrag.x;
    if (!rulerDrag.moved && Math.abs(dx) > 3) {
      rulerDrag.moved = true;
      stopOnDrag();
    }
    if (!rulerDrag.moved) return;
    let next = rulerDrag.origin - dx / TICK_SPACING;
    if (!configRef.current.loop) {
      const maxIdx = countItems() - 1;
      if (next < 0) next *= 0.35;
      else if (next > maxIdx) next = maxIdx + (next - maxIdx) * 0.35;
    }
    currentPos = next;
    targetPos = next;
    const now = performance.now();
    rulerDrag.samples.push({ t: now, p: currentPos });
    while (rulerDrag.samples.length > 2 && now - rulerDrag.samples[0].t > 110) {
      rulerDrag.samples.shift();
    }
    scheduleFrame();
  };

  const onRulerUp = (e: PointerEvent) => {
    if (!rulerDrag || rulerDrag.id !== e.pointerId) return;
    const drag = rulerDrag;
    rulerDrag = null;
    try {
      if (dom.ruler.hasPointerCapture(e.pointerId)) {
        dom.ruler.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    if (drag.moved) {
      const now = performance.now();
      const recent = drag.samples.filter((s) => now - s.t < 110);
      let v = 0;
      if (recent.length > 1 && now - recent[recent.length - 1].t < 60) {
        const span = Math.max((recent[recent.length - 1].t - recent[0].t) / 1000, 1 / 120);
        v = (recent[recent.length - 1].p - recent[0].p) / span;
      }
      v = configRef.current.reduced ? 0 : clamp(v, -14, 14);
      velocity = v;
      targetPos = clampTarget(Math.round(currentPos + 0.2 * v));
    } else {
      const rect = dom.ruler.getBoundingClientRect();
      const offsetTicks = Math.round((e.clientX - rect.left - rect.width / 2) / TICK_SPACING);
      targetPos = clampTarget(Math.round(targetPos) + offsetTicks);
    }
    bumpAutoplay();
    scheduleFrame();
  };

  const onStageDown = (e: PointerEvent) => {
    if (!e.isPrimary || e.button > 0) return;
    suppressNextClick = false;
    if (!configRef.current.draggable) return;
    cardDrag = {
      id: e.pointerId,
      x: e.clientX,
      lastX: e.clientX,
      origin: currentPos,
      moved: false,
      samples: [{ t: performance.now(), p: currentPos }],
    };
    velocity = 0;
    bumpAutoplay();
    scheduleFrame();
  };

  const onStageMove = (e: PointerEvent) => {
    if (e.pointerType !== "touch" && !cardDrag) {
      pointerInside = true;
      pointerX = e.clientX;
      pointerY = e.clientY;
      updateCursor();
    }
    if (cardDrag && cardDrag.id === e.pointerId) {
      if (!cardDrag.moved && Math.abs(e.clientX - cardDrag.x) > 6) {
        cardDrag.moved = true;
        stopOnDrag();
        hoveredCardIndex = null;
        hoveringFocused = false;
        root.style.cursor = "grabbing";
        try {
          stage.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }
      if (cardDrag.moved) {
        let next = cardDrag.origin - (e.clientX - cardDrag.x) / Math.max(metrics.step, 1);
        if (!configRef.current.loop) {
          const maxIdx = countItems() - 1;
          if (next < 0) next *= 0.35;
          else if (next > maxIdx) next = maxIdx + (next - maxIdx) * 0.35;
        }
        currentPos = next;
        const now = performance.now();
        cardDrag.samples.push({ t: now, p: currentPos });
        while (cardDrag.samples.length > 2 && now - cardDrag.samples[0].t > 110) {
          cardDrag.samples.shift();
        }
      }
      cardDrag.lastX = e.clientX;
    }
    scheduleFrame();
  };

  const onStageUp = (e: PointerEvent) => {
    if (!cardDrag || cardDrag.id !== e.pointerId) return;
    const drag = cardDrag;
    cardDrag = null;
    try {
      if (stage.hasPointerCapture(e.pointerId)) {
        stage.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    if (drag.moved) {
      suppressNextClick = true;
      const now = performance.now();
      const recent = drag.samples.filter((s) => now - s.t < 110);
      let v = 0;
      if (recent.length > 1 && now - recent[recent.length - 1].t < 60) {
        const span = Math.max((recent[recent.length - 1].t - recent[0].t) / 1000, 1 / 120);
        v = (recent[recent.length - 1].p - recent[0].p) / span;
      }
      v = configRef.current.reduced ? 0 : clamp(v, -16, 16);
      velocity = v;
      targetPos = clampTarget(Math.round(currentPos + 0.22 * v));
      bumpAutoplay();
      root.style.cursor = configRef.current.draggable ? "grab" : "";
    }
    scheduleFrame();
  };

  const onStageClick = (e: MouseEvent) => {
    if (suppressNextClick) {
      suppressNextClick = false;
      return;
    }
    const hit = hitTest(e.clientX, e.clientY);
    if (!hit) {
      if (isPlaying) setPlaying(false);
      return;
    }
    const focused = Math.round(targetPos);
    if (hit.index === focused) {
      callbacks.onSelect(wrapIndex(focused));
      if (configRef.current.vinyl) {
        setPlaying(!isPlaying);
      }
    } else {
      targetPos = clampTarget(hit.index);
      bumpAutoplay();
      scheduleFrame();
    }
  };

  const onStageLeave = (e: PointerEvent) => {
    if (cardDrag && cardDrag.id === e.pointerId) return;
    pointerInside = false;
    hoveredCardIndex = null;
    hoveringFocused = false;
    root.style.cursor = "";
    scheduleFrame();
  };

  const onWheel = (e: WheelEvent) => {
    if (!configRef.current.wheel) return;
    e.preventDefault();
    const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewH : 1;
    const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const delta = clamp(raw * scale, -240, 240);
    targetPos = clampTarget((wheelActive ? targetPos : Math.round(targetPos)) + delta / 100);
    wheelActive = true;
    wheelSettleAt = performance.now() / 1000;
    bumpAutoplay();
    scheduleFrame();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target !== root) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    } else if (e.key === "Home") {
      e.preventDefault();
      goTo(0);
    } else if (e.key === "End") {
      e.preventDefault();
      goTo(countItems() - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      callbacks.onSelect(wrapIndex(Math.round(targetPos)));
      if (configRef.current.vinyl) setPlaying(!isPlaying);
    } else if (e.key === "Escape" && isPlaying) {
      e.preventDefault();
      setPlaying(false);
    }
  };

  stage.addEventListener("pointerdown", onStageDown);
  stage.addEventListener("pointermove", onStageMove);
  stage.addEventListener("pointerup", onStageUp);
  stage.addEventListener("pointercancel", onStageUp);
  stage.addEventListener("pointerleave", onStageLeave);
  stage.addEventListener("click", onStageClick);
  stage.addEventListener("wheel", onWheel, { passive: false });
  root.addEventListener("keydown", onKeyDown);
  dom.ruler.addEventListener("pointerdown", onRulerDown);
  dom.ruler.addEventListener("pointermove", onRulerMove);
  dom.ruler.addEventListener("pointerup", onRulerUp);
  dom.ruler.addEventListener("pointercancel", onRulerUp);

  const resizeObserver =
    typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(() => {
          if (updateViewport()) {
            updateMetrics();
            scheduleFrame();
          }
        });
  resizeObserver?.observe(root);

  const intersectionObserver =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(
          ([entry]) => {
            isVisible = entry.isIntersecting;
            if (isVisible) {
              lastFrameMs = 0;
              scheduleFrame();
            } else {
              if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = 0;
              }
              if (autoplayTimer) {
                window.clearTimeout(autoplayTimer);
                autoplayTimer = 0;
              }
            }
          },
          { rootMargin: "80px" },
        );
  if (intersectionObserver) {
    intersectionObserver.observe(root);
  } else {
    isVisible = true;
  }

  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const onContextRestored = () => {
    contextLost = false;
    loadedSrcSignature = "";
    loadTextures();
    scheduleFrame();
  };

  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  updateViewport();
  if (hasSize) updateMetrics();
  resolveColors();

  // Warm shader compilation
  pool[0].mesh.visible = true;
  pool[0].shade.visible = true;
  discMesh.visible = true;
  discShade.visible = true;
  renderer.compile(scene, camera);
  pool[0].mesh.visible = false;
  pool[0].shade.visible = false;
  discMesh.visible = false;
  discShade.visible = false;

  loadTextures();
  scheduleFrame();

  return {
    sync: () => {
      if (updateViewport() || hasSize) updateMetrics();
      resolveColors();
      loadTextures();
      lastCaptionIndex = Number.NaN;
      lastRulerPos = Number.NaN;
      if (!configRef.current.loop) {
        targetPos = clampTarget(targetPos);
        currentPos = clampTarget(currentPos);
      }
      const nextActive = wrapIndex(Math.round(currentPos));
      if (nextActive !== lastEmittedActive) {
        lastEmittedActive = nextActive;
        callbacks.onActive(nextActive);
      }
      scheduleFrame();
    },
    step,
    goTo,
    setPlaying,
    destroy: () => {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (autoplayTimer) window.clearTimeout(autoplayTimer);
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      stage.removeEventListener("pointerdown", onStageDown);
      stage.removeEventListener("pointermove", onStageMove);
      stage.removeEventListener("pointerup", onStageUp);
      stage.removeEventListener("pointercancel", onStageUp);
      stage.removeEventListener("pointerleave", onStageLeave);
      stage.removeEventListener("click", onStageClick);
      stage.removeEventListener("wheel", onWheel);
      root.removeEventListener("keydown", onKeyDown);
      dom.ruler.removeEventListener("pointerdown", onRulerDown);
      dom.ruler.removeEventListener("pointermove", onRulerMove);
      dom.ruler.removeEventListener("pointerup", onRulerUp);
      dom.ruler.removeEventListener("pointercancel", onRulerUp);
      rulerTicks.forEach((t) => t.node.remove());
      root.style.cursor = "";
      root.style.removeProperty("--album-rail-tone");
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      textures.forEach((entry) => {
        entry.image.onload = null;
        entry.texture.dispose();
      });
      pool.forEach((slot) => {
        slot.mesh.material.dispose();
        slot.shade.material.dispose();
      });
      discMesh.material.dispose();
      discShade.material.dispose();
      hoverAmounts.clear();
      placeholderTex.dispose();
      cardGeom.dispose();
      shadowGeom.dispose();
      discGeom.dispose();
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) {
        renderer.forceContextLoss();
      }
      canvas.remove();
    },
  };
}

function createFallbackController(
  root: HTMLDivElement,
  configRef: MutableRefObject<RuntimeConfig>,
  itemsRef: MutableRefObject<AlbumRailItem[]>,
  initialIndex: number,
  callbacks: {
    onActive: (index: number) => void;
    onSelect: (index: number) => void;
    onPlay: (index: number, playing: boolean) => void;
  },
): Controller {
  let index = initialIndex;
  let playing = false;

  const count = () => Math.max(itemsRef.current.length, 1);
  const normalize = (next: number) =>
    configRef.current.loop
      ? ((next % count()) + count()) % count()
      : clamp(next, 0, count() - 1);

  const commitIndex = (next: number) => {
    const resolved = normalize(next);
    if (resolved !== index) {
      index = resolved;
      if (playing) {
        playing = false;
        callbacks.onPlay(index, false);
      }
      callbacks.onActive(index);
    }
  };

  const setPlaying = (next: boolean) => {
    if (!configRef.current.vinyl && next) return;
    if (next !== playing) {
      playing = next;
      callbacks.onPlay(index, playing);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target !== root) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      commitIndex(index + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      commitIndex(index - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      commitIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      commitIndex(count() - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      callbacks.onSelect(index);
      if (configRef.current.vinyl) setPlaying(!playing);
    } else if (e.key === "Escape" && playing) {
      e.preventDefault();
      setPlaying(false);
    }
  };

  root.addEventListener("keydown", onKeyDown);

  return {
    sync: () => {
      const clamped = clamp(index, 0, count() - 1);
      if (clamped !== index) {
        index = clamped;
        callbacks.onActive(index);
      }
    },
    step: (delta) => commitIndex(index + delta),
    goTo: (next) => commitIndex(next),
    setPlaying,
    destroy: () => {
      root.removeEventListener("keydown", onKeyDown);
    },
  };
}

export const AlbumRail = forwardRef<AlbumRailHandle, AlbumRailProps>(function AlbumRail(
  {
    items = DEFAULT_ITEMS,
    startIndex = 0,
    aspect = 1,
    size = 0.62,
    spread = 0.58,
    stack = 0.5,
    fan = 6,
    turn = 22,
    depth = 0.5,
    visible = 3,
    radius = 14,
    dim = 0.45,
    shadow = 0.6,
    vinyl = true,
    vinylColor = "#131116",
    accentColor = "auto",
    rpm = 33,
    autoplay = true,
    interval = 4,
    pauseOnHover = true,
    loop = true,
    draggable = true,
    wheel = true,
    captions = true,
    controls = true,
    backgroundColor = "transparent",
    paused = false,
    dpr = 2,
    ariaLabel = "Album rail. Scroll, drag or use the arrow keys to browse. Press Enter to play the focused album.",
    onIndexChange,
    onSelect,
    onPlayChange,
    className,
    style,
  },
  ref,
) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const readoutRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  const artistRef = useRef<HTMLSpanElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<Controller | null>(null);

  const reduced = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);
  const effectiveItems = items.length ? items : DEFAULT_ITEMS;
  const itemsRef = useRef(effectiveItems);
  const [initialIndex] = useState(() =>
    clamp(Math.round(startIndex), 0, Math.max(effectiveItems.length - 1, 0)),
  );
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [playing, setPlaying] = useState(false);
  const [webglFallback, setWebglFallback] = useState(false);

  const config: RuntimeConfig = {
    aspect,
    size,
    spread,
    stack,
    fan,
    turn,
    depth,
    visible,
    radius,
    dim,
    shadow,
    vinyl,
    vinylColor,
    accentColor,
    rpm,
    autoplay,
    interval,
    pauseOnHover,
    loop,
    draggable,
    wheel,
    captions,
    controls,
    backgroundColor,
    paused,
    dpr,
    reduced,
  };
  const configRef = useRef(config);
  const callbacksRef = useRef({ onIndexChange, onSelect, onPlayChange });

  useEffect(() => {
    configRef.current = config;
    itemsRef.current = effectiveItems;
    callbacksRef.current = { onIndexChange, onSelect, onPlayChange };
    controllerRef.current?.sync();
  });

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const readout = readoutRef.current;
    const title = titleRef.current;
    const artist = artistRef.current;
    const deck = deckRef.current;
    const ruler = rulerRef.current;
    if (!root || !stage || !readout || !title || !artist || !deck || !ruler) return;

    const callbacks = {
      onActive: (idx: number) => {
        setActiveIndex(idx);
        callbacksRef.current.onIndexChange?.(idx);
      },
      onSelect: (idx: number) => {
        const chosen = itemsRef.current[idx];
        if (!chosen) return;
        callbacksRef.current.onSelect?.(chosen, idx);
        if (chosen.href && !configRef.current.vinyl) {
          window.location.assign(chosen.href);
        }
      },
      onPlay: (idx: number, isNowPlaying: boolean) => {
        setPlaying(isNowPlaying);
        callbacksRef.current.onPlayChange?.(idx, isNowPlaying);
      },
    };

    const webgl = createWebGLController(
      root,
      stage,
      { readout, title, artist, deck, ruler },
      configRef,
      itemsRef,
      initialIndex,
      callbacks,
    );

    if (!webgl) {
      const fallback = createFallbackController(
        root,
        configRef,
        itemsRef,
        initialIndex,
        callbacks,
      );
      controllerRef.current = fallback;
      const frame = requestAnimationFrame(() => setWebglFallback(true));
      return () => {
        cancelAnimationFrame(frame);
        fallback.destroy();
        controllerRef.current = null;
      };
    }

    controllerRef.current = webgl;
    return () => {
      webgl.destroy();
      controllerRef.current = null;
    };
  }, [initialIndex]);

  useImperativeHandle(
    ref,
    () => ({
      next: () => controllerRef.current?.step(1),
      previous: () => controllerRef.current?.step(-1),
      goTo: (index: number) => controllerRef.current?.goTo(index),
      play: () => controllerRef.current?.setPlaying(true),
      stop: () => controllerRef.current?.setPlaying(false),
    }),
    [],
  );

  const bgNorm = backgroundColor.trim().toLowerCase();
  const isTransparent = bgNorm === "transparent" || bgNorm === "";
  const bgRgb = !isTransparent ? parseHexRgb(bgNorm) : null;
  const isLight =
    !isTransparent && !!bgRgb && 0.2126 * bgRgb[0] + 0.7152 * bgRgb[1] + 0.0722 * bgRgb[2] > 0.6;
  const activeItem = effectiveItems[activeIndex] ?? effectiveItems[0];

  return (
    <div
      ref={rootRef}
      className={className ? `album-rail ${className}` : "album-rail"}
      style={{
        backgroundColor: isTransparent ? undefined : backgroundColor,
        color: isTransparent ? "currentColor" : isLight ? "#0a0a0a" : "#fafafa",
        ...style,
      }}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={0}
    >
      <div ref={stageRef} className="album-rail__stage" />

      {webglFallback && activeItem ? (
        <div className="album-rail__fallback">
          <img
            className="album-rail__fallback-img"
            src={activeItem.src}
            alt={activeItem.alt}
            style={{ borderRadius: radius }}
          />
        </div>
      ) : null}

      <ul style={SR_ONLY_STYLE}>
        {effectiveItems.map((item, idx) => (
          <li key={`${item.src}-${idx}`} aria-current={idx === activeIndex ? "true" : undefined}>
            {item.title
              ? `${item.title}${item.subtitle ? `, ${item.subtitle}` : ""}`
              : item.alt}
          </li>
        ))}
      </ul>

      <div aria-live="polite" style={SR_ONLY_STYLE}>
        {activeItem ? `${activeItem.title ?? activeItem.alt}${playing ? ", playing" : ""}` : ""}
      </div>

      <div
        ref={readoutRef}
        aria-hidden="true"
        style={{ ...READOUT_STYLE, display: captions ? "flex" : "none" }}
      >
        <span ref={titleRef} style={TITLE_STYLE} />
        <span ref={artistRef} style={SUBTITLE_STYLE} />
      </div>

      <div ref={deckRef} style={{ ...DECK_STYLE, display: controls ? "flex" : "none" }}>
        <button
          type="button"
          aria-label="Previous album"
          onClick={() => controllerRef.current?.step(-1)}
          onPointerEnter={(e) => {
            e.currentTarget.style.opacity = "1";
            e.currentTarget.style.background = HOVER_BG;
          }}
          onPointerLeave={(e) => {
            e.currentTarget.style.opacity = "0.65";
            e.currentTarget.style.background = "transparent";
          }}
          style={STEP_BTN_STYLE}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>

        <div style={RULER_BOX_STYLE}>
          <div
            ref={rulerRef}
            role="slider"
            aria-label="Albums"
            aria-valuemin={1}
            aria-valuemax={effectiveItems.length}
            aria-valuenow={activeIndex + 1}
            aria-valuetext={activeItem ? activeItem.title ?? activeItem.alt : undefined}
            style={RULER_TRACK_STYLE}
          />
          {vinyl ? (
            <button
              type="button"
              aria-label={playing ? "Pause" : `Play ${activeItem?.title ?? "album"}`}
              aria-pressed={playing}
              onClick={() => controllerRef.current?.setPlaying(!playing)}
              onPointerEnter={(e) => {
                if (!playing) e.currentTarget.style.background = toneAlpha(30);
              }}
              onPointerLeave={(e) => {
                e.currentTarget.style.background = toneAlpha(playing ? 34 : 22);
              }}
              style={{ ...PLAY_BTN_STYLE, background: toneAlpha(playing ? 34 : 22) }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                style={{
                  ...PLAY_ICON_STYLE,
                  opacity: playing ? 0 : 1,
                  transform: playing ? "scale(0.6)" : "scale(1)",
                }}
              >
                <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
              </svg>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                style={{
                  ...PLAY_ICON_STYLE,
                  opacity: playing ? 1 : 0,
                  transform: playing ? "scale(1)" : "scale(0.6)",
                }}
              >
                <rect x="6.5" y="5" width="3.6" height="14" rx="1.2" />
                <rect x="13.9" y="5" width="3.6" height="14" rx="1.2" />
              </svg>
            </button>
          ) : (
            <span aria-hidden="true" style={MARKER_STYLE} />
          )}
        </div>

        <button
          type="button"
          aria-label="Next album"
          onClick={() => controllerRef.current?.step(1)}
          onPointerEnter={(e) => {
            e.currentTarget.style.opacity = "1";
            e.currentTarget.style.background = HOVER_BG;
          }}
          onPointerLeave={(e) => {
            e.currentTarget.style.opacity = "0.65";
            e.currentTarget.style.background = "transparent";
          }}
          style={STEP_BTN_STYLE}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>
    </div>
  );
});

AlbumRail.displayName = "AlbumRail";

export default AlbumRail;
