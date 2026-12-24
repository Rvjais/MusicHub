import { useSyncExternalStore } from 'react';
import { COHESION, CURSOR_LIGHT, FRAGMENT, PULL, VERTEX } from '@/components/liquid-glass/engine';

// Buttons are drawn when hovered or pressed, and rest otherwise. These three made
// every button on screen redraw or be measured while the mouse or page moved.
CURSOR_LIGHT.on = false;
COHESION.on = false;
PULL.on = false;

/**
 * Compiles the glass shader in the background before any glass is drawn.
 *
 * The Liquid Glass kit waits for its shader on the main thread. On Windows
 * (Direct3D) a first visit then froze the page for about 4 seconds. Here the
 * same shader is compiled without waiting; the browser caches the result, so
 * the kit gets it at once. Until then, buttons keep their plain CSS look.
 *
 * Only the `liquid` surface is covered: `hybrid` and `frosted` use a second
 * shader that takes about 34 seconds.
 */
const POLL_MS = 100;
const GIVE_UP_MS = 90_000;

let ready = false;
let started = false;
const listeners = new Set<() => void>();

function finish() {
  ready = true;
  listeners.forEach((notify) => notify());
}

function compile() {
  const gl = document.createElement('canvas').getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) return; // No WebGL2: the CSS look stays.

  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const release = () => gl.getExtension('WEBGL_lose_context')?.loseContext();
  if (!parallel) {
    // Cannot wait in the background. Only Windows compiles slowly enough to matter.
    release();
    if (!/Windows/.test(navigator.userAgent)) finish();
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
  add(program, gl.FRAGMENT_SHADER, FRAGMENT);
  gl.linkProgram(program);

  const since = performance.now();
  const poll = () => {
    if (gl.isContextLost()) return;
    if (gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      const linked = gl.getProgramParameter(program, gl.LINK_STATUS);
      release();
      if (linked) finish();
    } else if (performance.now() - since < GIVE_UP_MS) {
      window.setTimeout(poll, POLL_MS);
    } else {
      release();
    }
  };
  window.setTimeout(poll, POLL_MS);
}

function start() {
  if (started) return;
  started = true;
  const run = () => window.setTimeout(compile, 200);
  if (document.readyState === 'complete') run();
  else window.addEventListener('load', run, { once: true });
}

/** True once glass can be drawn without holding up the page. */
export function useGlassReady(): boolean {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      start();
      return () => listeners.delete(notify);
    },
    () => ready,
    () => false
  );
}
