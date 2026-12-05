export const VERTEX = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

// The cloth is lit from behind by one lamp. Puppets between lamp and cloth cast shadows:
// red channel = opaque puppets near the cloth, green = puppets further back (softer),
// blue = dyed leather that lets tinted light through.
export const FRAGMENT = `#version 300 es
precision highp float;

uniform sampler2D uPuppets;
uniform vec2 uResolution;
uniform vec2 uWorld;
uniform float uScale;
uniform vec3 uCamera;
uniform float uLight;
uniform float uTime;
uniform float uStill;
uniform vec2 uLamp;
uniform vec2 uPivot;
uniform vec3 uDye;
uniform float uSway;
uniform float uGround;
uniform float uRain;

in vec2 vUv;
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

// Blurred read of the puppet mask around a world point. The radius is in screen pixels.
vec3 puppets(vec2 world, mat2 turn, float radius, float seed) {
  const int TAPS = 8;
  vec3 sum = vec3(0.0);
  float spin = hash(gl_FragCoord.xy + seed) * 6.2831853;
  float toWorld = 1.0 / (uScale * uCamera.z);
  for (int i = 0; i < TAPS; i++) {
    float fi = float(i);
    float r = sqrt((fi + 0.5) / float(TAPS)) * radius;
    float a = fi * 2.3999632 + spin;
    vec2 uv = (world + turn * (r * vec2(cos(a), sin(a))) * toWorld) / uWorld;
    float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
    sum += texture(uPuppets, uv).rgb * inside;
  }
  return sum / float(TAPS);
}

float water(vec2 world, float t) {
  float back = 446.0 + 7.0 * sin(world.x * 0.021 + t * 0.7) + 4.0 * sin(world.x * 0.047 - t * 1.1);
  float front = 474.0 + 9.0 * sin(world.x * 0.017 - t * 0.9 + 1.3) + 5.0 * sin(world.x * 0.039 + t * 1.4);
  float far = smoothstep(back - 6.0, back + 6.0, world.y) * 0.4;
  float near = smoothstep(front - 3.0, front + 3.0, world.y) * 0.52;
  return clamp(far + near, 0.0, 0.92);
}

// A low mound of earth. It does not sway: only the puppets are held by hand.
float earth(vec2 level) {
  float top = 468.0 - 12.0 * cos((level.x - 512.0) * 0.0045);
  return smoothstep(top - 2.0, top + 2.0, level.y) * 0.97;
}

float rainfall(vec2 level, float t) {
  vec2 g = vec2(level.x * 0.085 + level.y * 0.016, level.y * 0.02 - t * 1.7);
  vec2 cell = floor(g);
  vec2 f = fract(g);
  float present = step(0.6, hash(cell));
  float streak = smoothstep(0.09, 0.0, abs(f.x - 0.5)) * smoothstep(0.0, 0.25, f.y) * smoothstep(1.0, 0.5, f.y);
  return present * streak;
}

float motes(vec2 p, float t) {
  float sum = 0.0;
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    vec2 g = p * (8.0 + fi * 5.0) + vec2(t * (0.018 + 0.012 * fi), t * (0.026 + 0.015 * fi)) + fi * 13.7;
    vec2 cell = floor(g);
    vec2 f = fract(g) - 0.5;
    vec2 offset = (vec2(hash(cell), hash(cell + 31.0)) - 0.5) * 0.6;
    float present = step(0.84, hash(cell + 7.0));
    float twinkle = 0.5 + 0.5 * sin(t * (0.5 + hash(cell + 3.0)) + hash(cell) * 6.2831853);
    sum += present * twinkle * smoothstep(0.07, 0.0, length(f - offset));
  }
  return sum;
}

void main() {
  vec2 screen = vec2(vUv.x, 1.0 - vUv.y);
  vec2 px = screen * uResolution;
  float aspect = uResolution.x / uResolution.y;
  float live = 1.0 - uStill;
  float t = uTime;

  // The puppets are held by hand: they sway a little and bob.
  float sway = 0.011 * sin(t * 0.9) * live * uSway;
  float cSway = cos(sway);
  float sSway = sin(sway);
  mat2 turn = mat2(cSway, sSway, -sSway, cSway);
  vec2 level = (px - 0.5 * uResolution) / (uScale * uCamera.z) + uCamera.xy;
  vec2 world = uPivot + turn * (level - uPivot);
  world.y -= 3.0 * sin(t * 1.3) * live * uSway;

  // The lamp behind the cloth.
  vec2 fromLamp = (screen - uLamp) * vec2(aspect, 1.0);
  float dist2 = dot(fromLamp, fromLamp);
  float flicker = 1.0 + live * (0.03 * sin(t * 9.1) * sin(t * 2.3 + 1.7) + 0.03 * (noise(vec2(t * 2.7, 3.1)) - 0.5));
  float core = exp(-dist2 * 5.5);
  float spill = exp(-dist2 * 1.1);
  float light = uLight * flicker * (0.16 + 0.62 * spill + 0.42 * core);

  // The woven cloth.
  vec2 thread = px / 2.6;
  float weave = sin(thread.x * 3.14159) * sin(thread.y * 3.14159);
  float slub = noise(vec2(px.x * 0.012, px.y * 0.45)) + noise(vec2(px.x * 0.45, px.y * 0.012));
  float cloth = 0.93 + 0.035 * weave + 0.05 * (slub - 1.0);

  // A lamp turned low burns redder; at full flame it is amber with a pale core.
  vec3 ember = vec3(0.93, 0.50, 0.20);
  vec3 amber = vec3(0.949, 0.761, 0.420);
  vec3 hot = vec3(1.0, 0.925, 0.71);
  vec3 tone = mix(ember, amber, clamp(uLight * 1.1 - 0.1, 0.0, 1.0));
  vec3 lit = mix(tone, hot, clamp(core * 1.1, 0.0, 1.0)) * light * cloth;

  // A puppet moved towards the lamp throws a larger, softer shadow.
  float soft = max(0.0, uCamera.z - 1.0);
  vec3 nearTap = puppets(world, turn, 1.4 + 5.0 * soft, 0.0);
  vec3 farTap = puppets(world, turn, 9.0 + 4.0 * soft, 7.0);

  float ground = 0.0;
  if (uGround > 1.5) {
    ground = earth(level);
  } else if (uGround > 0.5) {
    ground = water(world, t * live);
  }
  float rain = uRain * rainfall(level, t * live) * 0.3;
  float shadow = clamp(nearTap.r * 0.97 + farTap.g * 0.62 + ground + rain, 0.0, 1.0);

  vec3 colour = mix(lit, lit * uDye * 1.35, nearTap.b * 0.92);
  vec3 theatre = vec3(0.141, 0.086, 0.059);
  colour = mix(colour, theatre * (0.75 + 0.6 * light), shadow);

  // Dust drifting in the lamp's light.
  colour += vec3(1.0, 0.9, 0.7) * motes(vec2(screen.x * aspect, screen.y), t * live) * 0.1 * light * (1.0 - 0.8 * shadow);

  float vignette = smoothstep(1.15, 0.25, length((screen - 0.5) * vec2(aspect, 1.0)));
  colour *= mix(0.5, 1.0, vignette);
  colour += (hash(px + fract(t) * 61.0 * live) - 0.5) * 0.03;
  outColor = vec4(colour, 1.0);
}`;
