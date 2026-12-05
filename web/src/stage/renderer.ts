import { drawFlat, drawMask } from "./draw";
import type { StageLook } from "./kind";
import type { StageFrame } from "./motion";
import { type PuppetList, WORLD } from "./puppet";
import { FRAGMENT, VERTEX } from "./shader";

export type RendererKind = "webgl" | "flat" | "none";

export interface StageRenderer {
  readonly kind: RendererKind;
  resize(width: number, height: number): void;
  /** Pass a list only when the puppets changed; null reuses the last one. */
  draw(list: PuppetList | null, frame: StageFrame, seconds: number, still: boolean): void;
  dispose(): void;
}

const GROUND: Record<StageLook["ground"], number> = { none: 0, water: 1, earth: 2 };

/** The part of the world every screen shows in full: a scene keeps what matters inside it. */
export const FOCUS = { width: 820, height: 500 };
/** Mask pixels per world unit: sharp enough for peg holes, small enough to upload each frame. */
const MASK_DETAIL = 1.5;

export const viewScale = (width: number, height: number): number =>
  Math.min(width / FOCUS.width, height / FOCUS.height);

export function pickContext(canvas: {
  getContext(kind: string, options?: unknown): unknown;
}): { kind: RendererKind; context: unknown } {
  const webgl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (webgl) {
    return { kind: "webgl", context: webgl };
  }
  const flat = canvas.getContext("2d");
  if (flat) {
    return { kind: "flat", context: flat };
  }
  return { kind: "none", context: null };
}

const IDLE: StageRenderer = {
  kind: "none",
  resize() {},
  draw() {},
  dispose() {},
};

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error("stage shader did not compile:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function webglRenderer(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
  look: StageLook,
): StageRenderer {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  const mask = document.createElement("canvas");
  mask.width = WORLD.width * MASK_DETAIL;
  mask.height = WORLD.height * MASK_DETAIL;
  const maskContext = mask.getContext("2d");
  if (!vertex || !fragment || !program || !maskContext) {
    return IDLE;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("stage shader did not link:", gl.getProgramInfoLog(program));
    return IDLE;
  }
  gl.useProgram(program);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const position = gl.getAttribLocation(program, "aPosition");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, mask.width, mask.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

  const at = (name: string): WebGLUniformLocation | null => gl.getUniformLocation(program, name);
  const uniforms = {
    resolution: at("uResolution"),
    scale: at("uScale"),
    camera: at("uCamera"),
    light: at("uLight"),
    time: at("uTime"),
    still: at("uStill"),
    lamp: at("uLamp"),
    rain: at("uRain"),
  };
  gl.uniform1i(at("uPuppets"), 0);
  gl.uniform2f(at("uWorld"), WORLD.width, WORLD.height);
  gl.uniform1f(at("uGround"), GROUND[look.ground]);
  gl.uniform1f(at("uSway"), look.sway);
  gl.uniform2f(at("uPivot"), look.pivot[0], look.pivot[1]);
  gl.uniform3f(at("uDye"), look.dye[0], look.dye[1], look.dye[2]);

  return {
    kind: "webgl",
    resize(width, height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    },
    draw(list, frame, seconds, still) {
      if (typeof gl.isContextLost === "function" && gl.isContextLost()) {
        return;
      }
      if (list) {
        drawMask(maskContext, list);
        if (typeof gl.texSubImage2D === "function") {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, mask);
        } else {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
        }
      }
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
      gl.uniform1f(uniforms.scale, viewScale(canvas.width, canvas.height));
      gl.uniform3f(uniforms.camera, frame.camX, frame.camY, frame.zoom);
      gl.uniform1f(uniforms.light, frame.light);
      gl.uniform1f(uniforms.time, seconds);
      gl.uniform1f(uniforms.still, still ? 1 : 0);
      gl.uniform2f(uniforms.lamp, frame.lampX ?? 0.5, frame.lampY ?? 0.4);
      gl.uniform1f(uniforms.rain, frame.rain ?? 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    },
    dispose() {
      if (typeof gl.isContextLost === "function" && gl.isContextLost()) {
        return;
      }
      gl.deleteTexture(texture);
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    },
  };
}

function flatRenderer(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  look: StageLook,
): StageRenderer {
  let last: PuppetList = { shapes: [] };
  return {
    kind: "flat",
    resize(width, height) {
      canvas.width = width;
      canvas.height = height;
    },
    draw(list, frame) {
      if (list) {
        last = list;
      }
      drawFlat(context, last, frame, viewScale(canvas.width, canvas.height), look);
    },
    dispose() {},
  };
}

export function createRenderer(canvas: HTMLCanvasElement, look: StageLook): StageRenderer {
  const picked = pickContext(canvas);
  if (picked.kind === "webgl") {
    return webglRenderer(canvas, picked.context as WebGL2RenderingContext, look);
  }
  if (picked.kind === "flat") {
    return flatRenderer(canvas, picked.context as CanvasRenderingContext2D, look);
  }
  return IDLE;
}
