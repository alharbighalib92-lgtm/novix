"use client";

import { createContext, memo, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Grid, Html, Line } from "@react-three/drei";
import type { Line2 } from "three-stdlib";
import * as THREE from "three";
import type { ChapterKind, Journey } from "@/lib/journeys";
import type { Platform } from "@/lib/types";
import { pick } from "@/lib/i18n";
import type { Locale } from "@/lib/types";

/*
 * The journey film: one long line-drawn landscape, a station per chapter, joined by a violet path.
 * Everything is drawn as single strokes that "write themselves" when their chapter plays.
 * The page owns the clock (so the captions work even without WebGL); the scene only reads it.
 */

export type FilmClock = { phase: "intro" | "play" | "end"; chapter: number; t: number };

const PAPER = "#ffffff";
const INK = "#000000";
const VIOLET = "#6b2cf5";
const LAV = "#e3d8ff";
const SOFT = "#b9a2ff";
const GAP = 15;

type P = [number, number, number];
type Film = { clock: RefObject<FilmClock>; station: number; tags: string[]; rtl: boolean; reduce: boolean; host: RefObject<HTMLDivElement | null> };
const FilmCtx = createContext<Film | null>(null);
function useFilm() {
  const f = useContext(FilmCtx);
  if (!f) throw new Error("Film elements must sit inside a station");
  return f;
}

/** Inside a mirrored group, x runs the other way: used for right-to-left layouts. */
const MirrorCtx = createContext(false);
function Mirror({ on, children }: { on: boolean; children: ReactNode }) {
  return <MirrorCtx.Provider value={on}>{children}</MirrorCtx.Provider>;
}
const fx = (p: P, flip: boolean): P => (flip ? [-p[0], p[1], p[2]] : p);

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => 1 - Math.pow(1 - x, 3);

/** How far an element that starts `at` seconds into its chapter has drawn, 0..1. */
function kOf(c: FilmClock, station: number, at: number, dur: number) {
  if (c.phase === "end" || c.chapter > station) return 1;
  if (c.phase === "intro" || c.chapter < station) return 0;
  return ease(clamp((c.t - at) / dur));
}

export function stationAt(i: number, rtl: boolean) {
  return new THREE.Vector3((rtl ? -1 : 1) * i * GAP, 0, i % 2 ? -3.5 : 0);
}

/* ---------------------------------- shapes ---------------------------------- */

function rr(w: number, h: number, r = 0, cx = 0, cy = 0): P[] {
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

function arc(r: number, a0: number, a1: number, cx = 0, cy = 0, seg = 56): P[] {
  const pts: P[] = [];
  for (let i = 0; i <= seg; i++) {
    const a = a0 + (i / seg) * (a1 - a0);
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0]);
  }
  return pts;
}
const circle = (r: number, cx = 0, cy = 0) => arc(r, -Math.PI / 2, Math.PI * 1.5, cx, cy, 64);
const ln = (...pts: [number, number][]): P[] => pts.map(([x, y]) => [x, y, 0]);

/** A circle drawn by hand: a little wobble, and a second lap that doesn't quite meet the first. */
function sketchy(r: number, cx: number, cy: number, seed: number): P[] {
  const pts: P[] = [];
  for (let i = 0; i <= 110; i++) {
    const a = (i / 80) * Math.PI * 2 + seed;
    const wob = 1 + Math.sin(a * 3 + seed * 7) * 0.05 + Math.sin(a * 7 + seed) * 0.025 + (i > 80 ? 0.06 : 0);
    pts.push([cx + Math.cos(a) * r * wob, cy + Math.sin(a) * r * wob * 0.94, 0]);
  }
  return pts;
}

function cubeEdges(w: number, h: number, d: number): P[] {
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

function Stroke({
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

function roundedShape(w: number, h: number, r: number) {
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

function Fill({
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

const Z_RANGE = [10, 0];
const NO_POINTER = { pointerEvents: "none" } as const;

/** A label that floats beside its object while the chapter plays. */
function Tag({ i, position, at = 1 }: { i: number; position: P; at?: number }) {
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
function Motion({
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
function Float({ children, amp = 0.08, speed = 1, phase = 0, position = [0, 0, 0], rotation = [0, 0, 0] }: { children: ReactNode; amp?: number; speed?: number; phase?: number; position?: P; rotation?: P }) {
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

const RING = circle(3.3);
const TICKS = (() => {
  const p: P[] = [];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r1 = i % 6 === 0 ? 3.78 : 3.58;
    p.push([Math.cos(a) * 3.46, Math.sin(a) * 3.46, 0], [Math.cos(a) * r1, Math.sin(a) * r1, 0]);
  }
  return p;
})();

function Base() {
  return (
    <group rotation-x={-Math.PI / 2} position-y={0.01}>
      <Stroke pts={RING} dur={1.6} opacity={0.28} />
      <Stroke pts={TICKS} dur={2} opacity={0.22} segments />
    </group>
  );
}

const LAP_OUT = rr(5, 3.15, 0.14);
const LAP_IN = rr(4.72, 2.87, 0.06);
const LAP_BASE = rr(5.4, 1.9, 0.12);
const LAP_KEYS = rr(4.5, 0.95, 0.05, 0, 0.25);
const LAP_PAD = rr(1.4, 0.55, 0.06, 0, -0.55);

function Laptop({ at = 0, children }: { at?: number; children?: ReactNode }) {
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

const PH_OUT = rr(1.3, 2.62, 0.2);
const PH_IN = rr(1.14, 2.46, 0.13);
const PH_ISL = rr(0.34, 0.09, 0.045, 0, 1.1);

function Phone({ at = 0, children }: { at?: number; children?: ReactNode }) {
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
const SF = {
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

function Storefront({ at = 0, filled = false }: { at?: number; filled?: boolean }) {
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

const PS = {
  head: ln([-0.42, 0.92], [0.42, 0.92]),
  img: rr(0.98, 0.7, 0.05, 0, 0.42),
  t1: ln([-0.49, -0.04], [0.2, -0.04]),
  t2: ln([-0.49, -0.15], [-0.05, -0.15]),
  c1: rr(0.98, 0.42, 0.05, 0, -0.52),
  c2: rr(0.98, 0.42, 0.05, 0, -1.0),
};

function PhoneStore({ at = 0 }: { at?: number }) {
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
const LEAF_A = arc(1.1, -Math.PI / 3, Math.PI / 3, -0.55, 0, 40);
const LEAF_B = arc(1.1, (2 * Math.PI) / 3, (4 * Math.PI) / 3, 0.55, 0, 40);
const LEAF_FILL = [...LEAF_A, ...LEAF_B];

function Mark({ at = 0, scale = 1, color = VIOLET, width = 2.6, fill = 0.12, dot = true }: { at?: number; scale?: number; color?: string; width?: number; fill?: number; dot?: boolean }) {
  return (
    <group scale={scale} rotation-z={Math.PI / 4}>
      <Fill shape={LEAF_FILL} color={color} at={at + 0.8} opacity={fill} position={[0, 0, -0.005]} />
      <Stroke pts={LEAF_A} at={at} dur={0.9} color={color} width={width} />
      <Stroke pts={LEAF_B} at={at + 0.35} dur={0.9} color={color} width={width} />
      {dot && <Fill w={0.32} h={0.32} r={0.16} color={color} at={at + 1.1} pop position={[0, 0, 0]} />}
    </group>
  );
}

function Bubble({ at = 0 }: { at?: number }) {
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
const BUBBLE = rr(1.9, 1.05, 0.5);
const BUBBLE_TAIL = ln([0.35, -0.52], [0.7, -0.85], [0.6, -0.48]);

/* --------------------------------- stations --------------------------------- */

const SHEET = rr(2.6, 3.4, 0.12);
const SHEET_LINES = [ln([-0.95, 1.25], [0.55, 1.25]), ln([-0.95, 0.85], [0.95, 0.85]), ln([-0.95, 0.64], [0.7, 0.64]), ln([-0.95, 0.43], [0.35, 0.43])];
const CHECK_Y = [-0.1, -0.55, -1.0];
const CHECK_BOX = CHECK_Y.map((y) => rr(0.24, 0.24, 0.05, -0.92, y));
const CHECK_LINE = CHECK_Y.map((y) => ln([-0.66, y], [0.9, y]));
const CHECK_TICK = CHECK_Y.map((y) => ln([-1.0, y], [-0.94, y - 0.07], [-0.8, y + 0.1]));
const TARGET = [circle(0.95), circle(0.62), circle(0.3)];
const CROSS = [ln([-1.2, 0], [1.2, 0]), ln([0, -1.2], [0, 1.2])];

function Brief() {
  return (
    <>
      <Float position={[0, 1.95, 0]} amp={0.05}>
        <Fill w={2.6} h={3.4} r={0.12} opacity={1} />
        <Stroke pts={SHEET} dur={1.2} width={1.5} />
        {SHEET_LINES.map((p, i) => (
          <Stroke key={i} pts={p} at={0.6 + i * 0.15} dur={0.5} width={i === 0 ? 2.6 : 1.2} opacity={i === 0 ? 1 : 0.5} />
        ))}
        {CHECK_Y.map((_, i) => (
          <group key={i}>
            <Stroke pts={CHECK_BOX[i]} at={1.2 + i * 0.2} dur={0.4} />
            <Stroke pts={CHECK_LINE[i]} at={1.3 + i * 0.2} dur={0.5} opacity={0.45} />
            <Stroke pts={CHECK_TICK[i]} at={2.4 + i * 0.8} dur={0.4} color={VIOLET} width={2.6} />
          </group>
        ))}
        <Tag i={0} position={[0.9, 1.95, 0]} at={1} />
      </Float>
      <Float position={[-3.2, 2.7, 0.8]} phase={1.4}>
        <Bubble at={0.8} />
        <Tag i={1} position={[0, 0.85, 0]} at={1.6} />
      </Float>
      <Float position={[3.2, 1.75, 0.5]} phase={2.6}>
        {TARGET.map((p, i) => (
          <Stroke key={i} pts={p} at={1.4 + i * 0.25} dur={0.9} opacity={0.4 + i * 0.25} />
        ))}
        {CROSS.map((p, i) => (
          <Stroke key={i} pts={p} at={2 + i * 0.2} dur={0.5} opacity={0.3} />
        ))}
        <Fill w={0.2} h={0.2} r={0.1} color={VIOLET} at={2.8} pop position={[0, 0, 0]} />
        <Tag i={2} position={[0, 1.35, 0]} at={2.2} />
      </Float>
    </>
  );
}

function Design() {
  return (
    <>
      <Laptop at={0}>
        <Storefront at={0.5} />
      </Laptop>
      <Float position={[3.35, 1.4, 1.3]} rotation={[0, -0.35, 0]} phase={1}>
        <Phone at={1.6}>
          <PhoneStore at={2.2} />
        </Phone>
        <Tag i={1} position={[0, 1.65, 0]} at={2.4} />
      </Float>
      <Tag i={0} position={[-1.4, 3.55, 0]} at={1.2} />
      <Tag i={2} position={[0, 0.5, 0.6]} at={3.2} />
    </>
  );
}

const TILE: Record<Platform, { src: string; box: string; w: number; h: number }> = {
  salla: { src: "/brands/salla.png", box: "#ffffff", w: 1.1, h: 1.1 * (330 / 588) },
  zid: { src: "/brands/zid.jpg", box: "#a874f7", w: 1.5, h: 1.5 },
  shopify: { src: "/brands/shopify.png", box: "#ffffff", w: 0.95, h: 0.95 },
};
const TILE_FRAME = rr(1.5, 1.5, 0.34);
const PAGE = rr(4.4, 3.2, 0.1);
const PAGE_HEAD = ln([-2.2, 1.25], [2.2, 1.25]);
const PILLS = [-1.45, -0.45, 0.55].map((x) => rr(0.85, 0.26, 0.13, x, 0.92));
const CARD = rr(1.2, 0.95, 0.07);
const CARD_T1 = ln([-0.5, -0.24], [0.15, -0.24]);
const CARD_T2 = ln([-0.5, -0.36], [-0.15, -0.36]);
const CARD_AT = [
  [-1.35, 0.15],
  [0, 0.15],
  [1.35, 0.15],
  [-1.35, -0.92],
  [0, -0.92],
  [1.35, -0.92],
];

function PlatformTile({ platform, at }: { platform: Platform; at: number }) {
  const f = TILE[platform];
  const tex = useMemo(() => {
    const t = new THREE.TextureLoader().load(f.src);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [f.src]);
  // The Zid file is a full purple square, so it fills the tile; the others sit on white.
  return (
    <group>
      <Fill w={1.5} h={1.5} r={0.34} color={f.box} at={at} opacity={1} pop />
      <Fill w={f.w} h={f.h} r={platform === "zid" ? 0.34 : 0} map={tex} at={at + 0.3} pop position={[0, 0, 0.004]} />
      <Stroke pts={TILE_FRAME} at={at} dur={0.9} width={1.5} />
    </group>
  );
}

function Build({ platform }: { platform: Platform }) {
  const { rtl } = useFilm();
  return (
    <>
      <Float position={[-2.95, 2.45, 1.1]} rotation={[0, 0.3, 0]} amp={0.1}>
        <PlatformTile platform={platform} at={0.2} />
        <Tag i={2} position={[0, 1.05, 0]} at={4.4} />
      </Float>
      <group position={[0.65, 1.95, 0]} rotation-x={-0.08}>
        <Fill w={4.4} h={3.2} r={0.1} opacity={1} position={[0, 0, -0.02]} at={0.6} />
        <Stroke pts={PAGE} at={0.6} dur={1.2} width={1.5} />
        <Mirror on={rtl}>
          <Stroke pts={PAGE_HEAD} at={1.1} opacity={0.5} />
          {PILLS.map((p, i) => (
            <Stroke key={i} pts={p} at={1.3 + i * 0.15} dur={0.5} opacity={0.7} />
          ))}
          {CARD_AT.map(([x, y], i) => (
            <Motion key={i} at={1.8 + i * 0.32} dur={0.8} position={[x, y, 0.01]} from={[0, 1.6, 0.6]}>
              <Fill w={1.2} h={0.95} r={0.07} at={1.8 + i * 0.32} opacity={1} position={[0, 0, -0.004]} />
              <Stroke pts={CARD} at={1.8 + i * 0.32} dur={0.6} />
              <Fill w={1.04} h={0.46} r={0.05} color={i === 1 ? SOFT : LAV} at={2 + i * 0.32} position={[0, 0.16, 0]} />
              <Stroke pts={CARD_T1} at={2.2 + i * 0.32} dur={0.3} width={1.8} />
              <Stroke pts={CARD_T2} at={2.25 + i * 0.32} dur={0.3} opacity={0.5} />
            </Motion>
          ))}
        </Mirror>
        <Tag i={0} position={[0, 1.95, 0]} at={1.2} />
        <Tag i={1} position={[1.6, -1.95, 0.4]} at={3} />
      </group>
    </>
  );
}

const CARD_PAY = rr(2.5, 1.56, 0.14);
const CHIP = rr(0.38, 0.29, 0.06, -0.78, 0.22);
const DIGITS = [-0.95, -0.4, 0.15, 0.7].map((x) => ln([x - 0.17, -0.22], [x + 0.17, -0.22]));
const ROUTE: P[] = (() => {
  const c = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.9, 0.02, 1.9),
    new THREE.Vector3(0.6, 0.02, 2.5),
    new THREE.Vector3(1.9, 0.02, 1.1),
    new THREE.Vector3(3.1, 0.02, -0.4),
  ]);
  return c.getPoints(60).map((v) => [v.x, v.y, v.z] as P);
})();
const ROUTE_CURVE = new THREE.CatmullRomCurve3(ROUTE.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
const BOX = cubeEdges(0.72, 0.6, 0.6);
const BOX_TAPE = ln([-0.36, 0.3], [0.36, 0.3]);
const PIN = [...arc(0.34, -0.35, Math.PI + 0.35, 0, 0, 40), [0, -0.78, 0] as P, [Math.cos(-0.35) * 0.34, Math.sin(-0.35) * 0.34, 0] as P];

function Parcel({ at }: { at: number }) {
  const { clock, station } = useFilm();
  const g = useRef<THREE.Group>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!g.current) return;
    const k = kOf(clock.current, station, at, 2.6);
    ROUTE_CURVE.getPointAt(k, v);
    g.current.position.set(v.x, 0.32, v.z);
  });
  return (
    <group ref={g} position={[ROUTE[0][0], 0.32, ROUTE[0][2]]}>
      <Stroke pts={BOX} at={at - 0.8} dur={0.8} segments width={1.4} />
      <group position-z={0.301}>
        <Stroke pts={BOX_TAPE} at={at - 0.2} dur={0.3} color={VIOLET} width={2} />
      </group>
    </group>
  );
}

function Pay() {
  return (
    <>
      <Motion at={0.2} dur={1.6} position={[-1.5, 2.45, 0.3]} spin={1.4} from={[0, 0.5, 0]}>
        <Float amp={0.06}>
          <Fill w={2.5} h={1.56} r={0.14} color={VIOLET} at={0.2} opacity={1} />
          <Stroke pts={CARD_PAY} at={0.2} dur={1} color={VIOLET} width={1.6} />
          <group position-z={0.01}>
            <Stroke pts={CHIP} at={1} dur={0.5} color={PAPER} width={1.4} />
            {DIGITS.map((p, i) => (
              <Stroke key={i} pts={p} at={1.2 + i * 0.12} dur={0.3} color={PAPER} width={2.2} />
            ))}
          </group>
          <Tag i={0} position={[0, 1.1, 0]} at={1.4} />
        </Float>
      </Motion>
      <Stroke pts={ROUTE} at={1.8} dur={1.4} color={VIOLET} width={2} opacity={0.85} />
      <Parcel at={3} />
      <Tag i={1} position={[0.7, 0.75, 2.5]} at={2.8} />
      <Float position={[3.1, 1.25, -0.4]} amp={0.12} speed={1.4}>
        <Fill shape={PIN} color={LAV} at={2.6} opacity={1} position={[0, 0, -0.005]} />
        <Stroke pts={PIN} at={2.6} dur={0.9} width={1.6} />
        <Fill w={0.22} h={0.22} r={0.11} color={VIOLET} at={3.2} pop position={[0, 0, 0]} />
        <Tag i={2} position={[0, 0.85, 0]} at={4.2} />
      </Float>
    </>
  );
}

const TEST_ROWS = [0.62, 0.2, -0.22, -0.64];
const TEST_DOT = TEST_ROWS.map((y) => circle(0.085, -0.36, y));
const TEST_LINE = TEST_ROWS.map((y) => ln([-0.18, y], [0.4, y]));
const TEST_TICK = TEST_ROWS.map((y) => ln([-0.42, y], [-0.37, y - 0.05], [-0.29, y + 0.06]));
const TEST_TITLE = ln([-0.42, 0.95], [0.15, 0.95]);
const GAUGE = arc(0.95, Math.PI, 0, 0, 0, 48);
const GAUGE_TICKS = (() => {
  const p: P[] = [];
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI - (i / 10) * Math.PI;
    p.push([Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0], [Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0]);
  }
  return p;
})();
const NEEDLE = ln([0, 0], [0.7, 0]);

function Scan({ at }: { at: number }) {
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

function Needle({ at }: { at: number }) {
  const { clock, station } = useFilm();
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!g.current) return;
    const k = kOf(clock.current, station, at, 1.4);
    g.current.rotation.z = Math.PI * 0.95 - k * (Math.PI * 0.8);
  });
  return (
    <group ref={g} rotation-z={Math.PI * 0.95}>
      <Stroke pts={NEEDLE} at={at - 0.3} dur={0.3} color={VIOLET} width={2.4} />
    </group>
  );
}

function Test() {
  return (
    <>
      <group position={[0, 1.78, 0.2]} scale={1.25}>
        <Phone at={0}>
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
        </Phone>
      </group>
      <Tag i={0} position={[0, 3.7, 0.2]} at={1} />
      <Float position={[3.1, 1.6, 0.6]} rotation={[0, -0.3, 0]} phase={2}>
        <Stroke pts={GAUGE} at={1.4} dur={1} width={1.6} />
        <Stroke pts={GAUGE_TICKS} at={1.8} dur={0.8} segments opacity={0.5} />
        <Needle at={2.6} />
        <Fill w={0.16} h={0.16} r={0.08} color={INK} at={2.2} pop position={[0, 0, 0.004]} />
        <Tag i={1} position={[0, 1.3, 0]} at={2.8} />
      </Float>
      <group position={[-3.15, 0, 0.9]} rotation-y={0.35} scale={0.48}>
        <Laptop at={0.8}>
          <Storefront at={1.2} filled />
        </Laptop>
        <Tag i={2} position={[0, 3.9, 0]} at={3.6} />
      </group>
    </>
  );
}

const NOTE = rr(2.1, 0.58, 0.18);
const NOTE_T1 = ln([-0.6, 0.08], [0.55, 0.08]);
const NOTE_T2 = ln([-0.6, -0.1], [0.1, -0.1]);
const AXES = ln([-0.9, 0.75], [-0.9, -0.6], [0.95, -0.6]);
const CHART: P[] = ln([-0.8, -0.45], [-0.4, -0.3], [-0.05, -0.38], [0.3, 0.05], [0.6, 0.0], [0.9, 0.55]);

function Launch() {
  return (
    <>
      <Laptop at={0}>
        <Storefront at={0.4} filled />
      </Laptop>
      <Tag i={2} position={[0, 3.7, 0]} at={4.4} />
      <group position={[3.75, 0, 1.4]} rotation-y={-0.35}>
        {[2.95, 2.2, 1.45].map((y, i) => (
          <Motion key={i} at={2 + i * 0.9} dur={0.7} position={[0, y, 0]} from={[0, -0.45, 0]}>
            <Fill w={2.1} h={0.58} r={0.18} at={2 + i * 0.9} opacity={1} />
            <Stroke pts={NOTE} at={2 + i * 0.9} dur={0.6} width={1.4} />
            <Fill w={0.2} h={0.2} r={0.1} color={VIOLET} at={2.2 + i * 0.9} pop position={[-0.78, 0, 0.004]} />
            <Stroke pts={NOTE_T1} at={2.3 + i * 0.9} dur={0.3} width={1.8} />
            <Stroke pts={NOTE_T2} at={2.35 + i * 0.9} dur={0.3} opacity={0.5} />
          </Motion>
        ))}
        <Tag i={0} position={[0, 3.6, 0]} at={2.4} />
      </group>
      <Float position={[-3.6, 1.7, 1.2]} rotation={[0, 0.35, 0]} phase={0.6}>
        <Stroke pts={AXES} at={1.4} dur={0.8} opacity={0.5} />
        <Stroke pts={CHART} at={2.2} dur={2.2} color={VIOLET} width={2.6} />
        {CHART.map(([x, y], i) => (
          <Fill key={i} w={0.1} h={0.1} r={0.05} color={VIOLET} at={2.2 + i * 0.4} pop position={[x, y, 0.002]} />
        ))}
        <Tag i={1} position={[0, 1.15, 0]} at={3} />
      </Float>
    </>
  );
}

/* ---- brand ---- */

const BOARD = rr(4.6, 3.1, 0.1);
const PHOTOS = [
  { x: -1.45, y: 0.62, w: 1.3, h: 0.95, rot: -0.06 },
  { x: 0.1, y: 0.75, w: 1.05, h: 1.25, rot: 0.04 },
  { x: 1.45, y: 0.55, w: 1.1, h: 0.85, rot: -0.03 },
  { x: -1.1, y: -0.75, w: 1.5, h: 1.0, rot: 0.05 },
  { x: 0.75, y: -0.72, w: 1.6, h: 1.05, rot: -0.05 },
].map((p) => ({ ...p, box: rr(p.w, p.h, 0.03), x1: ln([-p.w / 2, -p.h / 2], [p.w / 2, p.h / 2]), x2: ln([-p.w / 2, p.h / 2], [p.w / 2, -p.h / 2]) }));
const RIVAL = rr(1.15, 0.72, 0.08);

function Mood() {
  return (
    <>
      <group position={[0, 1.95, 0]}>
        <Fill w={4.6} h={3.1} r={0.1} opacity={1} position={[0, 0, -0.02]} />
        <Stroke pts={BOARD} dur={1.2} width={1.5} />
        {PHOTOS.map((p, i) => (
          <Motion key={i} at={0.8 + i * 0.35} dur={0.6} position={[p.x, p.y, 0.01]} rotation={[0, 0, p.rot]} from={[0, 0.3, 0.6]}>
            <Fill w={p.w} h={p.h} r={0.03} color={i === 1 ? SOFT : i === 3 ? VIOLET : LAV} at={0.9 + i * 0.35} opacity={i === 3 ? 0.9 : 0.85} />
            <Stroke pts={p.box} at={0.8 + i * 0.35} dur={0.5} />
            {i !== 3 && <Stroke pts={p.x1} at={1.1 + i * 0.35} dur={0.4} opacity={0.25} />}
            {i !== 3 && <Stroke pts={p.x2} at={1.15 + i * 0.35} dur={0.4} opacity={0.25} />}
            <Fill w={0.12} h={0.12} r={0.06} color={INK} at={1 + i * 0.35} pop position={[0, p.h / 2 - 0.09, 0.004]} />
          </Motion>
        ))}
        <Tag i={2} position={[0, 1.85, 0]} at={2.6} />
      </group>
      <Float position={[-3.35, 2.75, 0.8]} phase={1}>
        <Bubble at={0.5} />
        <Tag i={0} position={[0, 0.85, 0]} at={1.2} />
      </Float>
      <group position={[3.4, 0, 0.9]} rotation-y={-0.4}>
        {[2.6, 1.75, 0.9].map((y, i) => (
          <Float key={i} position={[0, y, 0]} phase={i} amp={0.05}>
            <Fill w={1.15} h={0.72} r={0.08} at={1.6 + i * 0.3} opacity={1} />
            <Stroke pts={RIVAL} at={1.6 + i * 0.3} dur={0.6} opacity={0.6} />
            <Stroke pts={circle(0.13, -0.3, 0.08)} at={1.9 + i * 0.3} dur={0.4} opacity={0.6} />
            <Stroke pts={ln([-0.1, 0.1], [0.38, 0.1])} at={2 + i * 0.3} dur={0.3} opacity={0.5} />
            <Stroke pts={ln([-0.1, -0.08], [0.2, -0.08])} at={2.05 + i * 0.3} dur={0.3} opacity={0.35} />
          </Float>
        ))}
        <Tag i={1} position={[0, 3.35, 0]} at={2.2} />
      </group>
    </>
  );
}

const PAD = rr(4.4, 3, 0.06);
const IDEAS = [
  [-1.4, 0.65],
  [0, 0.65],
  [1.4, 0.65],
  [-1.4, -0.65],
  [0, -0.65],
  [1.4, -0.65],
].map(([x, y], i) => ({ x, y, a: sketchy(0.46, x, y, i * 1.7), b: i % 2 ? ln([x - 0.25, y - 0.2], [x, y + 0.28], [x + 0.25, y - 0.2]) : sketchy(0.2, x + 0.05, y - 0.02, i + 3) }));
const PICKED = [0, 2, 4];
const PENCIL = rr(0.2, 2.1, 0.02);
const PENCIL_TIP = ln([-0.1, -1.05], [0, -1.45], [0.1, -1.05]);
const PENCIL_BAND = ln([-0.1, 0.75], [0.1, 0.75]);

function Sketch() {
  const { rtl } = useFilm();
  return (
    <>
      <group position={[0, 1.8, 0]} rotation-x={-0.35}>
        <Fill w={4.4} h={3} r={0.06} opacity={1} position={[0, 0, -0.02]} />
        <Stroke pts={PAD} dur={1.1} width={1.4} />
        <Mirror on={rtl}>
          {IDEAS.map((d, i) => (
            <group key={i}>
              <Stroke pts={d.a} at={0.7 + i * 0.45} dur={0.9} width={1.3} opacity={0.85} />
              <Stroke pts={d.b} at={1 + i * 0.45} dur={0.6} width={1.1} opacity={0.6} />
            </group>
          ))}
          {PICKED.map((i, n) => (
            <Stroke key={i} pts={sketchyRing[n]} at={4 + n * 0.35} dur={0.6} color={VIOLET} width={2.2} />
          ))}
        </Mirror>
        <Tag i={0} position={[-1.2, 1.85, 0]} at={1.2} />
        <Tag i={1} position={[1.2, 1.85, 0]} at={4.2} />
      </group>
      <Float position={[3.2, 1.6, 1.3]} rotation={[0, -0.3, 0.75]} amp={0.12} speed={1.6}>
        <Stroke pts={PENCIL} at={0.3} dur={0.8} width={1.4} />
        <Stroke pts={PENCIL_TIP} at={0.8} dur={0.4} width={1.4} />
        <Stroke pts={PENCIL_BAND} at={0.9} dur={0.3} />
        <Fill w={0.2} h={0.35} r={0.02} color={VIOLET} at={1} position={[0, 0.88, -0.004]} />
      </Float>
    </>
  );
}
const sketchyRing = PICKED.map((i) => sketchy(0.62, IDEAS[i].x, IDEAS[i].y, i * 2.3 + 1));

const GRID_SQ = rr(3.2, 3.2, 0);
const GRID_LINES = [ln([-1.6, 0], [1.6, 0]), ln([0, -1.6], [0, 1.6]), ln([-1.6, -1.6], [1.6, 1.6]), ln([-1.6, 1.6], [1.6, -1.6])];
const GRID_CIRCLES = [circle(1.1, -0.55, 0), circle(1.1, 0.55, 0), circle(1.6), circle(0.55)];

function MarkStation() {
  return (
    <>
      <group position={[0, 1.95, 0]}>
        <Fill w={3.6} h={3.6} r={0.12} opacity={0.9} position={[0, 0, -0.03]} at={0} />
        <group rotation-z={Math.PI / 4}>
          <Stroke pts={GRID_SQ} dur={1} opacity={0.22} />
          {GRID_LINES.map((p, i) => (
            <Stroke key={i} pts={p} at={0.4 + i * 0.15} dur={0.6} opacity={0.18} />
          ))}
          {GRID_CIRCLES.map((p, i) => (
            <Stroke key={i} pts={p} at={0.8 + i * 0.3} dur={1} opacity={0.3} />
          ))}
        </group>
        <group rotation-z={-Math.PI / 4}>
          <Mark at={2.4} width={3} fill={0.14} />
        </group>
        <Tag i={0} position={[-1.3, 2.05, 0]} at={1} />
        <Tag i={1} position={[1.3, 2.05, 0]} at={3.4} />
      </group>
      <Float position={[3.3, 2.5, 0.8]} phase={0.5}>
        <Mark at={3.8} scale={0.32} width={2} fill={0.9} />
      </Float>
      <Float position={[3.3, 1.35, 0.8]} phase={1.5}>
        <Mark at={4.1} scale={0.16} width={1.6} fill={0.9} dot={false} />
      </Float>
      <Float position={[-3.3, 1.9, 0.8]} phase={2.5}>
        <Mark at={4.4} scale={0.55} width={2.2} color={INK} fill={0.9} />
      </Float>
    </>
  );
}

const SWATCHES = [INK, VIOLET, SOFT, LAV, PAPER];
const SWATCH = rr(1.05, 2.8, 0.1, 0, 1.4);
const SPEC = rr(1.6, 1.4, 0.1);
const SPEC_LINES = [0.35, 0.1, -0.15, -0.4].map((y, i) => ln([-0.55, y], [i % 2 ? 0.2 : 0.5, y]));

function FanCard({ i, color }: { i: number; color: string }) {
  const { clock, station } = useFilm();
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!g.current) return;
    const k = kOf(clock.current, station, 1.4, 1.6);
    g.current.rotation.z = (2 - i) * 0.21 * k;
  });
  return (
    <group ref={g} position-z={i * 0.02}>
      <Fill w={1.05} h={2.8} r={0.1} color={color} at={0.3 + i * 0.2} position={[0, 1.4, 0]} />
      <Stroke pts={SWATCH} at={0.3 + i * 0.2} dur={0.6} opacity={color === PAPER ? 1 : 0.15} width={1.3} />
      <Stroke pts={ln([-0.35, 0.3], [0.2, 0.3])} at={1 + i * 0.2} dur={0.3} color={i < 3 ? PAPER : INK} width={1.8} />
      <Stroke pts={ln([-0.35, 0.15], [0.05, 0.15])} at={1.05 + i * 0.2} dur={0.3} color={i < 3 ? PAPER : INK} opacity={0.6} />
    </group>
  );
}

function Color() {
  return (
    <>
      <group position={[-0.3, 0.35, 0]}>
        {SWATCHES.map((c, i) => (
          <FanCard key={i} i={i} color={c} />
        ))}
      </group>
      <Tag i={0} position={[0.6, 3.5, 0.2]} at={2.2} />
      <Tag i={1} position={[-2.1, 3.1, 0.2]} at={2.8} />
      <Float position={[3.2, 1.6, 0.8]} rotation={[0, -0.35, 0]}>
        <Fill w={1.6} h={1.4} r={0.1} opacity={1} />
        <Stroke pts={SPEC} at={2.4} dur={0.7} />
        {SPEC_LINES.map((p, i) => (
          <Stroke key={i} pts={p} at={2.8 + i * 0.15} dur={0.3} width={i === 0 ? 2 : 1.1} opacity={i === 0 ? 1 : 0.5} />
        ))}
        <Fill w={0.22} h={0.22} r={0.11} color={VIOLET} at={3.4} pop position={[0.55, 0.35, 0.004]} />
        <Tag i={2} position={[0, 1.05, 0]} at={3.6} />
      </Float>
    </>
  );
}

function makeTypeTexture() {
  const c = document.createElement("canvas");
  c.width = 1400;
  c.height = 640;
  const x = c.getContext("2d");
  if (!x) return null;
  const css = getComputedStyle(document.documentElement);
  const latin = css.getPropertyValue("--font-unbounded").trim() || "sans-serif";
  const arabic = css.getPropertyValue("--font-readex").trim() || "sans-serif";
  x.fillStyle = INK;
  x.textBaseline = "alphabetic";
  x.direction = "ltr";
  x.font = `500 330px ${latin}`;
  x.fillText("Aa", 60, 470);
  x.fillStyle = VIOLET;
  x.direction = "rtl";
  x.textAlign = "right";
  x.font = `600 360px ${arabic}`;
  x.fillText("أبج", 1360, 470);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const TYPE_GUIDES = [1.0, 0.25, -0.62].map((y) => ln([-2.4, y], [2.4, y]));
const PARA = [0.5, 0.3, 0.1, -0.1, -0.3, -0.5].map((y, i) => ln([-0.6, y], [i === 5 ? 0.1 : 0.6, y]));

function TypeStation() {
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null);
  useEffect(() => {
    let live = true;
    document.fonts.ready.then(() => {
      if (live) setTex(makeTypeTexture());
    });
    return () => {
      live = false;
    };
  }, []);
  return (
    <>
      <group position={[-0.5, 1.95, 0]}>
        <Fill w={5.2} h={2.6} r={0.1} opacity={1} position={[0, 0, -0.02]} />
        {TYPE_GUIDES.map((p, i) => (
          <Stroke key={i} pts={p} at={0.3 + i * 0.2} dur={1} opacity={0.25} />
        ))}
        {tex && <Fill w={4.8} h={2.19} r={0} map={tex} at={1.2} dur={1.2} position={[0, 0.15, 0]} />}
        <Tag i={0} position={[-1.2, 1.65, 0]} at={1.6} />
      </group>
      <Float position={[3.3, 1.7, 0.9]} rotation={[0, -0.35, 0]}>
        <Fill w={1.5} h={1.5} r={0.1} opacity={1} />
        <Stroke pts={rr(1.5, 1.5, 0.1)} at={2.2} dur={0.6} />
        {PARA.map((p, i) => (
          <Stroke key={i} pts={p} at={2.6 + i * 0.12} dur={0.3} opacity={0.55} />
        ))}
        <Tag i={1} position={[0, 1.05, 0]} at={3} />
      </Float>
    </>
  );
}

const BIZ = rr(2.2, 1.25, 0.08);
const BIZ_LINES = [ln([0.05, 0.12], [0.85, 0.12]), ln([0.05, -0.08], [0.6, -0.08]), ln([0.05, -0.28], [0.7, -0.28])];
const BAG: P[] = ln([-1, -1.1], [1, -1.1], [0.85, 0.85], [-0.85, 0.85], [-1, -1.1]);
const HANDLE = arc(0.42, 0, Math.PI, 0, 0.85, 30);
const ICONS = (() => {
  const out: [number, number][] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push([-0.34 + c * 0.34, 0.6 - r * 0.38]);
  return out;
})();
const ICON = rr(0.24, 0.24, 0.07);

function Apply() {
  return (
    <>
      <Float position={[-3.2, 1.75, 0.9]} rotation={[0, 0.35, 0]}>
        <Fill w={2.2} h={1.25} r={0.08} opacity={1} />
        <Stroke pts={BIZ} at={0.3} dur={0.8} width={1.5} />
        <group position={[-0.55, 0, 0.005]}>
          <Mark at={1} scale={0.26} width={1.8} fill={0.9} />
        </group>
        {BIZ_LINES.map((p, i) => (
          <Stroke key={i} pts={p} at={1.4 + i * 0.12} dur={0.3} width={i === 0 ? 1.8 : 1} opacity={i === 0 ? 1 : 0.5} />
        ))}
        <Tag i={0} position={[0, 0.95, 0]} at={1.2} />
      </Float>
      <group position={[0, 1.35, 0]}>
        <Fill shape={BAG} color={LAV} at={1.6} opacity={1} position={[0, 0, -0.01]} />
        <Stroke pts={BAG} at={1.4} dur={1} width={1.5} />
        <Stroke pts={HANDLE} at={2} dur={0.6} width={1.5} />
        <Mark at={2.3} scale={0.42} width={2.2} fill={0.9} />
        <Tag i={1} position={[0, 1.75, 0]} at={2.4} />
      </group>
      <Float position={[3.25, 1.4, 1]} rotation={[0, -0.35, 0]} phase={1.2}>
        <Phone at={2.6}>
          <group position-z={0.005}>
            {ICONS.map(([x, y], i) =>
              i === 4 ? (
                <group key={i} position={[x, y, 0]}>
                  <Fill w={0.3} h={0.3} r={0.09} color={VIOLET} at={3.6} pop />
                  <Mark at={3.9} scale={0.085} width={1.3} color={PAPER} fill={0} dot={false} />
                </group>
              ) : (
                <group key={i} position={[x, y, 0]}>
                  <Stroke pts={ICON} at={3 + i * 0.06} dur={0.3} opacity={0.3} />
                </group>
              ),
            )}
          </group>
        </Phone>
        <Tag i={2} position={[0, 1.65, 0]} at={3.8} />
      </Float>
    </>
  );
}

const PAGE_R = rr(1.7, 2.4, 0.05, 0.85, 0);
const PAGE_LINES = [0.8, 0.6, 0.4, 0.0, -0.2, -0.4, -0.6].map((y, i) => ln([0.25, y], [i % 3 === 2 ? 1.1 : 1.45, y]));
const SWATCH_ROW = [0.4, 0.75, 1.1].map((x) => rr(0.28, 0.28, 0.05, x, -0.95));
const FILE = ln([-0.4, -0.5], [0.4, -0.5], [0.4, 0.3], [0.2, 0.5], [-0.4, 0.5], [-0.4, -0.5]);
const FILE_FOLD = ln([0.2, 0.5], [0.2, 0.3], [0.4, 0.3]);

function Cover({ at }: { at: number }) {
  const { clock, station } = useFilm();
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!g.current) return;
    const k = kOf(clock.current, station, at, 1.6);
    g.current.rotation.y = -k * Math.PI * 0.9;
  });
  return (
    <group ref={g} position-z={0.02}>
      <Fill w={1.7} h={2.4} r={0.05} color={VIOLET} at={0.2} position={[0.85, 0, 0]} />
      <group position={[0.85, 0.2, 0.01]}>
        <Mark at={0.6} scale={0.38} width={2} color={PAPER} fill={0} />
      </group>
    </group>
  );
}

function Guide() {
  const { rtl } = useFilm();
  return (
    <>
      <group position={[0, 1.95, 0]} rotation-y={rtl ? 0.25 : -0.25}>
        <Fill w={1.7} h={2.4} r={0.05} at={0.2} position={[0.85, 0, -0.01]} opacity={1} />
        <Stroke pts={PAGE_R} at={0.2} dur={0.8} width={1.4} />
        {PAGE_LINES.map((p, i) => (
          <Stroke key={i} pts={p} at={2.6 + i * 0.12} dur={0.3} width={i === 0 ? 2.2 : 1} opacity={i === 0 ? 1 : 0.5} />
        ))}
        {SWATCH_ROW.map((p, i) => (
          <group key={i}>
            <Fill w={0.28} h={0.28} r={0.05} color={[VIOLET, SOFT, INK][i]} at={3.4 + i * 0.15} pop position={[[0.4, 0.75, 1.1][i], -0.95, 0]} />
          </group>
        ))}
        <Cover at={1.2} />
      </group>
      <Tag i={0} position={[0, 3.6, 0]} at={2.4} />
      <group position={[3.3, 1.5, 0.9]} rotation-y={-0.35}>
        {[0, 1, 2].map((i) => (
          <Motion key={i} at={3.2 + i * 0.35} dur={0.6} position={[i * 0.22 - 0.22, i * 0.22 - 0.2, i * 0.05]} from={[0.6, 0, 0]}>
            <Fill shape={FILE} at={3.2 + i * 0.35} opacity={1} position={[0, 0, -0.004]} />
            <Stroke pts={FILE} at={3.2 + i * 0.35} dur={0.5} width={1.4} />
            <Stroke pts={FILE_FOLD} at={3.4 + i * 0.35} dur={0.2} />
            <Fill w={0.5} h={0.12} r={0.06} color={i === 2 ? VIOLET : LAV} at={3.5 + i * 0.35} position={[0, -0.25, 0.003]} />
          </Motion>
        ))}
        <Tag i={1} position={[0, 1.35, 0]} at={4} />
      </group>
    </>
  );
}

function Station({ kind, platform }: { kind: ChapterKind; platform: Platform }) {
  switch (kind) {
    case "brief":
      return <Brief />;
    case "design":
      return <Design />;
    case "build":
      return <Build platform={platform} />;
    case "pay":
      return <Pay />;
    case "test":
      return <Test />;
    case "launch":
      return <Launch />;
    case "mood":
      return <Mood />;
    case "sketch":
      return <Sketch />;
    case "mark":
      return <MarkStation />;
    case "color":
      return <Color />;
    case "type":
      return <TypeStation />;
    case "apply":
      return <Apply />;
    case "guide":
      return <Guide />;
  }
}

/* ------------------------------- path & camera ------------------------------ */

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  if (x) {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(107,44,245,0.9)");
    g.addColorStop(0.25, "rgba(107,44,245,0.35)");
    g.addColorStop(1, "rgba(107,44,245,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
}

/** How far along the whole path the film is, 0..1. */
function along(c: FilmClock, n: number) {
  if (c.phase === "end") return 1;
  if (c.phase === "intro" || n < 2) return 0;
  return clamp((c.chapter - 1 + ease(clamp(c.t / 1.8))) / (n - 1));
}

function Path({ clock, n, rtl }: { clock: RefObject<FilmClock>; n: number; rtl: boolean }) {
  const curve = useMemo(() => {
    const pts = Array.from({ length: n }, (_, i) => stationAt(i, rtl).setY(0.03));
    return new THREE.CatmullRomCurve3(pts, false, "centripetal");
  }, [n, rtl]);
  const pts = useMemo(() => curve.getSpacedPoints(Math.max(2, n * 40)).map((v) => [v.x, v.y, v.z] as P), [curve, n]);
  const len = useMemo(() => curve.getLength(), [curve]);
  const line = useRef<Line2>(null);
  const spark = useRef<THREE.Group>(null);
  const glow = useMemo(() => glowTexture(), []);
  const u = useRef(0);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame((s, dt) => {
    const want = along(clock.current, n);
    u.current += (want - u.current) * (1 - Math.exp(-dt * 3));
    if (Math.abs(want - u.current) < 1e-4 || clock.current.phase === "intro") u.current = want;
    if (line.current) line.current.material.dashOffset = len * (1 - u.current);
    if (spark.current) {
      curve.getPointAt(clamp(u.current), v);
      spark.current.position.set(v.x, 0.12, v.z);
      spark.current.scale.setScalar(1 + Math.sin(s.clock.elapsedTime * 3) * 0.08);
    }
  });
  if (n < 2) return null;
  return (
    <>
      <Line points={pts} color={INK} lineWidth={1} transparent opacity={0.12} dashed dashSize={0.25} gapSize={0.25} depthWrite={false} />
      <Line ref={line} points={pts} color={VIOLET} lineWidth={2.4} dashed dashSize={len} gapSize={len * 1.05} transparent depthWrite={false} />
      <group ref={spark}>
        <sprite scale={1.8}>
          <spriteMaterial map={glow} transparent depthWrite={false} />
        </sprite>
        <mesh>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshBasicMaterial color={VIOLET} />
        </mesh>
      </group>
    </>
  );
}

function Rig({ clock, n, rtl, preview, reduce }: { clock: RefObject<FilmClock>; n: number; rtl: boolean; preview: boolean; reduce: boolean }) {
  const pos = useRef<THREE.Vector3 | null>(null);
  const look = useRef(new THREE.Vector3());
  const tmp = useRef({ target: new THREE.Vector3(), want: new THREE.Vector3() });
  useFrame((s, dt) => {
    const camera = s.camera as THREE.PerspectiveCamera;
    const { size, scene } = s;
    const c = clock.current;
    const aspect = size.width / Math.max(size.height, 1);
    const narrow = aspect < 1;
    const fov = narrow ? 46 : 30;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const T = reduce ? 0 : s.clock.elapsedTime;
    const { target, want } = tmp.current;
    const overview = preview || c.phase === "end";
    if (overview) {
      const a = stationAt(0, rtl);
      const b = stationAt(n - 1, rtl);
      target.copy(a).add(b).multiplyScalar(0.5).setY(preview ? 0.5 : 0.5 + Math.abs(b.x - a.x) * 0.07);
      const half = Math.abs(b.x - a.x) / 2 + (preview ? 5.5 : 6);
      const tanH = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect;
      const d = half / tanH;
      const sw = Math.sin(T * 0.08) * 0.18;
      want.set(target.x + Math.sin(sw) * d * 0.9, target.y + d * 0.42, target.z + Math.cos(sw) * d * 0.9);
    } else {
      const i = c.phase === "intro" ? 0 : c.chapter;
      // The caption sits at the bottom on the reading side, so the scene leans the other way.
      const side = rtl ? 1 : -1;
      target.copy(stationAt(i, rtl));
      if (narrow) target.setY(-1.4);
      else target.set(target.x + side * 1.4, 1.35, target.z);
      const a = side * 0.3 + Math.sin(T * 0.16) * 0.12;
      const d = narrow ? 21 : 13.6;
      const lift = c.phase === "intro" ? 7 : 0;
      want.set(target.x + Math.sin(a) * (d + lift), target.y + 2.2 + lift, target.z + Math.cos(a) * (d + lift));
    }
    if (!pos.current) {
      pos.current = want.clone();
      look.current.copy(target);
    }
    const k = reduce ? 1 : 1 - Math.exp(-dt * (overview && !preview ? 0.9 : 1.5));
    pos.current.lerp(want, k);
    look.current.lerp(target, k);
    camera.position.copy(pos.current);
    camera.lookAt(look.current);
    const f = scene.fog as THREE.Fog | null;
    if (f) {
      const far = overview ? pos.current.distanceTo(target) + 60 : 46;
      const near = overview ? far * 0.55 : 20;
      f.far += (far - f.far) * k;
      f.near += (near - f.near) * k;
    }
  });
  return null;
}

/* ---------------------------------- canvas ---------------------------------- */

export default memo(function JourneyFilm({
  journey,
  clock,
  locale,
  preview = false,
  running = true,
  reduce = false,
  className,
}: {
  journey: Journey;
  clock: RefObject<FilmClock>;
  locale: Locale;
  preview?: boolean;
  running?: boolean;
  reduce?: boolean;
  className?: string;
}) {
  const rtl = locale === "ar";
  const n = journey.chapters.length;
  const platform: Platform = journey.id === "brand" ? "salla" : journey.id;
  // Labels mount into this box from the start, so they never have to move once the canvas connects.
  const host = useRef<HTMLDivElement>(null);
  return (
    <div ref={host} className={className} aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        frameloop={running ? "always" : "demand"}
        camera={{ fov: 30, near: 0.1, far: 600, position: [0, 20, 40] }}
        flat
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[PAPER]} />
        <fog attach="fog" args={[PAPER, 20, 46]} />
        <Grid
          position={[0, -0.005, 0]}
          infiniteGrid
          cellSize={1}
          sectionSize={5}
          cellThickness={0.6}
          sectionThickness={0.9}
          cellColor="#eeeaf8"
          sectionColor="#ddd3fb"
          fadeDistance={preview ? 160 : 70}
          fadeStrength={1.4}
          followCamera={false}
        />
        <Rig clock={clock} n={n} rtl={rtl} preview={preview} reduce={reduce} />
        <Path clock={clock} n={n} rtl={rtl} />
        {journey.chapters.map((ch, i) => (
          <FilmCtx.Provider key={`${journey.id}-${i}`} value={{ clock, station: i, rtl, reduce, host, tags: preview ? [] : ch.tags.map((t) => pick(t, locale)) }}>
            <group position={stationAt(i, rtl)}>
              <Base />
              <Station kind={ch.kind} platform={platform} />
            </group>
          </FilmCtx.Provider>
        ))}
      </Canvas>
    </div>
  );
});
