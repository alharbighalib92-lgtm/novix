"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { useReducedMotion } from "motion/react";
import { Pause, Play } from "lucide-react";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import { Stage3D } from "./stage";

/** Brand colours: main, second, light ground, and the ink that reads on the main one. */
export interface BrandLook { name: string; line: string; mark: number; a: string; b: string; c: string; ink: string }

const DURATION = 11;
/** The closing lockup: what a visitor who asked for less motion sees. */
const REST = 10;

/* ---------- the marks a customer can pick, and the NOVIX X, as solid pieces on a 100 by 100 sheet ---------- */

const pill = (x: number, y: number, w: number, h: number) => {
  const r = w / 2;
  return `M${x} ${y + r}a${r} ${r} 0 0 1 ${w} 0v${h - w}a${r} ${r} 0 0 1 ${-w} 0Z`;
};
const MARKS: { d: string; main: boolean; turn?: number }[][] = [
  [{ d: "M10 50a40 40 0 0 1 80 0Z", main: true }, { d: "M10 56h80a40 40 0 0 1-40 36 40 40 0 0 1-40-36Z", main: false }],
  [{ d: "M50 6c22 24 32 38 32 54a32 32 0 0 1-64 0C18 44 28 30 50 6Z", main: true }, { d: "M35 62a15 15 0 0 1 30 0a15 15 0 0 1-30 0Z", main: false }],
  [{ d: pill(10, 38, 18, 24), main: false }, { d: pill(32, 18, 18, 64), main: true }, { d: pill(54, 30, 18, 40), main: false }, { d: pill(76, 42, 14, 16), main: true }],
  [0, 90, 180, 270].map((turn) => ({ d: "M50 50C50 26 60 10 78 10c0 22-6 36-28 40Z", main: turn % 180 === 0, turn })),
  // The X of the NOVIX logo: two crossed strokes, one ink, one violet.
  [{ d: "M12.5 0L100 87.5L87.5 100L0 12.5Z", main: true }, { d: "M87.5 0L100 12.5L12.5 100L0 87.5Z", main: false }],
];
export const NOVIX_MARK = MARKS.length - 1;

/** One solid per piece, two units tall in all, centred on the mark. */
export function solids(mark: number) {
  return MARKS[mark].map((piece, i) => {
    const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${piece.d}"/></svg>`);
    const g = new THREE.ExtrudeGeometry(paths.flatMap((p) => SVGLoader.createShapes(p)), { depth: mark === NOVIX_MARK && i ? 13 : 11, bevelEnabled: true, bevelThickness: 2, bevelSize: 1.2, bevelOffset: -1.2, bevelSegments: 5, curveSegments: 28 });
    g.translate(-50, -50, mark === 1 && i === 1 ? 0 : mark === NOVIX_MARK && i ? -6.5 : -5.5);
    g.rotateZ(((piece.turn ?? 0) * Math.PI) / 180);
    // The sheet's y points down. Turning over the x axis keeps every face the right way out.
    g.rotateX(Math.PI);
    if (mark === 1 && i === 1) g.translate(0, 0, 14);
    g.scale(0.02, 0.02, 0.02);
    return g;
  });
}

/* ---------- pictures drawn for the lettering and the printed things ---------- */

function picture(w: number, h: number, draw: (x: CanvasRenderingContext2D, font: string, logo: string) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d");
  const css = getComputedStyle(document.documentElement);
  const font = (v: string) => `${css.getPropertyValue(v).trim() || "sans-serif"}, sans-serif`;
  if (x) draw(x, font("--font-readex"), font("--font-unbounded"));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function stamp(x: CanvasRenderingContext2D, mark: number, main: string, second: string, cx0: number, cy0: number, size: number) {
  for (const piece of MARKS[mark]) {
    x.save();
    x.translate(cx0, cy0);
    x.scale(size / 100, size / 100);
    x.rotate(((piece.turn ?? 0) * Math.PI) / 180);
    x.translate(-50, -50);
    x.fillStyle = piece.main ? main : second;
    x.fill(new Path2D(piece.d));
    x.restore();
  }
}

function write(x: CanvasRenderingContext2D, text: string, font: string, weight: number, size: number, px: number, py: number, max: number, color: string) {
  x.font = `${weight} ${size}px ${font}`;
  const w = x.measureText(text).width;
  if (w > max) x.font = `${weight} ${(size * max) / w}px ${font}`;
  x.direction = /[\u0600-\u06ff]/.test(text) ? "rtl" : "ltr"; // keeps the full stop at the end of the line
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = color;
  x.fillText(text, px, py);
}

function usePictures({ name, line, mark, a, b, c, ink }: BrandLook) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    document.fonts.ready.then(() => live && setReady(true));
    return () => { live = false; };
  }, []);
  const set = useMemo(() => {
    const own = mark === NOVIX_MARK; // our own name is set in the logo's typeface
    void ready; // drawn again once the lettering has loaded
    return {
      name: picture(1536, 384, (x, f, u) => write(x, name, own ? u : f, 600, 230, 768, 192, 1440, "#fff")),
      line: picture(1024, 128, (x, f) => write(x, line, f, 500, 74, 512, 64, 980, "#fff")),
      front: picture(1024, 600, (x, f, u) => { stamp(x, mark, a, b, 512, 205, 210); write(x, name, own ? u : f, 600, 104, 512, 400, 800, a); write(x, line, f, 400, 46, 512, 494, 800, a); }),
      back: picture(1024, 600, (x) => { x.globalAlpha = 0.2; for (let i = 0; i < 24; i++) stamp(x, mark, a, a, 100 + (i % 6) * 165, 75 + Math.floor(i / 6) * 150, 92); x.globalAlpha = 1; stamp(x, mark, a, c, 512, 300, 250); }),
      bag: picture(768, 960, (x, f, u) => { stamp(x, mark, a, b, 384, 400, 330); write(x, name, own ? u : f, 600, 120, 384, 690, 620, a); }),
      app: picture(512, 512, (x) => stamp(x, mark, a, c, 256, 256, 300)),
      tileA: picture(256, 256, (x) => stamp(x, mark, ink, b, 128, 128, 160)),
      tileB: picture(256, 256, (x) => stamp(x, mark, a, c, 128, 128, 160)),
      tileC: picture(256, 256, (x) => stamp(x, mark, a, b, 128, 128, 160)),
    };
  }, [name, line, mark, a, b, c, ink, ready]);
  useEffect(() => () => Object.values(set).forEach((t) => t.dispose()), [set]);
  return set;
}
type Pictures = ReturnType<typeof usePictures>;

/* ---------- timing ---------- */

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const seg = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const io = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - (-2 * v + 2) ** 3 / 2);
const out = (v: number) => 1 - (1 - v) ** 4;
const back = (v: number) => 1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2;
const mix = THREE.MathUtils.lerp;
type Clock = React.RefObject<number>;

/* ---------- the parts of the film ---------- */

const PLASTIC = { roughness: 0.42, metalness: 0.02, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 0.4, toneMapped: false } as const;

/** The mark and the name: they come together, leave for the printed things, and return to close. */
function Lockup({ look, art, clock }: { look: BrandLook; art: Pictures; clock: Clock }) {
  const geo = useMemo(() => solids(look.mark), [look.mark]);
  useEffect(() => () => geo.forEach((g) => g.dispose()), [geo]);
  const root = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const pieces = useRef<(THREE.Mesh | null)[]>([]);
  const words = useRef<THREE.Group>(null);
  const small = useRef<THREE.Mesh>(null);
  const letters = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const c = useMemo(() => ({ a: new THREE.Color(look.a), ink: new THREE.Color(look.ink), shade: new THREE.Color(look.b) }), [look.a, look.b, look.ink]);

  useFrame(() => {
    const t = clock.current;
    const closing = t > 7.6;
    const s = closing ? t - 8.1 : t; // the close runs the opening again, faster
    const leave = io(seg(t, 3.7, 4.5));
    const end = io(seg(t, 10.45, 11));
    const flood = closing ? 1 : io(seg(t, 3, 3.6));
    if (root.current) {
      root.current.visible = !(t > 4.55 && t < 8.1);
      root.current.position.set(0, 0.16 + (closing ? 0 : leave * 4.6), closing ? 0 : leave * 2);
      root.current.rotation.x = closing ? 0 : -leave * 1.1;
    }
    if (spin.current) {
      spin.current.rotation.y = closing ? (1 - out(seg(s, 0, 1.5))) * -Math.PI * 1.5 : io(seg(t, 1.5, 2.8)) * Math.PI * 2 + Math.sin(t * 1.4) * 0.12;
      spin.current.scale.setScalar(1 + Math.sin(seg(t, 2.95, 3.35) * Math.PI) * 0.14);
    }
    pieces.current.forEach((m, i) => {
      if (!m) return;
      const k = closing ? out(seg(s, i * 0.08, 0.9 + i * 0.08)) : out(seg(t, 0.1 + i * 0.16, 1.4 + i * 0.16));
      const away = 1 - k + end * 1.1;
      const turn = (i / geo.length) * Math.PI * 2 + 0.7;
      m.position.set(Math.cos(turn) * 4.6 * away, Math.sin(turn) * 3 * away, away * (i % 2 ? 4.2 : -2.5));
      m.rotation.set(away * 3.4, away * (i % 2 ? 4 : -4), away * 2);
      const mat = m.material as THREE.MeshPhysicalMaterial;
      if (MARKS[look.mark][i]?.main) mat.color.copy(c.a).lerp(c.ink, flood);
    });
    const up = closing ? back(seg(s, 0.7, 1.5)) : back(seg(t, 1.9, 2.75));
    if (words.current) {
      words.current.visible = up > 0.01 && end < 0.98;
      words.current.rotation.x = (1 - up) * -1.7 + end * 1.6;
      words.current.position.y = -1.02 - (1 - up) * 0.9;
    }
    letters.current.forEach((m, i) => {
      if (!m) return;
      m.color.copy(c.a).lerp(c.ink, flood);
      if (i < LAYERS - 1) m.color.lerp(c.shade, 0.82);
    });
    if (small.current) {
      const m = small.current.material as THREE.MeshBasicMaterial;
      m.opacity = (closing ? seg(s, 1.3, 1.9) : seg(t, 2.5, 3)) * (1 - seg(end, 0, 0.4));
      m.color.copy(c.a).lerp(c.ink, flood);
    }
  });

  return (
    <group ref={root} scale={1.14}>
      <group ref={spin} position-y={0.55}>
        {geo.map((g, i) => (
          <mesh key={i} geometry={g} ref={(m) => { pieces.current[i] = m; }}>
            <meshPhysicalMaterial color={MARKS[look.mark][i].main ? look.a : look.b} {...PLASTIC} />
          </mesh>
        ))}
      </group>
      <group ref={words}>
        {/* Arabic letters join, so the name is one picture stacked in layers to give it depth. */}
        {Array.from({ length: LAYERS }, (_, i) => (
          <mesh key={i} position-z={(i - LAYERS) * 0.014} renderOrder={i}>
            <planeGeometry args={[4.4, 1.1]} />
            <meshBasicMaterial ref={(m) => { letters.current[i] = m; }} map={art.name} transparent alphaTest={i === LAYERS - 1 ? 0.02 : 0.45} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <mesh ref={small} position={[0, -1.72, 0]}>
        <planeGeometry args={[2.9, 0.3625]} />
        <meshBasicMaterial map={art.line} transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}
const LAYERS = 12;

/** The brand colour floods the light ground, then leaves again at the very end so the film loops. */
function Ground({ look, clock }: { look: BrandLook; clock: Clock }) {
  const disc = useRef<THREE.Mesh>(null);
  const second = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const t = clock.current;
    const gone = io(seg(t, 10.4, 11));
    disc.current?.scale.setScalar(Math.max(0.0001, io(seg(t, 3.05, 3.85)) * (1 - gone)));
    second.current?.scale.setScalar(Math.max(0.0001, io(seg(t, 2.9, 3.7)) * (t < 5 ? 1 : 1 - gone)));
  });
  return (
    <group position-z={-6}>
      <mesh ref={second}><circleGeometry args={[14, 96]} /><meshBasicMaterial color={look.b} toneMapped={false} /></mesh>
      <mesh ref={disc} position-z={0.05}><circleGeometry args={[14, 96]} /><meshBasicMaterial color={look.a} toneMapped={false} /></mesh>
    </group>
  );
}

const print = (map: THREE.Texture) => <meshBasicMaterial map={map} transparent toneMapped={false} depthWrite={false} />;

/** Cards, a bag and an app icon swing up, turn, and drop away. */
function Printed({ look, art, clock }: { look: BrandLook; art: Pictures; clock: Clock }) {
  const all = useRef<THREE.Group>(null);
  const items = useRef<(THREE.Group | null)[]>([]);
  const at: [number, number, number][] = [[-2.15, 0.55, 0], [-1.75, -0.95, 0.7], [0.45, -0.1, 0.1], [2.45, 0.1, 0.4]];
  const lean = [[-0.12, 0.5, 0.14], [-0.2, 0.3, -0.1], [0.05, -0.42, 0], [-0.08, -0.55, -0.06]];
  useFrame(() => {
    const t = clock.current;
    if (!all.current) return;
    all.current.visible = t > 3.8 && t < 7.6;
    all.current.rotation.y = mix(-0.3, 0.3, seg(t, 3.9, 7.4));
    items.current.forEach((g, i) => {
      if (!g) return;
      const come = back(seg(t, 3.95 + i * 0.16, 4.95 + i * 0.16));
      const go = io(seg(t, 6.5 + i * 0.09, 7.2 + i * 0.09));
      const [x, y, z] = at[i];
      g.position.set(x * (1 + go * 0.4), y - (1 - come) * 5 + Math.sin(t * 1.7 + i) * 0.06 + go * 5.2, z);
      g.rotation.set(lean[i][0] + (1 - come) * 1.6 - go, lean[i][1] + (1 - come) * 4.4 + go * 2 + (i === 0 ? io(seg(t, 5.3, 6.2)) * Math.PI * 2 : 0), lean[i][2]);
    });
  });
  const card = (light: boolean) => (
    <>
      <RoundedBox args={[2.2, 1.29, 0.06]} radius={0.028} smoothness={4}><meshPhysicalMaterial color={light ? "#ffffff" : look.b} {...PLASTIC} roughness={0.6} clearcoat={0.2} /></RoundedBox>
      <mesh position-z={0.032}><planeGeometry args={[2.2, 1.29]} />{print(light ? art.front : art.back)}</mesh>
      <mesh position-z={-0.032} rotation-y={Math.PI}><planeGeometry args={[2.2, 1.29]} />{print(light ? art.front : art.back)}</mesh>
    </>
  );
  return (
    <group ref={all}>
      <group ref={(g) => { items.current[0] = g; }}>{card(false)}</group>
      <group ref={(g) => { items.current[1] = g; }}>{card(true)}</group>
      <group ref={(g) => { items.current[2] = g; }}>
        <RoundedBox args={[1.6, 2, 0.62]} radius={0.03} smoothness={3}><meshPhysicalMaterial color={look.c} {...PLASTIC} roughness={0.7} clearcoat={0} /></RoundedBox>
        <mesh position-z={0.314}><planeGeometry args={[1.6, 2]} />{print(art.bag)}</mesh>
        {[0.2, -0.2].map((z) => <mesh key={z} position={[0, 1, z]}><torusGeometry args={[0.36, 0.028, 10, 40, Math.PI]} /><meshPhysicalMaterial color={look.b} {...PLASTIC} /></mesh>)}
      </group>
      <group ref={(g) => { items.current[3] = g; }}>
        <RoundedBox args={[1.35, 1.35, 0.34]} radius={0.16} smoothness={6}><meshPhysicalMaterial color={look.b} {...PLASTIC} /></RoundedBox>
        <mesh position-z={0.174}><planeGeometry args={[1.2, 1.2]} />{print(art.app)}</mesh>
      </group>
    </group>
  );
}

const COLS = 9;
const ROWS = 5;
/** The brand pattern: a wall of tiles that turns over in a wave. */
function Pattern({ look, art, clock }: { look: BrandLook; art: Pictures; clock: Clock }) {
  const tiles = useRef<(THREE.Group | null)[]>([]);
  const all = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.current;
    if (!all.current) return;
    all.current.visible = t > 6.7 && t < 9.2;
    all.current.rotation.set(mix(-0.5, -0.1, seg(t, 6.7, 8.8)), mix(0.45, -0.1, io(seg(t, 6.7, 8.8))), 0.06);
    tiles.current.forEach((g, i) => {
      if (!g) return;
      const wait = ((i % COLS) + Math.floor(i / COLS)) * 0.055;
      const k = out(seg(t, 6.75 + wait, 7.4 + wait));
      const go = io(seg(t, 8 + wait * 0.6, 8.6 + wait * 0.6));
      g.rotation.x = (1 - k) * -Math.PI + go * Math.PI * 0.5;
      g.scale.setScalar(Math.max(0.0001, k * (1 - go)));
    });
  });
  const skin = [{ base: look.b, map: art.tileB }, { base: look.c, map: art.tileC }, { base: look.a, map: art.tileA }];
  return (
    <group ref={all} position-z={-1.6}>
      {Array.from({ length: COLS * ROWS }, (_, i) => {
        const s = skin[((i % COLS) + 2 * Math.floor(i / COLS)) % 3];
        return (
          <group key={i} ref={(g) => { tiles.current[i] = g; }} position={[((i % COLS) - (COLS - 1) / 2) * 1.24, (Math.floor(i / COLS) - (ROWS - 1) / 2) * 1.24, 0]}>
            <mesh><boxGeometry args={[1.14, 1.14, 0.2]} /><meshPhysicalMaterial color={s.base} {...PLASTIC} /></mesh>
            <mesh position-z={0.102}><planeGeometry args={[1.14, 1.14]} />{print(s.map)}</mesh>
          </group>
        );
      })}
    </group>
  );
}

function Film({ look, clockRef, paused, barRef }: { look: BrandLook; clockRef: Clock; paused: React.RefObject<boolean>; barRef: React.RefObject<HTMLInputElement | null> }) {
  const art = usePictures(look);
  const fit = useThree((s) => Math.min(1, s.viewport.width / 6.9));
  const wide = useThree((s) => Math.max(1, s.viewport.width / 9));
  useFrame((_, dt) => {
    if (!paused.current) clockRef.current = (clockRef.current + Math.min(dt, 0.05)) % DURATION;
    if (barRef.current && document.activeElement !== barRef.current) barRef.current.value = String(clockRef.current);
  }, -1);
  return (
    <>
      {/* a light by the camera, so the brand's own colours read true */}
      <directionalLight position={[1, 2, 9]} intensity={1.75} />
      <Ground look={look} clock={clockRef} />
      <group scale={fit}>
        <Lockup look={look} art={art} clock={clockRef} />
        <Printed look={look} art={art} clock={clockRef} />
      </group>
      <group scale={wide}><Pattern look={look} art={art} clock={clockRef} /></group>
    </>
  );
}

/** A short 3D film of an identity, drawn live, with a pause button and a bar to move through it. */
export default function BrandMotion({ look, className }: { look: BrandLook; className?: string }) {
  const { t } = useT();
  const still = !!useReducedMotion();
  const clock = useRef(still ? REST : 0);
  const paused = useRef(still);
  const [off, setOff] = useState(still);
  const bar = useRef<HTMLInputElement>(null);
  const hold = (v: boolean) => { paused.current = v; setOff(v); };
  return (
    <div className={cx("flex flex-col overflow-hidden", className)} style={{ background: look.c }}>
      <Stage3D scaled className="min-h-0 w-full flex-1" camera={{ position: [0, 0, 9.6], fov: 30 }} parallax={0.35} label={`${t("motion.label")}: ${look.name}`}>
        <Film look={look} clockRef={clock} paused={paused} barRef={bar} />
      </Stage3D>
      {!still && (
        <div dir="ltr" className="flex h-14 shrink-0 items-center gap-3 bg-black pe-5 ps-2 text-white">
          <button type="button" onClick={() => hold(!off)} aria-label={t(off ? "motion.play" : "motion.pause")} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-black">
            {off ? <Play size={16} fill="currentColor" className="ms-0.5" /> : <Pause size={16} fill="currentColor" />}
          </button>
          <input ref={bar} type="range" min={0} max={DURATION - 0.01} step={0.01} defaultValue={still ? REST : 0} aria-label={t("motion.seek")} onChange={(e) => { clock.current = +e.target.value; hold(true); }} onPointerUp={(e) => e.currentTarget.blur()} className="h-10 w-full" style={{ accentColor: "#fff" }} />
        </div>
      )}
    </div>
  );
}
