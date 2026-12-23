"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import {
  BookingCards,
  Dhol,
  Flute,
  Guitar,
  Headphones,
  Microphone,
} from "./Instruments";

/**
 * Scroll-driven 3D stage.
 *
 * The canvas is fixed behind the page. Every model has two homes, both read
 * live from the DOM:
 *   • the hero box   ([data-stage-anchor="hero"]) where all models cluster
 *   • its own box    ([data-stage-anchor="<id>"]) beside its feature copy
 * Scrolling the first screen spreads the cluster out past the screen edges,
 * where each instrument waits. When its own section scrolls into view it
 * flies in and docks next to the text that describes it, then travels with
 * that section.
 */

export const STAGE_MODELS = ["mic", "guitar", "headphones", "dhol", "flute", "cards"] as const;
export type StageModelId = (typeof STAGE_MODELS)[number];

interface ModelDef {
  id: StageModelId;
  node: ReactNode;
  /** Offset inside the hero cluster (cluster units, roughly -1.6 … 1.6). */
  cluster: [number, number, number];
  /** Relative size inside the cluster. */
  clusterScale: number;
  /** Waiting spot at the screen edge (fractions of the half-viewport). */
  fan: [number, number];
}

const MODELS: ModelDef[] = [
  { id: "mic", node: <Microphone />, cluster: [0, 0.1, 0.7], clusterScale: 1.12, fan: [0.98, -0.2] },
  { id: "guitar", node: <Guitar />, cluster: [-1.55, 0.2, -0.2], clusterScale: 1.05, fan: [-0.98, 0.3] },
  { id: "headphones", node: <Headphones />, cluster: [1.5, 0.45, -0.1], clusterScale: 0.92, fan: [0.98, 0.42] },
  { id: "dhol", node: <Dhol />, cluster: [0.95, -0.85, 0.4], clusterScale: 0.82, fan: [-0.98, -0.5] },
  { id: "flute", node: <Flute />, cluster: [-0.8, -0.95, 0.5], clusterScale: 0.82, fan: [0.98, -0.22] },
  { id: "cards", node: <BookingCards />, cluster: [2.75, -0.45, -0.5], clusterScale: 0.72, fan: [-0.97, -0.8] },
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOutBack = (t: number) => {
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

function StageModels({ reducedMotion }: { reducedMotion: boolean }) {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const anchors = useRef<Record<string, HTMLElement | null>>({});
  const started = useRef<number | null>(null);
  const { size, viewport } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const find = () => {
      const next: Record<string, HTMLElement | null> = {};
      for (const id of ["hero", ...STAGE_MODELS]) {
        next[id] = document.querySelector<HTMLElement>(`[data-stage-anchor="${id}"]`);
      }
      anchors.current = next;
    };
    find();
    const timer = window.setTimeout(find, 600);
    return () => window.clearTimeout(timer);
  }, []);

  useFrame((state, delta) => {
    // Hold the entrance until the opening curtain is up.
    if (!document.documentElement.classList.contains("boot-done")) return;
    const now = state.clock.elapsedTime;
    if (started.current === null) started.current = now;
    const sinceStart = now - started.current;

    const pxToWorldX = viewport.width / size.width;
    const pxToWorldY = viewport.height / size.height;
    const toWorld = (rect: DOMRect) => ({
      x: (rect.left + rect.width / 2 - size.width / 2) * pxToWorldX,
      y: -(rect.top + rect.height / 2 - size.height / 2) * pxToWorldY,
      // world size of the largest sphere that fits the box
      fit: Math.min(rect.width * pxToWorldX, rect.height * pxToWorldY),
    });

    const heroEl = anchors.current.hero;
    if (!heroEl) return;
    const hero = toWorld(heroEl.getBoundingClientRect());
    // The cluster is ~6.4 units wide and ~3.2 tall in its own space.
    const heroRect = heroEl.getBoundingClientRect();
    const clusterUnit = Math.min(
      (heroRect.width * pxToWorldX) / 7.4,
      (heroRect.height * pxToWorldY) / 4.1
    );

    const rawScroll = clamp01(window.scrollY / (window.innerHeight * 0.8));
    const follow = 1 - Math.exp(-delta * 9);

    MODELS.forEach((model, i) => {
      const group = groups.current[i];
      const anchorEl = anchors.current[model.id];
      if (!group || !anchorEl) return;

      const rect = anchorEl.getBoundingClientRect();
      const home = toWorld(rect);

      // spread: 0 = clustered in the hero, 1 = fanned out to the screen edge
      const spread = smooth(clamp01((rawScroll - i * 0.04) / 0.7));
      // dock: 0 = waiting at the edge, 1 = parked beside its own section
      const homeCenterPx = rect.top + rect.height / 2;
      const dock = smooth(
        clamp01((size.height * 1.12 - homeCenterPx) / (size.height * 0.5))
      );

      const cx = hero.x + (model.cluster[0] - 0.55) * clusterUnit;
      const cy = hero.y + model.cluster[1] * clusterUnit;
      const cz = model.cluster[2] * clusterUnit;
      const clusterScale = clusterUnit * model.clusterScale * 0.92;
      const homeScale = home.fit / 2.9;

      // Wait just past the screen edge so nothing floats over the copy.
      const narrow = size.width < 900;
      // (2.1× keeps even the widest model fully past the edge on phones.)
      const fx = model.fan[0] * (narrow ? 2.1 : 1.45) * (viewport.width / 2);
      const fy = model.fan[1] * (viewport.height / 2);
      const fanScale = viewport.height * 0.062;

      // gentle idle float
      const bob = reducedMotion ? 0 : Math.sin(now * 0.9 + i * 1.7) * 0.06;

      const wx = THREE.MathUtils.lerp(cx, fx, spread);
      const wy = THREE.MathUtils.lerp(cy, fy, spread);
      const wz = THREE.MathUtils.lerp(cz, -1.2, spread);
      const waitScale = THREE.MathUtils.lerp(clusterScale, fanScale, spread);

      target.set(
        THREE.MathUtils.lerp(wx, home.x, dock),
        THREE.MathUtils.lerp(wy, home.y, dock) + bob * (0.6 + dock),
        THREE.MathUtils.lerp(wz, 0, dock)
      );
      let scale = THREE.MathUtils.lerp(waitScale, homeScale, dock);

      // entrance: fly in from a wide ring and pop to size, staggered
      const intro = reducedMotion ? 1 : clamp01((sinceStart - 0.15 - i * 0.11) / 1.25);
      if (intro < 1) {
        const e = smooth(intro);
        const angle = (i / MODELS.length) * Math.PI * 2 + 0.6;
        const far = (1 - e) * viewport.width * 0.75;
        target.x += Math.cos(angle) * far;
        target.y += Math.sin(angle) * far * 0.6;
        target.z -= (1 - e) * 6;
        scale *= Math.max(0.0001, easeOutBack(intro));
        group.position.copy(target);
      } else {
        group.position.lerp(target, follow);
      }
      group.scale.setScalar(scale);

      // rotation: slow showcase sway + a turn tied to its trip through the viewport
      const through = (rect.top + rect.height / 2 - size.height / 2) / size.height;
      const sway = reducedMotion ? 0 : Math.sin(now * 0.55 + i * 1.3) * 0.38;
      const introSpin = (1 - smooth(intro)) * Math.PI * 1.5;
      group.rotation.y = sway + introSpin + dock * through * 1.5 + spread * (1 - dock) * 0.5;
      group.rotation.x = (reducedMotion ? 0 : Math.sin(now * 0.4 + i) * 0.1) + dock * through * 0.35;
    });
  });

  return (
    <>
      {MODELS.map((model, i) => (
        <group
          key={model.id}
          ref={(el) => {
            groups.current[i] = el;
          }}
          scale={0.0001}
        >
          {model.node}
        </group>
      ))}
    </>
  );
}

export default function StageScene() {
  const reducedMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-10"
      style={{ contain: "strict" }}
    >
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 10], fov: 35, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={0.75} />
        <directionalLight position={[4, 6, 6]} intensity={2.2} />
        <directionalLight position={[-6, -2, 3]} intensity={0.8} color="#FFD98A" />
        <pointLight position={[0, -3, 5]} intensity={16} color="#FF375C" />
        {/* Procedural studio lighting — no HDR download */}
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={3} position={[0, 5, 2]} scale={[12, 4, 1]} rotation={[Math.PI / 2, 0, 0]} />
          <Lightformer form="rect" intensity={2} position={[-6, 1, 2]} scale={[3, 8, 1]} rotation={[0, Math.PI / 2, 0]} color="#FFD3DB" />
          <Lightformer form="rect" intensity={2} position={[6, 0, 2]} scale={[3, 8, 1]} rotation={[0, -Math.PI / 2, 0]} color="#FFD9EC" />
          <Lightformer form="circle" intensity={1.5} position={[0, -5, 3]} scale={6} rotation={[-Math.PI / 2, 0, 0]} color="#FFE3A8" />
        </Environment>
        <StageModels reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
