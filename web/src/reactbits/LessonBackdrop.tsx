/*
 * LessonBackdrop — Lightweight React Bits-inspired WebGL2 ambient shader backgrounds.
 * Renders a distinct, low-overhead procedural atmosphere for each of the 12 philosophy lessons.
 */
import { type CSSProperties, useEffect, useRef, useState } from "react";

import "./LessonBackdrop.css";

export interface LessonTheme {
  readonly id: string;
  readonly mode: number;
  readonly base: string;
  readonly primary: [number, number, number];
  readonly secondary: [number, number, number];
  readonly glowCss: string;
  readonly secondaryCss: string;
}

const PIXEL_BUDGET = 7.2e5;

export const LESSON_THEMES: Readonly<Record<string, LessonTheme>> = {
  "ship-of-theseus": {
    id: "aegean-currents",
    mode: 0,
    base: "#131720",
    primary: [0.949, 0.761, 0.42],
    secondary: [0.29, 0.54, 0.72],
    glowCss: "rgb(242 194 107 / 0.16)",
    secondaryCss: "rgb(74 138 184 / 0.18)",
  },
  "stoic-control": {
    id: "citadel-rings",
    mode: 1,
    base: "#1c120d",
    primary: [0.949, 0.761, 0.42],
    secondary: [0.651, 0.227, 0.169],
    glowCss: "rgb(242 194 107 / 0.16)",
    secondaryCss: "rgb(166 58 43 / 0.2)",
  },
  "karma-and-duty": {
    id: "monsoon-threads",
    mode: 2,
    base: "#141811",
    primary: [0.91, 0.74, 0.36],
    secondary: [0.35, 0.56, 0.35],
    glowCss: "rgb(232 189 92 / 0.15)",
    secondaryCss: "rgb(89 143 89 / 0.18)",
  },
  "platos-cave": {
    id: "cavern-beams",
    mode: 3,
    base: "#190f0a",
    primary: [0.96, 0.68, 0.28],
    secondary: [0.58, 0.2, 0.13],
    glowCss: "rgb(245 173 71 / 0.18)",
    secondaryCss: "rgb(148 51 33 / 0.2)",
  },
  "golden-mean": {
    id: "harmonic-balance",
    mode: 4,
    base: "#1d130e",
    primary: [0.949, 0.761, 0.42],
    secondary: [0.74, 0.31, 0.21],
    glowCss: "rgb(242 194 107 / 0.16)",
    secondaryCss: "rgb(189 79 54 / 0.18)",
  },
  "middle-way": {
    id: "resonant-strings",
    mode: 5,
    base: "#1b130c",
    primary: [0.965, 0.79, 0.43],
    secondary: [0.78, 0.41, 0.19],
    glowCss: "rgb(246 201 110 / 0.17)",
    secondaryCss: "rgb(199 105 48 / 0.18)",
  },
  "rope-and-snake": {
    id: "twilight-lantern",
    mode: 6,
    base: "#12131f",
    primary: [0.97, 0.81, 0.47],
    secondary: [0.34, 0.4, 0.65],
    glowCss: "rgb(247 207 120 / 0.18)",
    secondaryCss: "rgb(87 102 166 / 0.18)",
  },
  "wu-wei": {
    id: "river-silk",
    mode: 7,
    base: "#0f1816",
    primary: [0.85, 0.75, 0.45],
    secondary: [0.24, 0.51, 0.44],
    glowCss: "rgb(217 191 115 / 0.15)",
    secondaryCss: "rgb(61 130 112 / 0.2)",
  },
  "ubuntu-bond": {
    id: "shared-hearth",
    mode: 8,
    base: "#1e110d",
    primary: [0.96, 0.72, 0.35],
    secondary: [0.8, 0.3, 0.2],
    glowCss: "rgb(245 184 89 / 0.18)",
    secondaryCss: "rgb(204 77 51 / 0.2)",
  },
  "universal-rule": {
    id: "prismatic-lattice",
    mode: 9,
    base: "#141620",
    primary: [0.949, 0.761, 0.42],
    secondary: [0.49, 0.58, 0.74],
    glowCss: "rgb(242 194 107 / 0.16)",
    secondaryCss: "rgb(125 148 189 / 0.18)",
  },
  "greatest-good": {
    id: "kinetic-streams",
    mode: 10,
    base: "#1a1110",
    primary: [0.955, 0.75, 0.39],
    secondary: [0.78, 0.29, 0.2],
    glowCss: "rgb(244 191 99 / 0.17)",
    secondaryCss: "rgb(199 74 51 / 0.19)",
  },
  "existential-choice": {
    id: "alpine-dawn",
    mode: 11,
    base: "#10121c",
    primary: [0.957, 0.765, 0.416],
    secondary: [0.57, 0.27, 0.25],
    glowCss: "rgb(244 195 106 / 0.17)",
    secondaryCss: "rgb(145 69 64 / 0.2)",
  },
  "socrates-question": {
    id: "agora-lantern",
    mode: 12,
    base: "#1b130c",
    primary: [0.96, 0.78, 0.42],
    secondary: [0.68, 0.34, 0.2],
    glowCss: "rgb(245 199 107 / 0.18)",
    secondaryCss: "rgb(173 87 51 / 0.2)",
  },
  "confucius-ritual": {
    id: "courtyard-resonance",
    mode: 13,
    base: "#17140f",
    primary: [0.93, 0.76, 0.39],
    secondary: [0.44, 0.62, 0.48],
    glowCss: "rgb(237 194 99 / 0.17)",
    secondaryCss: "rgb(112 158 122 / 0.18)",
  },
  "buddha-impermanence": {
    id: "lotus-stream",
    mode: 14,
    base: "#12161d",
    primary: [0.96, 0.77, 0.44],
    secondary: [0.4, 0.56, 0.72],
    glowCss: "rgb(245 196 112 / 0.17)",
    secondaryCss: "rgb(102 143 184 / 0.19)",
  },
  "shankara-nonduality": {
    id: "undivided-sea",
    mode: 15,
    base: "#111720",
    primary: [0.95, 0.79, 0.45],
    secondary: [0.27, 0.55, 0.68],
    glowCss: "rgb(242 201 115 / 0.18)",
    secondaryCss: "rgb(69 140 173 / 0.2)",
  },
  "descartes-doubt": {
    id: "cogito-prism",
    mode: 16,
    base: "#14131d",
    primary: [0.97, 0.82, 0.48],
    secondary: [0.48, 0.52, 0.78],
    glowCss: "rgb(247 209 122 / 0.18)",
    secondaryCss: "rgb(122 133 199 / 0.18)",
  },
  "simone-de-beauvoir": {
    id: "shared-spotlights",
    mode: 17,
    base: "#1c1112",
    primary: [0.96, 0.74, 0.4],
    secondary: [0.76, 0.32, 0.36],
    glowCss: "rgb(245 189 102 / 0.17)",
    secondaryCss: "rgb(194 82 92 / 0.2)",
  },
  "atheism-naturalism": {
    id: "obsidian-cosmos",
    mode: 18,
    base: "#0f141e",
    primary: [0.94, 0.78, 0.46],
    secondary: [0.28, 0.56, 0.82],
    glowCss: "rgb(240 199 117 / 0.16)",
    secondaryCss: "rgb(71 143 209 / 0.2)",
  },
  "theism-sacred-order": {
    id: "sanctuary-radiance",
    mode: 19,
    base: "#1b140d",
    primary: [0.98, 0.84, 0.49],
    secondary: [0.72, 0.38, 0.2],
    glowCss: "rgb(250 214 125 / 0.2)",
    secondaryCss: "rgb(184 97 51 / 0.19)",
  },
  "nietzsche-overcoming": {
    id: "zarathustra-dawn",
    mode: 20,
    base: "#191014",
    primary: [0.97, 0.71, 0.34],
    secondary: [0.74, 0.24, 0.34],
    glowCss: "rgb(247 181 87 / 0.18)",
    secondaryCss: "rgb(189 61 87 / 0.2)",
  },
  "locke-social-contract": {
    id: "civic-rotunda",
    mode: 21,
    base: "#13171d",
    primary: [0.949, 0.761, 0.42],
    secondary: [0.38, 0.58, 0.66],
    glowCss: "rgb(242 194 107 / 0.16)",
    secondaryCss: "rgb(97 148 168 / 0.19)",
  },
  "hume-cause-and-habit": {
    id: "induction-arcs",
    mode: 22,
    base: "#111814",
    primary: [0.95, 0.78, 0.44],
    secondary: [0.3, 0.58, 0.45],
    glowCss: "rgb(242 199 112 / 0.17)",
    secondaryCss: "rgb(77 148 115 / 0.19)",
  },
  "diogenes-cynicism": {
    id: "noonday-courtyard",
    mode: 23,
    base: "#1d140c",
    primary: [0.98, 0.83, 0.46],
    secondary: [0.68, 0.34, 0.19],
    glowCss: "rgb(250 212 117 / 0.19)",
    secondaryCss: "rgb(173 87 48 / 0.18)",
  },
  "epicurus-garden": {
    id: "olive-breeze",
    mode: 24,
    base: "#121810",
    primary: [0.91, 0.78, 0.44],
    secondary: [0.39, 0.56, 0.34],
    glowCss: "rgb(232 199 112 / 0.16)",
    secondaryCss: "rgb(99 143 87 / 0.19)",
  },
  "skepticism-epoche": {
    id: "still-scales",
    mode: 25,
    base: "#15141c",
    primary: [0.94, 0.79, 0.49],
    secondary: [0.46, 0.48, 0.68],
    glowCss: "rgb(240 201 125 / 0.17)",
    secondaryCss: "rgb(117 122 173 / 0.18)",
  },
  "agnosticism-humility": {
    id: "cloud-horizon",
    mode: 26,
    base: "#12171e",
    primary: [0.92, 0.79, 0.5],
    secondary: [0.4, 0.56, 0.72],
    glowCss: "rgb(235 201 128 / 0.16)",
    secondaryCss: "rgb(102 143 184 / 0.19)",
  },
  "secular-humanism": {
    id: "warm-commons",
    mode: 27,
    base: "#1b130e",
    primary: [0.96, 0.76, 0.42],
    secondary: [0.76, 0.34, 0.24],
    glowCss: "rgb(245 194 107 / 0.18)",
    secondaryCss: "rgb(194 87 61 / 0.19)",
  },
  "pantheism-nature": {
    id: "living-sap",
    mode: 28,
    base: "#101914",
    primary: [0.92, 0.8, 0.44],
    secondary: [0.28, 0.58, 0.42],
    glowCss: "rgb(235 204 112 / 0.17)",
    secondaryCss: "rgb(71 148 107 / 0.2)",
  },
  "charvaka-empiricism": {
    id: "hearth-pottery",
    mode: 29,
    base: "#1d120c",
    primary: [0.98, 0.72, 0.32],
    secondary: [0.74, 0.28, 0.18],
    glowCss: "rgb(250 184 82 / 0.18)",
    secondaryCss: "rgb(189 71 46 / 0.2)",
  },
  "deism-clockwork": {
    id: "orrery-vault",
    mode: 30,
    base: "#11161f",
    primary: [0.96, 0.8, 0.44],
    secondary: [0.35, 0.52, 0.74],
    glowCss: "rgb(245 204 112 / 0.17)",
    secondaryCss: "rgb(89 133 189 / 0.19)",
  },
  "pragmatism-action": {
    id: "anvil-timber",
    mode: 31,
    base: "#19130f",
    primary: [0.94, 0.75, 0.41],
    secondary: [0.62, 0.38, 0.23],
    glowCss: "rgb(240 191 105 / 0.17)",
    secondaryCss: "rgb(158 97 59 / 0.19)",
  },
  "rationalism-geometry": {
    id: "euclid-vault",
    mode: 32,
    base: "#12151e",
    primary: [0.95, 0.82, 0.52],
    secondary: [0.38, 0.46, 0.72],
    glowCss: "rgb(242 209 133 / 0.17)",
    secondaryCss: "rgb(97 117 184 / 0.19)",
  },
  "phenomenology-lived": {
    id: "morning-steam",
    mode: 33,
    base: "#191410",
    primary: [0.96, 0.79, 0.48],
    secondary: [0.64, 0.42, 0.3],
    glowCss: "rgb(245 201 122 / 0.18)",
    secondaryCss: "rgb(163 107 77 / 0.18)",
  },
  "nagarjuna-emptiness": {
    id: "woven-pearls",
    mode: 34,
    base: "#13141f",
    primary: [0.95, 0.8, 0.48],
    secondary: [0.46, 0.42, 0.74],
    glowCss: "rgb(242 204 122 / 0.17)",
    secondaryCss: "rgb(117 107 189 / 0.19)",
  },
  "mahavira-anekantavada": {
    id: "seven-facets",
    mode: 35,
    base: "#1b1214",
    primary: [0.97, 0.78, 0.44],
    secondary: [0.74, 0.32, 0.42],
    glowCss: "rgb(247 199 112 / 0.18)",
    secondaryCss: "rgb(189 82 107 / 0.19)",
  },
  "ibn-sina-floating": {
    id: "suspended-ember",
    mode: 36,
    base: "#111622",
    primary: [0.98, 0.84, 0.52],
    secondary: [0.34, 0.56, 0.76],
    glowCss: "rgb(250 214 133 / 0.19)",
    secondaryCss: "rgb(87 143 194 / 0.19)",
  },
  "zhuangzi-butterfly": {
    id: "dreaming-wings",
    mode: 37,
    base: "#121815",
    primary: [0.95, 0.8, 0.42],
    secondary: [0.32, 0.57, 0.49],
    glowCss: "rgb(242 204 107 / 0.17)",
    secondaryCss: "rgb(82 145 125 / 0.19)",
  },
  "rawls-veil": {
    id: "civic-veil",
    mode: 38,
    base: "#16141d",
    primary: [0.93, 0.77, 0.46],
    secondary: [0.44, 0.46, 0.66],
    glowCss: "rgb(237 196 117 / 0.17)",
    secondaryCss: "rgb(112 117 168 / 0.19)",
  },
  "zera-yacob-reason": {
    id: "axum-flame",
    mode: 39,
    base: "#1c130d",
    primary: [0.97, 0.78, 0.4],
    secondary: [0.76, 0.33, 0.2],
    glowCss: "rgb(247 199 102 / 0.18)",
    secondaryCss: "rgb(194 84 51 / 0.2)",
  },
};

const FALLBACK_THEMES = Object.values(LESSON_THEMES);

export function themeForLesson(slug: string): LessonTheme {
  if (Object.hasOwn(LESSON_THEMES, slug)) {
    return LESSON_THEMES[slug];
  }
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_THEMES[hash % FALLBACK_THEMES.length];
}

const VERTEX = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;

uniform vec2 uRes;
uniform float uTime;
uniform float uMode;
uniform float uEnergy;
uniform vec3 uPrimary;
uniform vec3 uSecondary;

in vec2 vUv;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  float t = uTime * (0.65 + 0.35 * uEnergy);
  vec3 col = vec3(0.0);
  float alpha = 0.0;

  if (uMode < 0.5) {
    // 0: Aegean Drift Ribbons (ship-of-theseus)
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float wave = sin(p.x * (2.6 + fi * 0.7) + t * (0.45 + fi * 0.14) + fi * 1.4) * 0.11;
      float band = exp(-abs(p.y + (fi - 1.0) * 0.18 - wave) * 12.0);
      col += mix(uSecondary, uPrimary, fi * 0.45) * band * 0.36;
      alpha += band * 0.32;
    }
  } else if (uMode < 1.5) {
    // 1: Citadel Concentric Rings (stoic-control)
    float r = length(p);
    float ring = sin(r * 22.0 - t * 1.2) * 0.5 + 0.5;
    float inner = exp(-r * r * 4.5);
    float outer = smoothstep(0.25, 0.9, r) * pow(ring, 3.0) * 0.28;
    col = uPrimary * inner * 0.32 + uSecondary * outer;
    alpha = clamp(inner * 0.36 + outer, 0.0, 0.72);
  } else if (uMode < 2.5) {
    // 2: Monsoon Silk Threads (karma-and-duty)
    float diag = p.x * 0.8 + p.y * 0.6;
    float threads = pow(0.5 + 0.5 * sin(diag * 26.0 - t * 1.4 + noise(p * 3.0 + t * 0.2) * 2.2), 4.0);
    float seed = exp(-dot(p - vec2(0.0, -0.15), p - vec2(0.0, -0.15)) * 5.0);
    col = uSecondary * threads * 0.25 + uPrimary * seed * 0.34;
    alpha = clamp(threads * 0.28 + seed * 0.35, 0.0, 0.7);
  } else if (uMode < 3.5) {
    // 3: Volumetric Cavern Hearth Beams (platos-cave)
    vec2 src = vec2(-0.48 * aspect, -0.35);
    vec2 dir = p - src;
    float ang = atan(dir.y, dir.x);
    float rays = pow(0.5 + 0.5 * sin(ang * 9.0 + t * 0.35 + sin(ang * 3.0 - t * 0.2)), 3.0);
    float falloff = exp(-length(dir) * 1.5);
    col = mix(uSecondary, uPrimary, rays) * rays * falloff * 0.55;
    alpha = clamp(rays * falloff * 0.55, 0.0, 0.75);
  } else if (uMode < 4.5) {
    // 4: Harmonic Dual-Wave Balance (golden-mean)
    float w1 = exp(-abs(p.y - 0.14 * sin(p.x * 3.4 + t * 0.8)) * 14.0);
    float w2 = exp(-abs(p.y + 0.14 * sin(p.x * 3.4 - t * 0.8)) * 14.0);
    float center = exp(-abs(p.y) * 18.0) * 0.5;
    col = uPrimary * (w1 + center) * 0.32 + uSecondary * w2 * 0.32;
    alpha = clamp((w1 + w2 + center) * 0.34, 0.0, 0.72);
  } else if (uMode < 5.5) {
    // 5: Resonant Sitar Strings (middle-way)
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float y0 = (fi - 1.5) * 0.15;
      float amp = 0.025 * sin(p.x * (4.0 + fi) + t * (1.2 + fi * 0.25)) * exp(-abs(p.x) * 0.6);
      float str = exp(-abs(p.y - y0 - amp) * 28.0);
      col += mix(uPrimary, uSecondary, fi / 3.0) * str * 0.32;
      alpha += str * 0.25;
    }
  } else if (uMode < 6.5) {
    // 6: Dusk Mist to Lantern Halo (rope-and-snake)
    float n = noise(p * 2.6 + vec2(t * 0.15, -t * 0.1));
    float r = length(p);
    float halo = exp(-r * r * 4.2) * (0.85 + 0.15 * sin(t * 1.1));
    float mist = smoothstep(0.18, 0.85, r) * n * 0.38;
    col = uPrimary * halo * 0.42 + uSecondary * mist;
    alpha = clamp(halo * 0.42 + mist, 0.0, 0.72);
  } else if (uMode < 7.5) {
    // 7: Liquid Ink-Wash River Silk (wu-wei)
    vec2 q = vec2(noise(p * 2.0 + t * 0.12), noise(p * 2.0 + vec2(4.2, 1.7) - t * 0.1));
    float silk = noise(p * 2.4 + q * 2.2 + vec2(t * 0.18, 0.0));
    float crest = smoothstep(0.42, 0.88, silk);
    col = mix(uSecondary, uPrimary, crest) * crest * 0.42;
    alpha = crest * 0.45;
  } else if (uMode < 8.5) {
    // 8: Shared Hearth Constellation (ubuntu-bond)
    for (int i = 0; i < 5; i++) {
      float fi = float(i);
      float a = fi * 1.2566 + t * 0.12;
      vec2 node = vec2(cos(a), sin(a)) * 0.28;
      float d = length(p - node);
      float glow = exp(-d * d * 18.0);
      col += mix(uPrimary, uSecondary, fi * 0.2) * glow * 0.34;
      alpha += glow * 0.26;
    }
  } else if (uMode < 9.5) {
    // 9: Prismatic Architectural Lattice (universal-rule)
    vec2 g = abs(fract(p * 3.5 + vec2(t * 0.05, 0.0)) - 0.5);
    float grid = exp(-min(g.x, g.y) * 24.0);
    float beam = exp(-abs(p.x * 0.7 - p.y * 0.7 + 0.05 * sin(t * 0.5)) * 8.0);
    col = uSecondary * grid * 0.22 + uPrimary * beam * 0.28;
    alpha = clamp(grid * 0.25 + beam * 0.3, 0.0, 0.68);
  } else if (uMode < 10.5) {
    // 10: Bifurcating Kinetic Streams (greatest-good)
    float split = smoothstep(-0.4, 0.5, p.x);
    float upper = exp(-abs(p.y - split * 0.22 - 0.04 * sin(p.x * 5.0 - t * 1.3)) * 15.0);
    float lower = exp(-abs(p.y + split * 0.22 - 0.04 * cos(p.x * 4.5 - t * 1.1)) * 15.0);
    col = uPrimary * upper * 0.38 + uSecondary * lower * 0.38;
    alpha = clamp((upper + lower) * 0.36, 0.0, 0.72);
  } else if (uMode < 11.5) {
    // 11: Alpine Starfield & Dawn Crest (existential-choice)
    vec2 grid = p * 9.0 + vec2(0.0, -t * 0.08);
    vec2 cell = floor(grid);
    vec2 f = fract(grid) - 0.5;
    float star = step(0.82, hash(cell)) * exp(-dot(f, f) * 55.0) * (0.6 + 0.4 * sin(t * 1.6 + hash(cell) * 6.28));
    float dawn = exp(-pow((p.y + 0.32 - 0.06 * cos(p.x * 2.2)) * 4.5, 2.0));
    col = uPrimary * (star * 0.65 + dawn * 0.35) + uSecondary * dawn * 0.25;
    alpha = clamp(star * 0.55 + dawn * 0.38, 0.0, 0.75);
  } else if (uMode < 12.5) {
    // 12: Agora Lantern Spirals (socrates-question)
    float r = length(p);
    float a = atan(p.y, p.x);
    float spiral = pow(0.5 + 0.5 * sin(a * 4.0 + r * 10.0 - t * 0.9), 3.0);
    float ember = exp(-r * r * 5.0);
    col = uPrimary * (ember * 0.42 + spiral * 0.18) + uSecondary * spiral * 0.22;
    alpha = clamp(ember * 0.4 + spiral * 0.28, 0.0, 0.72);
  } else if (uMode < 13.5) {
    // 13: Courtyard Chime Harmonics (confucius-ritual)
    float cols = pow(0.5 + 0.5 * cos(p.x * 16.0 + 0.3 * sin(t * 0.7)), 6.0);
    float pulse = exp(-abs(p.y - 0.1 * sin(t * 0.6)) * 6.0);
    col = uPrimary * cols * pulse * 0.38 + uSecondary * cols * 0.18;
    alpha = clamp(cols * pulse * 0.45 + cols * 0.18, 0.0, 0.7);
  } else if (uMode < 14.5) {
    // 14: Floating Lotus Ripples (buddha-impermanence)
    float drift = p.x - t * 0.12;
    float r1 = length(vec2(fract(drift * 0.9) - 0.5, p.y - 0.1));
    float r2 = length(vec2(fract(drift * 0.7 + 0.4) - 0.5, p.y + 0.15));
    float ripples = (sin(r1 * 28.0 - t * 1.4) * exp(-r1 * 5.0) + sin(r2 * 24.0 - t * 1.2) * exp(-r2 * 5.0)) * 0.5 + 0.5;
    col = mix(uSecondary, uPrimary, ripples) * ripples * 0.36;
    alpha = clamp(ripples * 0.42, 0.0, 0.7);
  } else if (uMode < 15.5) {
    // 15: Undivided Ocean Horizon (shankara-nonduality)
    float wave = 0.08 * sin(p.x * 4.5 + t * 0.9) + 0.04 * cos(p.x * 8.0 - t * 1.2);
    float horizon = exp(-abs(p.y - wave) * 9.0);
    float deep = smoothstep(0.35, -0.45, p.y - wave) * 0.28;
    col = uPrimary * horizon * 0.42 + uSecondary * deep;
    alpha = clamp(horizon * 0.45 + deep, 0.0, 0.74);
  } else if (uMode < 16.5) {
    // 16: Cogito Prism Shards (descartes-doubt)
    vec2 rot = vec2(p.x * 0.866 - p.y * 0.5, p.x * 0.5 + p.y * 0.866);
    float facets = pow(0.5 + 0.5 * sin(rot.x * 12.0 + t * 0.4) * cos(rot.y * 12.0 - t * 0.35), 4.0);
    float core = exp(-dot(p, p) * 6.0);
    col = uSecondary * facets * 0.28 + uPrimary * core * 0.44;
    alpha = clamp(facets * 0.3 + core * 0.42, 0.0, 0.74);
  } else if (uMode < 17.5) {
    // 17: Shared Stage Spotlights (simone-de-beauvoir)
    float s1 = exp(-dot(p - vec2(-0.24 * aspect, 0.05), p - vec2(-0.24 * aspect, 0.05)) * 7.5);
    float s2 = exp(-dot(p - vec2(0.0, -0.06), p - vec2(0.0, -0.06)) * 7.5);
    float s3 = exp(-dot(p - vec2(0.24 * aspect, 0.05), p - vec2(0.24 * aspect, 0.05)) * 7.5);
    float pulse = 0.85 + 0.15 * sin(t * 1.2);
    col = (uPrimary * (s1 + s3) + mix(uPrimary, uSecondary, 0.55) * s2 * 1.2) * 0.36 * pulse;
    alpha = clamp((s1 + s2 + s3) * 0.32, 0.0, 0.75);
  } else if (uMode < 18.5) {
    // 18: Deep Nebula & Star Parallax (atheism-naturalism)
    vec2 g1 = p * 7.5 + vec2(t * 0.05, -t * 0.03);
    vec2 f1 = fract(g1) - 0.5;
    float s = step(0.8, hash(floor(g1))) * exp(-dot(f1, f1) * 48.0);
    float neb = smoothstep(0.32, 0.85, noise(p * 2.1 + vec2(0.0, t * 0.08)));
    col = uPrimary * s * 0.65 + uSecondary * neb * 0.34;
    alpha = clamp(s * 0.55 + neb * 0.36, 0.0, 0.74);
  } else if (uMode < 19.5) {
    // 19: Cathedral Sunburst & Sanctuary Crown (theism-sacred-order)
    float r = length(p - vec2(0.0, -0.25));
    float corona = exp(-r * r * 5.2) * (0.85 + 0.15 * sin(t * 0.9));
    float rays = pow(0.5 + 0.5 * cos(atan(p.y + 0.25, p.x) * 8.0 + t * 0.2), 3.0) * exp(-r * 1.4);
    col = uPrimary * (corona * 0.52 + rays * 0.22) + uSecondary * rays * 0.24;
    alpha = clamp(corona * 0.45 + rays * 0.32, 0.0, 0.76);
  } else if (uMode < 20.5) {
    // 20: Alpine Crimson Sunburst (nietzsche-overcoming)
    float crest = 0.06 * abs(p.x) - 0.24 + 0.04 * sin(p.x * 3.5);
    float ridge = smoothstep(0.04, -0.05, p.y - crest);
    float solar = exp(-dot(p - vec2(0.18, 0.04 * sin(t * 0.5)), p - vec2(0.18, 0.04 * sin(t * 0.5))) * 5.5);
    col = uPrimary * solar * 0.48 + uSecondary * ridge * 0.32;
    alpha = clamp(solar * 0.42 + ridge * 0.3, 0.0, 0.75);
  } else if (uMode < 21.5) {
    // 21: Rotunda Pillar Rhythm (locke-social-contract)
    float pillars = pow(0.5 + 0.5 * cos(p.x * 13.0), 5.0) * exp(-abs(p.y) * 2.1);
    float seal = exp(-dot(p, p) * 6.5);
    col = uSecondary * pillars * 0.3 + uPrimary * seal * 0.42;
    alpha = clamp(pillars * 0.3 + seal * 0.36, 0.0, 0.72);
  } else if (uMode < 22.5) {
    // 22: Causal Trajectory Arcs (hume-cause-and-habit)
    float a1 = exp(-abs(p.y - 0.14 * sin(p.x * 2.8 - t * 1.1)) * 16.0);
    float a2 = exp(-abs(p.y + 0.08 * cos(p.x * 4.2 - t * 0.9)) * 18.0);
    col = uPrimary * a1 * 0.42 + uSecondary * a2 * 0.34;
    alpha = clamp((a1 + a2) * 0.36, 0.0, 0.72);
  } else if (uMode < 23.5) {
    // 23: Bright Noonday Agora Wash (diogenes-cynicism)
    float noon = exp(-dot(p - vec2(0.0, 0.12 * sin(t * 0.4)), p - vec2(0.0, 0.12 * sin(t * 0.4))) * 3.8);
    float grain = noise(p * 3.5 + vec2(t * 0.1, 0.0));
    col = uPrimary * noon * 0.46 + uSecondary * grain * 0.16;
    alpha = clamp(noon * 0.45 + grain * 0.14, 0.0, 0.72);
  } else if (uMode < 24.5) {
    // 24: Olive Grove Dappled Shade (epicurus-garden)
    float leaf = noise(p * 3.2 + vec2(t * 0.14, -t * 0.08)) * noise(p * 2.4 - vec2(t * 0.09, t * 0.11));
    float warm = smoothstep(0.18, 0.62, leaf);
    col = mix(uSecondary, uPrimary, warm) * warm * 0.48;
    alpha = clamp(warm * 0.46, 0.0, 0.72);
  } else if (uMode < 25.5) {
    // 25: Level Twilight Poise (skepticism-epoche)
    float band = exp(-abs(p.y - 0.02 * sin(t * 0.6)) * 12.0);
    float ring = exp(-abs(length(p) - 0.28) * 16.0);
    col = uPrimary * band * 0.4 + uSecondary * ring * 0.36;
    alpha = clamp(band * 0.36 + ring * 0.34, 0.0, 0.72);
  } else if (uMode < 26.5) {
    // 26: Cloud Horizon Veil (agnosticism-humility)
    float mist = smoothstep(0.25, 0.85, noise(p * 2.5 + vec2(t * 0.09, 0.0)));
    float band = exp(-abs(p.y + 0.08) * 11.0);
    col = uSecondary * mist * 0.36 + uPrimary * band * 0.38;
    alpha = clamp(mist * 0.32 + band * 0.34, 0.0, 0.72);
  } else if (uMode < 27.5) {
    // 27: Twin Hearth Commons (secular-humanism)
    float a = exp(-dot(p - vec2(-0.18, 0.02), p - vec2(-0.18, 0.02)) * 8.0);
    float b = exp(-dot(p - vec2(0.18, 0.02), p - vec2(0.18, 0.02)) * 8.0);
    float arc = exp(-abs(length(p - vec2(0.0, 0.25)) - 0.36) * 18.0);
    col = uPrimary * (a + b) * 0.34 + uSecondary * arc * 0.34;
    alpha = clamp((a + b) * 0.32 + arc * 0.3, 0.0, 0.74);
  } else if (uMode < 28.5) {
    // 28: Living Sap Pulse (pantheism-nature)
    float veins = pow(0.5 + 0.5 * sin(p.x * 9.0 + noise(p * 3.0) * 4.0 + t * 0.7), 4.0);
    float crown = exp(-dot(p, p) * 4.5);
    col = uSecondary * veins * 0.32 + uPrimary * crown * 0.42;
    alpha = clamp(veins * 0.3 + crown * 0.36, 0.0, 0.74);
  } else if (uMode < 29.5) {
    // 29: Terracotta Hearth Ember (charvaka-empiricism)
    float flame = exp(-dot(p - vec2(-0.14, -0.05), p - vec2(-0.14, -0.05)) * 6.5);
    float glow = noise(vec2(p.x * 4.0, p.y * 4.0 - t * 0.45));
    col = uPrimary * flame * 0.5 + uSecondary * glow * 0.26;
    alpha = clamp(flame * 0.44 + glow * 0.2, 0.0, 0.74);
  } else if (uMode < 30.5) {
    // 30: Celestial Orrery Rings (deism-clockwork)
    float r = length(p);
    float rings = exp(-abs(r - 0.2) * 20.0) + exp(-abs(r - 0.34) * 18.0);
    float planet = exp(-dot(p - vec2(cos(t * 0.5), sin(t * 0.5)) * 0.34, p - vec2(cos(t * 0.5), sin(t * 0.5)) * 0.34) * 28.0);
    col = uSecondary * rings * 0.28 + uPrimary * (rings * 0.2 + planet * 0.55);
    alpha = clamp(rings * 0.3 + planet * 0.42, 0.0, 0.74);
  } else if (uMode < 31.5) {
    // 31: Load-Tested Span Glow (pragmatism-action)
    float beam = exp(-abs(p.y + 0.06) * 14.0) * smoothstep(0.55, 0.1, abs(p.x));
    float ember = exp(-dot(p - vec2(0.0, -0.06), p - vec2(0.0, -0.06)) * 6.0);
    col = uPrimary * beam * 0.4 + uSecondary * ember * 0.36;
    alpha = clamp(beam * 0.36 + ember * 0.34, 0.0, 0.72);
  } else if (uMode < 32.5) {
    // 32: Deductive Compass Lattice (rationalism-geometry)
    float diagA = exp(-abs(p.x * 0.866 - p.y * 0.5) * 22.0);
    float diagB = exp(-abs(p.x * 0.866 + p.y * 0.5) * 22.0);
    float circ = exp(-abs(length(p) - 0.28) * 20.0);
    col = uPrimary * (diagA + diagB) * 0.28 + uSecondary * circ * 0.38;
    alpha = clamp((diagA + diagB) * 0.24 + circ * 0.34, 0.0, 0.74);
  } else if (uMode < 33.5) {
    // 33: Warm Morning Steam Aperture (phenomenology-lived)
    float curl = sin(p.y * 10.0 - t * 1.1 + p.x * 5.0) * 0.08;
    float wisp = exp(-abs(p.x - curl) * 12.0);
    float halo = exp(-dot(p, p) * 5.0);
    col = uPrimary * halo * 0.42 + uSecondary * wisp * 0.3;
    alpha = clamp(halo * 0.36 + wisp * 0.28, 0.0, 0.72);
  } else if (uMode < 34.5) {
    // 34: Woven Jewels of Mutual Arising (nagarjuna-emptiness)
    float web = pow(0.5 + 0.5 * cos(p.x * 11.0 + t * 0.3) * cos(p.y * 11.0 - t * 0.25), 5.0);
    float pearl = exp(-dot(p, p) * 8.0);
    col = uSecondary * web * 0.34 + uPrimary * pearl * 0.46;
    alpha = clamp(web * 0.3 + pearl * 0.38, 0.0, 0.74);
  } else if (uMode < 35.5) {
    // 35: Seven-Facet Prismatic Arc (mahavira-anekantavada)
    float ang = atan(p.y, p.x);
    float beams = pow(0.5 + 0.5 * cos(ang * 7.0 + t * 0.35), 4.0) * exp(-length(p) * 1.8);
    col = mix(uSecondary, uPrimary, 0.5 + 0.5 * sin(ang * 2.0 + t)) * beams * 0.52;
    alpha = clamp(beams * 0.45, 0.0, 0.75);
  } else if (uMode < 36.5) {
    // 36: Suspended Inner Ember (ibn-sina-floating)
    float pulse = 0.85 + 0.15 * sin(t * 1.3);
    float core = exp(-dot(p, p) * 7.5) * pulse;
    float voidMist = smoothstep(0.2, 0.8, length(p)) * 0.25;
    col = uPrimary * core * 0.54 + uSecondary * voidMist;
    alpha = clamp(core * 0.48 + voidMist * 0.28, 0.0, 0.75);
  } else if (uMode < 37.5) {
    // 37: Butterfly Silk Currents (zhuangzi-butterfly)
    float wing = abs(p.x) * (1.0 + 0.3 * sin(t * 1.6));
    float silk = exp(-abs(length(vec2(wing, p.y * 1.3)) - 0.26) * 14.0);
    float shimmer = exp(-dot(p, p) * 5.0);
    col = uPrimary * silk * 0.42 + uSecondary * shimmer * 0.34;
    alpha = clamp(silk * 0.36 + shimmer * 0.3, 0.0, 0.74);
  } else if (uMode < 38.5) {
    // 38: Curtain of Impartiality (rawls-veil)
    float pleats = pow(0.5 + 0.5 * cos(p.x * 18.0 + 0.2 * sin(t * 0.6)), 3.0);
    float curtain = smoothstep(0.18, -0.32, p.y) * pleats;
    float floor = exp(-abs(p.y + 0.25) * 14.0);
    col = uSecondary * curtain * 0.36 + uPrimary * floor * 0.42;
    alpha = clamp(curtain * 0.32 + floor * 0.36, 0.0, 0.74);
  } else {
    // 39: Axum Hearth Lamp of Inquiry (zera-yacob-reason)
    float flame = exp(-dot(p - vec2(0.0, -0.06), p - vec2(0.0, -0.06)) * 6.0);
    float rays = pow(0.5 + 0.5 * cos(atan(p.y + 0.06, p.x) * 6.0 - t * 0.3), 4.0) * exp(-length(p) * 1.6);
    col = uPrimary * (flame * 0.5 + rays * 0.25) + uSecondary * rays * 0.25;
    alpha = clamp(flame * 0.45 + rays * 0.34, 0.0, 0.76);
  }

  fragColor = vec4(col, clamp(alpha, 0.0, 0.8));
}`;

export interface LessonBackdropProps {
  slug: string;
  /** Gently lifts shader energy when audio is playing or stage is active. */
  energy?: number;
  opacity?: number;
  className?: string;
}

export function LessonBackdrop({
  slug,
  energy = 0.45,
  opacity = 0.86,
  className = "",
}: LessonBackdropProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [generation, setGeneration] = useState(0);
  const theme = themeForLesson(slug);

  const energyRef = useRef(energy);
  energyRef.current = energy;
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
    if (!gl) return undefined;

    const compile = (type: number, source: string): WebGLShader | null => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    const program = vs && fs ? gl.createProgram() : null;
    if (!vs || !fs || !program) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      if (program) gl.deleteProgram(program);
      return undefined;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return undefined;
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "uRes");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uMode = gl.getUniformLocation(program, "uMode");
    const uEnergy = gl.getUniformLocation(program, "uEnergy");
    const uPrimary = gl.getUniformLocation(program, "uPrimary");
    const uSecondary = gl.getUniformLocation(program, "uSecondary");

    const reduced =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false);

    let raf = 0;
    let time = 0;
    let last = 0;
    let lost = false;
    let visible = typeof IntersectionObserver === "undefined";
    let pageVisible = document.visibilityState !== "hidden";

    const resize = () => {
      if (lost) return;
      const rect = container.getBoundingClientRect();
      const cssW = Math.max(1, rect.width);
      const cssH = Math.max(1, rect.height);
      const ratio = Math.min(1, Math.sqrt(PIXEL_BUDGET / (cssW * cssH)));
      canvas.width = Math.max(1, Math.round(cssW * ratio));
      canvas.height = Math.max(1, Math.round(cssH * ratio));
    };

    const draw = (now: number) => {
      raf = 0;
      if (lost || (typeof gl.isContextLost === "function" && gl.isContextLost())) return;
      const dt = last > 0 ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (!reduced) {
        time += dt;
      }

      const activeTheme = themeRef.current;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, time);
      gl.uniform1f(uMode, activeTheme.mode);
      gl.uniform1f(uEnergy, energyRef.current);
      gl.uniform3f(
        uPrimary,
        activeTheme.primary[0],
        activeTheme.primary[1],
        activeTheme.primary[2],
      );
      gl.uniform3f(
        uSecondary,
        activeTheme.secondary[0],
        activeTheme.secondary[1],
        activeTheme.secondary[2],
      );
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!reduced && visible && pageVisible) {
        raf = requestAnimationFrame(draw);
      }
    };

    const wake = () => {
      if (!raf && !lost && visible && pageVisible) {
        last = performance.now();
        raf = requestAnimationFrame(draw);
      }
    };

    const onVisibility = () => {
      pageVisible = document.visibilityState !== "hidden";
      if (!pageVisible) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        wake();
      }
    };

    const ro = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => {
          resize();
          if (reduced) draw(performance.now());
        })
      : null;
    ro?.observe(container);

    const io = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          if (visible) wake();
          else {
            cancelAnimationFrame(raf);
            raf = 0;
          }
        })
      : null;
    io?.observe(container);

    const onLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onRestored = () => {
      lost = false;
      setGeneration((g) => g + 1);
    };

    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    document.addEventListener("visibilitychange", onVisibility);

    resize();
    if (reduced) {
      draw(performance.now());
    } else {
      wake();
    }

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      document.removeEventListener("visibilitychange", onVisibility);
      if (typeof gl.isContextLost !== "function" || !gl.isContextLost()) {
        gl.deleteBuffer(buf);
        gl.deleteVertexArray(vao);
        gl.deleteProgram(program);
      }
    };
  }, [generation, slug]);

  const style = {
    "--backdrop-a": theme.base,
    "--backdrop-glow": theme.glowCss,
    "--backdrop-b": theme.secondaryCss,
    "--backdrop-opacity": String(opacity),
  } as CSSProperties;

  return (
    <div
      ref={containerRef}
      className={`lesson-backdrop ${className}`.trim()}
      data-backdrop={theme.id}
      data-backdrop-mode={String(theme.mode)}
      style={style}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="lesson-backdrop__canvas" />
    </div>
  );
}

/**
 * Pure GPU-composited ambient background for Audio-only listening mode (zero <canvas>,
 * keeping strict parity with PRD 2.2 "no visual stage" while giving every lesson its own mood).
 */
export function ListeningAtmosphere({
  slug,
  playing = false,
}: {
  slug: string;
  playing?: boolean;
}) {
  const theme = themeForLesson(slug);
  const style = {
    "--backdrop-a": theme.base,
    "--backdrop-glow": theme.glowCss,
    "--backdrop-b": theme.secondaryCss,
  } as CSSProperties;

  return (
    <div
      className={`listening-atmosphere lesson-backdrop--listening${playing ? " is-playing" : ""}`}
      data-backdrop={theme.id}
      data-backdrop-mode={String(theme.mode)}
      style={style}
      aria-hidden="true"
    >
      <div className="listening-aura listening-aura--primary" />
      <div className="listening-aura listening-aura--secondary" />
    </div>
  );
}
