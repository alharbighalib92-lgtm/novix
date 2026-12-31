"use client";

import { createContext, useContext, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, Line } from "@react-three/drei";
import type { Line2 } from "three-stdlib";
import * as THREE from "three";

/* The journey film's drawing kit: strokes that write themselves, fills, labels, and the objects several stations share. */

export type FilmClock = { phase: "intro" | "play" | "end"; chapter: number; t: number };

export const PAPER = "#ffffff";
export const INK = "#000000";
export const VIOLET = "#6b2cf5";
export const LAV = "#e3d8ff";
export const SOFT = "#b9a2ff";
export const GAP = 15;

export type P = [number, number, number];
export type Film = { clock: RefObject<FilmClock>; station: number; tags: string[]; rtl: boolean; reduce: boolean; host: RefObject<HTMLDivElement | null> };
export const FilmCtx = createContext<Film | null>(null);
export function useFilm() {
  const f = useContext(FilmCtx);
  if (!f) throw new Error("Film elements must sit inside a station");
  return f;
}

/** Inside a mirrored group, x runs the other way: used for right-to-left layouts. */
export const MirrorCtx = createContext(false);
export function Mirror({ on, children }: { on: boolean; children: ReactNode }) {
  return <MirrorCtx.Provider value={on}>{children}</MirrorCtx.Provider>;
}
export const fx = (p: P, flip: boolean): P => (flip ? [-p[0], p[1], p[2]] : p);

export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const ease = (x: number) => 1 - Math.pow(1 - x, 3);

/** How far an element that starts `at` seconds into its chapter has drawn, 0..1. */
export function kOf(c: FilmClock, station: number, at: number, dur: number) {
  if (c.phase === "end" || c.chapter > station) return 1;
  if (c.phase === "intro" || c.chapter < station) return 0;
  return ease(clamp((c.t - at) / dur));
}

export function stationAt(i: number, rtl: boolean) {
  return new THREE.Vector3((rtl ? -1 : 1) * i * GAP, 0, i % 2 ? -3.5 : 0);
}

/* ---------------------------------- shapes ---------------------------------- */

export function rr(w: number, h: number, r = 0, cx = 0, cy = 0): P[] {
  const pts: P[] = [[cx, cy - h / 2, 0]];
  const R = Math.min(r, w / 2, h / 2);
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  if (R <= 0) {
    pts.push([x1, y0, 0], [x1, y1, 0], [x0, y1, 0], [x0, y0, 0]);
  } else {
    const arc = (ax: number, ay: number, a0: number) => {
      for (let i = 0; i <= 6; i++) {
        const a = a0 + (i / 6) * (Math.PI / 2);
        pts.push([ax + Math.cos(a) * R, ay + Math.sin(a) * R, 0]);
      }
    };
    arc(x1 - R, y0 + R, -Math.PI / 2);
    arc(x1 - R, y1 - R, 0);
    arc(x0 + R, y1 - R, Math.PI / 2);
    arc(x0 + R, y0 + R, Math.PI);
  }
  pts.push([cx, y0, 0]);
  return pts;
}

export function arc(r: number, a0: number, a1: number, cx = 0, cy = 0, seg = 56): P[] {
  const pts: P[] = [];
  for (let i = 0; i <= seg; i++) {
    const a = a0 + (i / seg) * (a1 - a0);
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0]);
  }
  return pts;
}
export const circle = (r: number, cx = 0, cy = 0) => arc(r, -Math.PI / 2, Math.PI * 1.5, cx, cy, 64);
export const ln = (...pts: [number, number][]): P[] => pts.map(([x, y]) => [x, y, 0]);

/** A circle drawn by hand: a little wobble, and a second lap that doesn't quite meet the first. */
export function sketchy(r: number, cx: number, cy: number, seed: number): P[] {
  const pts: P[] = [];
  for (let i = 0; i <= 110; i++) {
    const a = (i / 80) * Math.PI * 2 + seed;
    const wob = 1 + Math.sin(a * 3 + seed * 7) * 0.05 + Math.sin(a * 7 + seed) * 0.025 + (i > 80 ? 0.06 : 0);
    pts.push([cx + Math.cos(a) * r * wob, cy + Math.sin(a) * r * wob * 0.94, 0]);
  }
  return pts;
}

export function cubeEdges(w: number, h: number, d: number): P[] {
  const x = w / 2;
  const y = h / 2;
  const z = d / 2;
  const v: P[] = [
    [-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z],
    [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z],
  ];
  const e = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  return e.flatMap(([a, b]) => [v[a], v[b]]);
}

/* -------------------------------- primitives -------------------------------- */

export function Stroke({
  pts,
  at = 0,
  dur = 1,
  color = INK,
  width = 1.25,
  opacity = 1,
  segments = false,
}: {
  pts: P[];
  at?: number;
  dur?: number;
  color?: string;
  width?: number;
  opacity?: number;
  segments?: boolean;
}) {
  const { clock, station } = useFilm();
  const flip = useContext(MirrorCtx);
  const ref = useRef<Line2>(null);
  const pts2 = useMemo(() => (flip ? pts.map((q) => fx(q, true)) : pts), [pts, flip]);
  const len = useMemo(() => {
    let s = 0;
    for (let i = 1; i < pts.length; i++) {
      const [a, b, c] = pts[i - 1];
      const [d, e, f] = pts[i];
      s += Math.hypot(d - a, e - b, f - c);
    }
    return Math.max(s, 1e-3);
  }, [pts]);
  useFrame(() => {
    const o = ref.current;
    if (!o) return;
    const k = kOf(clock.current, station, at, dur);
    o.visible = k > 0.002;
    o.material.dashOffset = len * (1 - k);
  });
  return (
    <Line
      ref={ref}
      points={pts2}
      segments={segments}
      color={color}
      lineWidth={width}
      dashed
      dashSize={len}
      gapSize={len * 1.05}
      transparent
      opacity={opacity}
      depthWrite={false}
    />
  );
}

export function roundedShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const R = Math.min(r, w / 2, h / 2);
  s.moveTo(x + R, y);
  s.lineTo(x + w - R, y);
  s.quadraticCurveTo(x + w, y, x + w, y + R);
  s.lineTo(x + w, y + h - R);
  s.quadraticCurveTo(x + w, y + h, x + w - R, y + h);
  s.lineTo(x + R, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - R);
  s.lineTo(x, y + R);
  s.quadraticCurveTo(x, y, x + R, y);
  return s;
}

export function Fill({
  w,
  h,
  r = 0.06,
  color = PAPER,
  at = 0,
  dur = 0.7,
  opacity = 1,
  position = [0, 0, -0.01],
  pop = false,
  shape,
  map,
  order,
}: {
  w?: number;
  h?: number;
  r?: number;
  color?: string;
  at?: number;
  dur?: number;
  opacity?: number;
  position?: P;
  pop?: boolean;
  shape?: P[];
  map?: THREE.Texture | null;
  order?: number;
}) {
  const { clock, station } = useFilm();
  const flip = useContext(MirrorCtx);
  const geo = useMemo(() => {
    if (shape) return new THREE.ShapeGeometry(new THREE.Shape(shape.map(([x, y]) => new THREE.Vector2(flip ? -x : x, y))), 1);
    const g = new THREE.ShapeGeometry(roundedShape(w ?? 1, h ?? 1, r), 6);
    // UVs across the box, for logo faces.
    const pos = g.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = pos.getX(i) / (w ?? 1) + 0.5;
      uv[i * 2 + 1] = pos.getY(i) / (h ?? 1) + 0.5;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return g;
  }, [w, h, r, shape, flip]);
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    const k = kOf(clock.current, station, at, dur);
    if (mat.current) {
      mat.current.opacity = opacity * k;
      mat.current.depthWrite = opacity >= 0.9 && k > 0.98;
    }
    if (mesh.current) {
      mesh.current.visible = k > 0.002;
      if (pop) mesh.current.scale.setScalar(0.6 + 0.4 * k);
    }
  });
  return (
    <mesh ref={mesh} geometry={geo} position={fx(position, flip)} renderOrder={order ?? (color === PAPER && !map ? -2 : -1)}>
      <meshBasicMaterial ref={mat} color={map ? "#ffffff" : color} map={map ?? null} transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

export const Z_RANGE = [10, 0];
export // left: 0 because an absolute box in a right-to-left page would otherwise start from its right edge, and sit a whole label too far left.
const NO_POINTER = { pointerEvents: "none", left: 0 } as const;

/** A label that floats beside its object while the chapter plays. */
export function Tag({ i, position, at = 1 }: { i: number; position: P; at?: number }) {
  const { clock, station, tags, host } = useFilm();
  const el = useRef<HTMLDivElement>(null);
  useFrame(() => {
    const d = el.current;
    if (!d) return;
    const c = clock.current;
    const on = c.phase === "play" && c.chapter === station;
    const k = on ? ease(clamp((c.t - at) / 0.6)) : 0;
    d.style.opacity = String(k);
    d.style.transform = `translateY(${(1 - k) * 8}px)`;
  });
  if (!tags[i]) return null;
  return (
    <Html position={position} center zIndexRange={Z_RANGE} style={NO_POINTER} portal={host as RefObject<HTMLElement>}>
      <div
        ref={el}
        style={{ opacity: 0 }}
        className="flex items-center gap-2 whitespace-nowrap rounded-full border border-ink/10 bg-paper/95 px-3.5 py-1.5 text-[12.5px] font-medium text-ink shadow-[0_8px_24px_-12px_rgba(40,20,90,0.45)]"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-violet" aria-hidden="true" />
        {tags[i]}
      </div>
    </Html>
  );
}

/** Moves its children in as the chapter reaches `at`: dropping from above, rising, or swinging round. */
export function Motion({
  at,
  dur = 1,
  from = [0, 1.2, 0],
  spin = 0,
  children,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: {
  at: number;
  dur?: number;
  from?: P;
  spin?: number;
  children: ReactNode;
  position?: P;
  rotation?: P;
}) {
  const { clock, station } = useFilm();
  const flip = useContext(MirrorCtx);
  const g = useRef<THREE.Group>(null);
  const s = flip ? -1 : 1;
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const k = 1 - kOf(clock.current, station, at, dur);
    o.position.set(s * (position[0] + from[0] * k), position[1] + from[1] * k, position[2] + from[2] * k);
    o.rotation.set(rotation[0], s * (rotation[1] + spin * k), s * rotation[2]);
  });
  return (
    <group ref={g} position={fx(position, flip)} rotation={[rotation[0], s * rotation[1], s * rotation[2]]}>
      {children}
    </group>
  );
}

/** A gentle idle float, so the scene never looks frozen. */
export function Float({ children, amp = 0.08, speed = 1, phase = 0, position = [0, 0, 0], rotation = [0, 0, 0] }: { children: ReactNode; amp?: number; speed?: number; phase?: number; position?: P; rotation?: P }) {
  const g = useRef<THREE.Group>(null);
  const { reduce } = useFilm();
  useFrame((s) => {
    if (!g.current || reduce) return;
    const t = s.clock.elapsedTime * speed + phase;
    g.current.position.y = position[1] + Math.sin(t) * amp;
    g.current.rotation.y = rotation[1] + Math.sin(t * 0.7) * 0.06;
  });
  return (
    <group ref={g} position={position} rotation={rotation}>
      {children}
    </group>
  );
}

/* ------------------------------ shared objects ------------------------------ */

export const RING = circle(3.3);
export const TICKS = (() => {
  const p: P[] = [];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r1 = i % 6 === 0 ? 3.78 : 3.58;
    p.push([Math.cos(a) * 3.46, Math.sin(a) * 3.46, 0], [Math.cos(a) * r1, Math.sin(a) * r1, 0]);
  }
  return p;
})();

export function Base() {
  return (
    <group rotation-x={-Math.PI / 2} position-y={0.01}>
      <Stroke pts={RING} dur={1.6} opacity={0.28} />
      <Stroke pts={TICKS} dur={2} opacity={0.22} segments />
    </group>
  );
}

export const LAP_OUT = rr(5, 3.15, 0.14);
export const LAP_IN = rr(4.72, 2.87, 0.06);
export const LAP_BASE = rr(5.4, 1.9, 0.12);
export const LAP_KEYS = rr(4.5, 0.95, 0.05, 0, 0.25);
export const LAP_PAD = rr(1.4, 0.55, 0.06, 0, -0.55);

export function Laptop({ at = 0, children }: { at?: number; children?: ReactNode }) {
  return (
    <group>
      <group position={[0, 0.04, 0.95]} rotation-x={-Math.PI / 2}>
        <Fill w={5.4} h={1.9} r={0.12} at={at} opacity={0.85} />
        <Stroke pts={LAP_BASE} at={at} dur={1} width={1.4} />
        <Stroke pts={LAP_KEYS} at={at + 0.3} opacity={0.4} />
        <Stroke pts={LAP_PAD} at={at + 0.4} opacity={0.4} />
      </group>
      <group position={[0, 0.06, 0]} rotation-x={-0.12}>
        <group position-y={1.62}>
          <Fill w={5} h={3.15} r={0.14} at={at} opacity={1} position={[0, 0, -0.02]} />
          <Stroke pts={LAP_OUT} at={at} dur={1.1} width={1.6} />
          <Stroke pts={LAP_IN} at={at + 0.25} opacity={0.35} />
          {children}
        </group>
      </group>
    </group>
  );
}

export const PH_OUT = rr(1.3, 2.62, 0.2);
export const PH_IN = rr(1.14, 2.46, 0.13);
export const PH_ISL = rr(0.34, 0.09, 0.045, 0, 1.1);

export function Phone({ at = 0, children }: { at?: number; children?: ReactNode }) {
  return (
    <group>
      <Fill w={1.3} h={2.62} r={0.2} at={at} opacity={1} position={[0, 0, -0.02]} />
      <Stroke pts={PH_OUT} at={at} dur={1} width={1.6} />
      <Stroke pts={PH_IN} at={at + 0.2} opacity={0.35} />
      <Stroke pts={PH_ISL} at={at + 0.4} opacity={0.6} />
      {children}
    </group>
  );
}

/* The store layout drawn on a laptop screen (local coords of the 4.72 x 2.87 screen). */
export const SF = {
  nav: ln([-2.36, 1.12], [2.36, 1.12]),
  logo: circle(0.09, -2.05, 1.29),
  links: [ln([0.75, 1.29], [1.05, 1.29]), ln([1.25, 1.29], [1.55, 1.29]), ln([1.75, 1.29], [2.05, 1.29])],
  text: [ln([-2.05, 0.74], [-0.35, 0.74]), ln([-2.05, 0.48], [-0.75, 0.48]), ln([-2.05, 0.22], [-0.6, 0.22]), ln([-2.05, 0.08], [-0.95, 0.08])],
  img: rr(1.95, 1.25, 0.06, 1.1, 0.45),
  cross: [ln([0.125, -0.175], [2.075, 1.075]), ln([0.125, 1.075], [2.075, -0.175])],
  cards: [-1.55, 0, 1.55].map((x) => ({
    x,
    box: rr(1.38, 0.9, 0.06, x, -0.86),
    t1: ln([x - 0.59, -1.06], [x + 0.1, -1.06]),
    t2: ln([x - 0.59, -1.19], [x - 0.2, -1.19]),
  })),
};

export function Storefront({ at = 0, filled = false }: { at?: number; filled?: boolean }) {
  const { rtl } = useFilm();
  return (
    <Mirror on={rtl}>
    <group position-z={0.005}>
      <Stroke pts={SF.nav} at={at} opacity={0.5} />
      <Stroke pts={SF.logo} at={at + 0.1} width={1.6} />
      {SF.links.map((p, i) => (
        <Stroke key={i} pts={p} at={at + 0.2 + i * 0.1} dur={0.4} opacity={0.6} />
      ))}
      {SF.text.map((p, i) => (
        <Stroke key={i} pts={p} at={at + 0.5 + i * 0.15} dur={0.6} width={i < 2 ? 2.6 : 1.2} opacity={i < 2 ? 1 : 0.5} />
      ))}
      <Fill w={0.8} h={0.22} r={0.11} color={VIOLET} at={at + 1.2} pop position={[-1.65, -0.16, 0]} />
      <Stroke pts={SF.img} at={at + 0.8} dur={1} />
      {filled ? (
        <Fill w={1.95} h={1.25} r={0.06} color={LAV} at={at + 1.2} position={[1.1, 0.45, -0.005]} />
      ) : (
        SF.cross.map((p, i) => <Stroke key={i} pts={p} at={at + 1.4 + i * 0.15} dur={0.6} opacity={0.3} />)
      )}
      {SF.cards.map((c, i) => (
        <group key={i}>
          <Stroke pts={c.box} at={at + 1.6 + i * 0.25} dur={0.8} />
          <Fill w={1.18} h={0.42} r={0.04} color={filled ? (i === 1 ? SOFT : LAV) : LAV} at={at + 1.9 + i * 0.25} position={[c.x, -0.72, -0.005]} opacity={filled ? 1 : 0.7} />
          <Stroke pts={c.t1} at={at + 2.1 + i * 0.25} dur={0.4} width={1.8} />
          <Stroke pts={c.t2} at={at + 2.2 + i * 0.25} dur={0.4} opacity={0.5} />
        </group>
      ))}
    </group>
    </Mirror>
  );
}

export const PS = {
  head: ln([-0.42, 0.92], [0.42, 0.92]),
  img: rr(0.98, 0.7, 0.05, 0, 0.42),
  t1: ln([-0.49, -0.04], [0.2, -0.04]),
  t2: ln([-0.49, -0.15], [-0.05, -0.15]),
  c1: rr(0.98, 0.42, 0.05, 0, -0.52),
  c2: rr(0.98, 0.42, 0.05, 0, -1.0),
};

export function PhoneStore({ at = 0 }: { at?: number }) {
  return (
    <group position-z={0.005}>
      <Stroke pts={PS.head} at={at} opacity={0.5} />
      <Fill w={0.98} h={0.7} r={0.05} color={LAV} at={at + 0.3} position={[0, 0.42, -0.005]} opacity={0.8} />
      <Stroke pts={PS.img} at={at + 0.2} />
      <Stroke pts={PS.t1} at={at + 0.6} width={2.2} dur={0.4} />
      <Stroke pts={PS.t2} at={at + 0.7} opacity={0.5} dur={0.4} />
      <Stroke pts={PS.c1} at={at + 0.9} />
      <Stroke pts={PS.c2} at={at + 1.1} />
      <Fill w={0.98} h={0.18} r={0.09} color={VIOLET} at={at + 1.4} pop position={[0, -0.27, 0]} />
    </group>
  );
}

/** The leaf mark used across the brand film: the lens where two circles overlap, with a dot at its heart. */
export const LEAF_A = arc(1.1, -Math.PI / 3, Math.PI / 3, -0.55, 0, 40);
export const LEAF_B = arc(1.1, (2 * Math.PI) / 3, (4 * Math.PI) / 3, 0.55, 0, 40);
export const LEAF_FILL = [...LEAF_A, ...LEAF_B];

export function Mark({ at = 0, scale = 1, color = VIOLET, width = 2.6, fill = 0.12, dot = true }: { at?: number; scale?: number; color?: string; width?: number; fill?: number; dot?: boolean }) {
  return (
    <group scale={scale} rotation-z={Math.PI / 4}>
      <Fill shape={LEAF_FILL} color={color} at={at + 0.8} opacity={fill} position={[0, 0, -0.005]} />
      <Stroke pts={LEAF_A} at={at} dur={0.9} color={color} width={width} />
      <Stroke pts={LEAF_B} at={at + 0.35} dur={0.9} color={color} width={width} />
      {dot && <Fill w={0.32} h={0.32} r={0.16} color={color} at={at + 1.1} pop position={[0, 0, 0]} />}
    </group>
  );
}

export function Bubble({ at = 0 }: { at?: number }) {
  return (
    <group>
      <Fill w={1.9} h={1.05} r={0.5} at={at} opacity={1} />
      <Stroke pts={BUBBLE} at={at} dur={1} width={1.4} />
      <Stroke pts={BUBBLE_TAIL} at={at + 0.6} dur={0.4} width={1.4} />
      {[-0.4, 0, 0.4].map((x, i) => (
        <Fill key={i} w={0.18} h={0.18} r={0.09} color={VIOLET} at={at + 0.9 + i * 0.25} pop position={[x, 0, 0]} />
      ))}
    </group>
  );
}
export const BUBBLE = rr(1.9, 1.05, 0.5);
export const BUBBLE_TAIL = ln([0.35, -0.52], [0.7, -0.85], [0.6, -0.48]);

export const TEST_ROWS = [0.62, 0.2, -0.22, -0.64];
export const TEST_DOT = TEST_ROWS.map((y) => circle(0.085, -0.36, y));
export const TEST_LINE = TEST_ROWS.map((y) => ln([-0.18, y], [0.4, y]));
export const TEST_TICK = TEST_ROWS.map((y) => ln([-0.42, y], [-0.37, y - 0.05], [-0.29, y + 0.06]));
export const TEST_TITLE = ln([-0.42, 0.95], [0.15, 0.95]);
export function Scan({ at }: { at: number }) {
  const { clock, station } = useFilm();
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!g.current) return;
    const c = clock.current;
    const on = c.phase === "play" && c.chapter === station && c.t > at;
    g.current.visible = on;
    if (on) g.current.position.y = 1.1 - (((c.t - at) / 1.6) % 1) * 2.2;
  });
  return (
    <group ref={g} visible={false}>
      <Fill w={1.12} h={0.025} r={0} color={VIOLET} at={0} opacity={0.85} position={[0, 0, 0.01]} order={1} />
      <Fill w={1.12} h={0.3} r={0} color={VIOLET} at={0} opacity={0.08} position={[0, 0.15, 0.008]} />
    </group>
  );
}

/** A test list ticking itself off on a phone screen. */
export function PhoneChecks() {
  return (
    <group position-z={0.005}>
      <Stroke pts={TEST_TITLE} at={0.6} width={2.4} dur={0.4} />
      {TEST_ROWS.map((_, i) => (
        <group key={i}>
          <Stroke pts={TEST_DOT[i]} at={0.8 + i * 0.15} dur={0.4} opacity={0.6} />
          <Stroke pts={TEST_LINE[i]} at={0.9 + i * 0.15} dur={0.4} opacity={0.45} />
          <Fill w={0.17} h={0.17} r={0.085} color={VIOLET} at={1.8 + i * 0.75} pop position={[-0.36, TEST_ROWS[i], -0.002]} />
          <Stroke pts={TEST_TICK[i]} at={1.9 + i * 0.75} dur={0.3} color={PAPER} width={1.8} />
        </group>
      ))}
      <Scan at={1.2} />
    </group>
  );
}

export const PENCIL = rr(0.2, 2.1, 0.02);
export const PENCIL_TIP = ln([-0.1, -1.05], [0, -1.45], [0.1, -1.05]);
export const PENCIL_BAND = ln([-0.1, 0.75], [0.1, 0.75]);

export function Pencil() {
  return (
    <>
      <Stroke pts={PENCIL} at={0.3} dur={0.8} width={1.4} />
      <Stroke pts={PENCIL_TIP} at={0.8} dur={0.4} width={1.4} />
      <Stroke pts={PENCIL_BAND} at={0.9} dur={0.3} />
      <Fill w={0.2} h={0.35} r={0.02} color={VIOLET} at={1} position={[0, 0.88, -0.004]} />
    </>
  );
}

export const ICONS = (() => {
  const out: [number, number][] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push([-0.34 + c * 0.34, 0.6 - r * 0.38]);
  return out;
})();
export const ICON = rr(0.24, 0.24, 0.07);

/** A phone home screen with the new app's icon among the others. */
export function HomeScreen({ at = 2.6 }: { at?: number }) {
  return (
    <group position-z={0.005}>
      {ICONS.map(([x, y], i) =>
        i === 4 ? (
          <group key={i} position={[x, y, 0]}>
            <Fill w={0.3} h={0.3} r={0.09} color={VIOLET} at={at + 1} pop />
            <Mark at={at + 1.3} scale={0.085} width={1.3} color={PAPER} fill={0} dot={false} />
          </group>
        ) : (
          <group key={i} position={[x, y, 0]}>
            <Stroke pts={ICON} at={at + 0.4 + i * 0.06} dur={0.3} opacity={0.3} />
          </group>
        ),
      )}
    </group>
  );
}
