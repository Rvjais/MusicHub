"use client";

import { RoundedBox } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";

/**
 * Stylised, fully procedural 3D instruments (no external model files, so
 * nothing to download and nothing that can 404). Each one is modelled to fit
 * inside a sphere of radius ~1.3 around its own origin.
 */

/** Exact logo rose and gold. */
const ROSE = "#FF375C";
const INK = "#1F171B";
const GOLD = "#FCB404";
const CREAM = "#F6E9CF";

function Gloss({ color, rough = 0.28 }: { color: string; rough?: number }) {
  return (
    <meshPhysicalMaterial
      color={color}
      roughness={rough}
      metalness={0.08}
      clearcoat={1}
      clearcoatRoughness={0.18}
    />
  );
}

function Metal({ color = "#DED9DB", rough = 0.22 }: { color?: string; rough?: number }) {
  return <meshStandardMaterial color={color} roughness={rough} metalness={0.92} />;
}

/* ------------------------------ Microphone ------------------------------ */
export function Microphone() {
  return (
    <group rotation={[0.15, 0, -0.5]} position={[0.1, -0.05, 0]}>
      {/* handle */}
      <mesh position={[0, -0.55, 0]}>
        <cylinderGeometry args={[0.17, 0.125, 1.5, 40]} />
        <Gloss color={ROSE} />
      </mesh>
      <mesh position={[0, -1.31, 0]}>
        <cylinderGeometry args={[0.125, 0.11, 0.06, 40]} />
        <Metal />
      </mesh>
      {/* switch */}
      <mesh position={[0, -0.3, 0.155]}>
        <boxGeometry args={[0.06, 0.2, 0.04]} />
        <Metal color="#17110F" rough={0.4} />
      </mesh>
      {/* collar */}
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.23, 0.18, 0.16, 40]} />
        <Metal />
      </mesh>
      {/* grille */}
      <mesh position={[0, 0.72, 0]}>
        <sphereGeometry args={[0.43, 40, 40]} />
        <meshStandardMaterial color="#352B30" roughness={0.45} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <sphereGeometry args={[0.44, 22, 16]} />
        <meshStandardMaterial color="#D4CDD0" wireframe metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.44, 0.032, 16, 64]} />
        <Metal />
      </mesh>
    </group>
  );
}

/* ------------------------------ Headphones ------------------------------ */
export function Headphones() {
  return (
    <group rotation={[0.1, 0.5, 0.08]} position={[0, -0.25, 0]} scale={1.12}>
      {/* band */}
      <mesh>
        <torusGeometry args={[0.78, 0.065, 20, 72, Math.PI]} />
        <Gloss color={INK} rough={0.35} />
      </mesh>
      {/* band cushion */}
      <mesh rotation={[0, 0, Math.PI * 0.28]}>
        <torusGeometry args={[0.775, 0.095, 18, 40, Math.PI * 0.44]} />
        <Gloss color={ROSE} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.78, -0.16, 0]}>
          {/* yoke */}
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.3, 16]} />
            <Metal />
          </mesh>
          {/* cup */}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.37, 0.37, 0.2, 48]} />
            <Gloss color={INK} rough={0.35} />
          </mesh>
          {/* outer cap */}
          <mesh position={[side * 0.11, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.29, 0.33, 0.05, 48]} />
            <Gloss color={ROSE} />
          </mesh>
          <mesh position={[side * 0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.12, 0.12, 0.03, 32]} />
            <Metal />
          </mesh>
          {/* ear cushion */}
          <mesh position={[-side * 0.13, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.27, 0.1, 18, 40]} />
            <meshStandardMaterial color="#141012" roughness={0.75} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* -------------------------------- Guitar -------------------------------- */
export function Guitar() {
  const flat: [number, number, number] = [Math.PI / 2, 0, 0];
  return (
    <group rotation={[0, -0.35, 0.55]} scale={0.7} position={[-0.15, -0.3, 0]}>
      {/* body rim */}
      {(
        [
          [0.64, -0.78],
          [0.42, -0.36],
          [0.47, 0],
        ] as const
      ).map(([r, y]) => (
        <mesh key={y} position={[0, y, 0]} rotation={flat}>
          <cylinderGeometry args={[r, r, 0.22, 56]} />
          <Gloss color="#8A3F12" />
        </mesh>
      ))}
      {/* top plate */}
      {(
        [
          [0.6, -0.78],
          [0.38, -0.36],
          [0.43, 0],
        ] as const
      ).map(([r, y]) => (
        <mesh key={y} position={[0, y, 0.02]} rotation={flat}>
          <cylinderGeometry args={[r, r, 0.22, 56]} />
          <Gloss color="#F0A64B" rough={0.22} />
        </mesh>
      ))}
      {/* sound hole */}
      <mesh position={[0, -0.22, 0.125]} rotation={flat}>
        <cylinderGeometry args={[0.17, 0.17, 0.02, 40]} />
        <meshStandardMaterial color="#120A05" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.22, 0.135]}>
        <torusGeometry args={[0.19, 0.014, 12, 48]} />
        <Metal color={GOLD} />
      </mesh>
      {/* bridge */}
      <mesh position={[0, -0.92, 0.15]}>
        <boxGeometry args={[0.42, 0.08, 0.05]} />
        <Gloss color="#3B1E0C" />
      </mesh>
      {/* neck */}
      <mesh position={[0, 1.0, 0.08]}>
        <boxGeometry args={[0.16, 1.5, 0.09]} />
        <Gloss color="#3B1E0C" rough={0.4} />
      </mesh>
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} position={[0, 0.38 + i * 0.165, 0.13]}>
          <boxGeometry args={[0.16, 0.012, 0.012]} />
          <Metal />
        </mesh>
      ))}
      {/* headstock + tuners */}
      <mesh position={[0, 1.93, 0.07]}>
        <boxGeometry args={[0.25, 0.4, 0.08]} />
        <Gloss color="#8A3F12" />
      </mesh>
      {[-1, 1].flatMap((side) =>
        [0, 1, 2].map((i) => (
          <mesh
            key={`${side}-${i}`}
            position={[side * 0.16, 1.8 + i * 0.12, 0.07]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.03, 0.03, 0.08, 12]} />
            <Metal />
          </mesh>
        ))
      )}
      {/* strings */}
      {[-0.045, -0.015, 0.015, 0.045].map((x) => (
        <mesh key={x} position={[x, 0.42, 0.15]}>
          <cylinderGeometry args={[0.005, 0.005, 2.7, 6]} />
          <Metal color="#FAF6F7" />
        </mesh>
      ))}
    </group>
  );
}

/* --------------------------- Flute (bansuri) ---------------------------- */
export function Flute() {
  return (
    <group rotation={[0.25, 0.3, -0.95]}>
      <mesh>
        <cylinderGeometry args={[0.08, 0.075, 2.6, 36]} />
        <Gloss color="#E0AE5C" rough={0.3} />
      </mesh>
      {/* bamboo nodes */}
      {[-0.95, -0.1, 0.72].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.08, 0.012, 10, 36]} />
          <meshStandardMaterial color="#9C6B26" roughness={0.6} />
        </mesh>
      ))}
      {/* thread bindings */}
      {(
        [
          [1.2, ROSE],
          [1.08, GOLD],
          [-1.2, ROSE],
        ] as const
      ).map(([y, c]) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.087, 0.087, 0.09, 36]} />
          <Gloss color={c} />
        </mesh>
      ))}
      {/* blow hole + finger holes */}
      {[0.9, 0.3, 0.08, -0.14, -0.36, -0.58, -0.8].map((y, i) => (
        <mesh key={y} position={[0, y, 0.074]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[i === 0 ? 0.036 : 0.027, i === 0 ? 0.036 : 0.027, 0.02, 20]} />
          <meshStandardMaterial color="#2A1A07" roughness={0.95} />
        </mesh>
      ))}
      {/* tassel */}
      <mesh position={[0.02, 1.02, -0.16]} rotation={[0.5, 0, 0]}>
        <coneGeometry args={[0.07, 0.28, 16]} />
        <Gloss color={ROSE} rough={0.6} />
      </mesh>
    </group>
  );
}

/* --------------------------------- Dhol --------------------------------- */
const DHOL_HALF = 0.72;
const dholRadius = (y: number) => 0.46 + 0.13 * Math.cos((y / DHOL_HALF) * (Math.PI / 2));

export function Dhol() {
  const barrel = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 24; i += 1) {
      const y = -DHOL_HALF + (i / 24) * DHOL_HALF * 2;
      pts.push(new THREE.Vector2(dholRadius(y), y));
    }
    return new THREE.LatheGeometry(pts, 56);
  }, []);

  const ropes = useMemo(() => {
    const count = 12;
    return Array.from({ length: count }).map((_, i) => {
      const a0 = (i / count) * Math.PI * 2;
      const a1 = a0 + ((i % 2 === 0 ? 1 : -1) * Math.PI * 2) / count;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 10; s += 1) {
        const t = s / 10;
        const y = -DHOL_HALF + t * DHOL_HALF * 2;
        const a = a0 + (a1 - a0) * t;
        const r = dholRadius(y) + 0.018;
        pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.014, 6, false);
    });
  }, []);

  return (
    <group rotation={[0.35, -0.5, Math.PI / 2 - 0.35]} scale={1.05}>
      <mesh geometry={barrel}>
        <Gloss color="#C0561A" rough={0.3} />
      </mesh>
      {ropes.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color={CREAM} roughness={0.7} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[0, side * DHOL_HALF, 0]}>
          <mesh position={[0, side * 0.015, 0]}>
            <cylinderGeometry args={[0.455, 0.455, 0.04, 56]} />
            <meshStandardMaterial color={CREAM} roughness={0.55} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.47, 0.04, 14, 56]} />
            <Metal color={GOLD} rough={0.3} />
          </mesh>
        </group>
      ))}
      {/* centre band */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.6, 0.022, 12, 56]} />
        <Gloss color={ROSE} />
      </mesh>
    </group>
  );
}

/* ---------------------------- Booking cards ----------------------------- */
function PassCard({
  color,
  accent,
  position,
  rotation,
}: {
  color: string;
  accent: string;
  position: [number, number, number];
  rotation: [number, number, number];
}) {
  const z = 0.032;
  const lineColor = color === "#FFFFFF" ? "#EBD5DA" : "#FFE9ED";
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[1.12, 1.56, 0.055]} radius={0.09} smoothness={4}>
        <Gloss color={color} rough={0.2} />
      </RoundedBox>
      {/* header stripe */}
      <mesh position={[0, 0.5, z]}>
        <boxGeometry args={[0.86, 0.3, 0.012]} />
        <Gloss color={accent} />
      </mesh>
      {/* avatar */}
      <mesh position={[-0.28, 0.08, z]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.014, 32]} />
        <Gloss color={accent} />
      </mesh>
      {/* text lines */}
      {(
        [
          [0.16, 0.13, 0.46],
          [0.1, 0.02, 0.34],
          [0, -0.24, 0.86],
          [-0.11, -0.38, 0.64],
        ] as const
      ).map(([x, y, w]) => (
        <mesh key={y} position={[x, y, z]}>
          <boxGeometry args={[w, 0.06, 0.01]} />
          <meshStandardMaterial color={lineColor} roughness={0.5} />
        </mesh>
      ))}
      {/* confirmed tick */}
      <mesh position={[0.34, -0.58, z + 0.004]}>
        <torusGeometry args={[0.075, 0.022, 12, 32]} />
        <Metal color={color === GOLD ? "#FFFFFF" : GOLD} />
      </mesh>
    </group>
  );
}

export function BookingCards() {
  return (
    <group rotation={[0.1, -0.35, 0]} scale={0.95}>
      <PassCard
        color={GOLD}
        accent="#FFFFFF"
        position={[-0.52, 0.02, -0.14]}
        rotation={[0, 0, 0.3]}
      />
      <PassCard
        color={ROSE}
        accent="#FFFFFF"
        position={[0.5, -0.02, -0.07]}
        rotation={[0, 0, -0.28]}
      />
      <PassCard
        color="#FFFFFF"
        accent={ROSE}
        position={[0, 0.05, 0.06]}
        rotation={[0, 0, 0.02]}
      />
    </group>
  );
}
