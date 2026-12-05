import { fireEvent, render } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import Antigravity from "./Antigravity";

test("renders cleanly without WebGL2 and applies className and inline styles", () => {
  const { container } = render(
    <Antigravity
      className="hero-field"
      style={{ opacity: 0.9 }}
      colors={["#f2c26b", "#a63a2b", "#f6ebd5"]}
    />,
  );

  const root = container.querySelector(".antigravity.hero-field") as HTMLElement | null;
  expect(root).not.toBeNull();
  expect(root?.style.opacity).toBe("0.9");
  expect(root?.querySelector("canvas.antigravity__canvas")?.getAttribute("aria-hidden")).toBe("true");
});

test("initializes instanced WebGL2 particle shaders, bursts on click release, and cleans up", () => {
  const drawArraysInstanced = vi.fn();
  const glMock = {
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    ACTIVE_UNIFORMS: 0x8b86,
    ARRAY_BUFFER: 0x8892,
    STATIC_DRAW: 0x88e4,
    DYNAMIC_DRAW: 0x88e8,
    FLOAT: 0x1406,
    TEXTURE_2D: 0x0de1,
    TEXTURE0: 0x84c0,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    LINEAR: 0x2601,
    REPEAT: 0x2901,
    CLAMP_TO_EDGE: 0x812f,
    RGBA8: 0x8058,
    RGBA: 0x1908,
    UNSIGNED_BYTE: 0x1401,
    COLOR_BUFFER_BIT: 0x4000,
    BLEND: 0x0be2,
    ONE: 1,
    ONE_MINUS_SRC_ALPHA: 0x0303,
    TRIANGLE_STRIP: 0x0005,
    createShader: vi.fn(() => ({})),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: vi.fn(() => true),
    getShaderInfoLog: vi.fn(() => ""),
    deleteShader: vi.fn(),
    createProgram: vi.fn(() => ({})),
    attachShader: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: vi.fn((_p: unknown, pname: number) => (pname === 0x8b86 ? 2 : true)),
    getProgramInfoLog: vi.fn(() => ""),
    deleteProgram: vi.fn(),
    getActiveUniform: vi.fn((_, index: number) => ({ name: index === 0 ? "uSize" : "uOpacity" })),
    getUniformLocation: vi.fn(() => ({})),
    createVertexArray: vi.fn(() => ({})),
    bindVertexArray: vi.fn(),
    deleteVertexArray: vi.fn(),
    createBuffer: vi.fn(() => ({})),
    bindBuffer: vi.fn(),
    bufferData: vi.fn(),
    bufferSubData: vi.fn(),
    deleteBuffer: vi.fn(),
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: vi.fn(),
    vertexAttribDivisor: vi.fn(),
    createTexture: vi.fn(() => ({})),
    bindTexture: vi.fn(),
    texParameteri: vi.fn(),
    texImage2D: vi.fn(),
    deleteTexture: vi.fn(),
    activeTexture: vi.fn(),
    useProgram: vi.fn(),
    viewport: vi.fn(),
    uniform1i: vi.fn(),
    uniform1f: vi.fn(),
    uniform2f: vi.fn(),
    clearColor: vi.fn(),
    clear: vi.fn(),
    enable: vi.fn(),
    blendFunc: vi.fn(),
    drawArraysInstanced,
    isContextLost: vi.fn(() => false),
    getExtension: vi.fn(() => null),
  } as unknown as WebGL2RenderingContext;

  const origGetContext = HTMLCanvasElement.prototype.getContext;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (
    this: HTMLCanvasElement,
    id: string,
  ) {
    if (id === "webgl2") return glMock;
    return origGetContext.call(this, id as never);
  } as typeof HTMLCanvasElement.prototype.getContext);

  const origRaf = window.requestAnimationFrame;
  const origCancel = window.cancelAnimationFrame;
  let queued: FrameRequestCallback | null = null;
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    queued = cb;
    return 1;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

  vi.stubGlobal(
    "IntersectionObserver",
    class {
      private cb: IntersectionObserverCallback;
      constructor(cb: IntersectionObserverCallback) {
        this.cb = cb;
      }
      observe() {
        this.cb([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
      }
      disconnect() {}
      unobserve() {}
      takeRecords() {
        return [];
      }
    },
  );

  const { container, unmount } = render(
    <div>
      <button type="button">Control</button>
      <Antigravity count={120} className="hero-field" clickBurst />
    </div>,
  );

  const root = container.querySelector(".antigravity.hero-field") as HTMLElement;
  root.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 800, height: 500, right: 800, bottom: 500, x: 0, y: 0, toJSON() {} }) as DOMRect;

  expect(glMock.linkProgram).toHaveBeenCalledTimes(1);
  if (queued) (queued as FrameRequestCallback)(16);
  expect(drawArraysInstanced).toHaveBeenCalledWith(0x0005, 0, 4, 120);

  fireEvent.pointerMove(window, { clientX: 300, clientY: 200 });
  fireEvent.pointerDown(root, { clientX: 300, clientY: 200 });
  fireEvent.pointerUp(window, { pointerType: "mouse" });
  fireEvent.pointerDown(container.querySelector("button")!, { clientX: 10, clientY: 10 });

  unmount();
  expect(glMock.deleteBuffer).toHaveBeenCalled();

  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.requestAnimationFrame = origRaf;
  window.cancelAnimationFrame = origCancel;
});
