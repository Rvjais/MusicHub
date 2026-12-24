import { useSyncExternalStore } from "react";
import { FRAGMENT, VERTEX } from "@/components/liquid-glass/engine";

/**
 * Compiles the glass shaders in the background before any glass is drawn.
 *
 * The Liquid Glass kit waits for its shader on the main thread. On Windows
 * (Direct3D) a first visit then froze the page for about 4 seconds, and about
 * 34 for the shader with the frosted surfaces and the tab bar's lens. Here the
 * same shaders are compiled without waiting; the browser caches the result, so
 * the kit gets it at once. Until then, buttons keep their plain CSS look.
 *
 * `base`: buttons, cards, accordions with the `liquid` surface.
 * `lens`: the tab bar's lens and the `hybrid` / `frosted` surfaces.
 */
export type GlassShader = "base" | "lens";

const POLL_MS = 100;
const GIVE_UP_MS = 90_000;

const ready: Record<GlassShader, boolean> = { base: false, lens: false };
const started: Partial<Record<GlassShader, true>> = {};
const listeners = new Set<() => void>();

function finish(shader: GlassShader) {
  ready[shader] = true;
  listeners.forEach((notify) => notify());
}

function compile(shader: GlassShader) {
  const windows = /Windows/.test(navigator.userAgent);
  // On Direct3D the lens takes ~40s of background work and its first draw still
  // stalls for seconds, so Windows keeps the simpler tab bar.
  if (shader === "lens" && windows) return;

  const gl = document.createElement("canvas").getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) return; // No WebGL2: the CSS look stays.

  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const release = () => gl.getExtension("WEBGL_lose_context")?.loseContext();
  if (!parallel) {
    // Can't wait in the background. Only Windows compiles slowly enough to matter.
    release();
    if (!windows) finish(shader);
    return;
  }

  // Must match how engine.ts builds each program, or the cache misses.
  const add = (program: WebGLProgram, type: number, source: string) => {
    const s = gl.createShader(type);
    if (!s) return;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(program, s);
  };
  const program = gl.createProgram();
  add(program, gl.VERTEX_SHADER, VERTEX);
  add(
    program,
    gl.FRAGMENT_SHADER,
    shader === "lens" ? FRAGMENT.replace("\n", "\n#define FACE\n") : FRAGMENT
  );
  if (shader === "lens") gl.bindAttribLocation(program, 0, "a");
  gl.linkProgram(program);

  const since = performance.now();
  const poll = () => {
    if (gl.isContextLost()) return;
    if (gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      const linked = gl.getProgramParameter(program, gl.LINK_STATUS);
      release();
      if (linked) finish(shader);
    } else if (performance.now() - since < GIVE_UP_MS) {
      window.setTimeout(poll, POLL_MS);
    } else {
      release();
    }
  };
  window.setTimeout(poll, POLL_MS);
}

function start(shader: GlassShader) {
  if (started[shader]) return;
  started[shader] = true;
  const run = () => window.setTimeout(() => compile(shader), 200);
  if (document.readyState === "complete") run();
  else window.addEventListener("load", run, { once: true });
}

/** True once glass can be drawn without holding up the page. */
export function useGlassReady(shader: GlassShader = "base"): boolean {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      start(shader);
      return () => listeners.delete(notify);
    },
    () => ready[shader],
    () => false
  );
}
