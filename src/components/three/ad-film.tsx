"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { back, io, LAV, out, PRO_CUTS as CUTS, seg } from "@/components/demo/motion-draw";
import { NOVIX_MARK, solids } from "./brand-motion";
import { Laptop, Phone, roundedRect, useShot } from "./devices";
import { Stage3D } from "./stage";

type Clock = React.RefObject<number>;
const INK = "#121017", VIOLET = "#6b2cf5", DEEP = "#3a10b0", LILAC = "#cbbcf7";
const GROUNDS = [INK, VIOLET, LILAC, INK, DEEP];
const PLASTIC = { roughness: 0.38, metalness: 0.02, clearcoat: 0.4, clearcoatRoughness: 0.28, envMapIntensity: 0.4, toneMapped: false } as const;
const SERVICES = ["website-development", "brand-identity", "ecommerce-development", "ai-assistant", "landing-pages", "ui-ux-design", "motion-graphics"];
const mix = THREE.MathUtils.lerp;
const FAR = 0.0001;

/** Each scene's colour floods in from the middle over the one before. */
function Grounds({ clock }: { clock: Clock }) {
  const discs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(() => {
    const t = clock.current;
    discs.current.forEach((d, i) => d?.scale.setScalar(Math.max(FAR, i === 0 ? 1 : io(seg(t, CUTS[i] - 0.12, CUTS[i] + 0.55)))));
    const last = discs.current[GROUNDS.length];
    last?.scale.setScalar(Math.max(FAR, io(seg(t, CUTS[5] - 0.45, CUTS[5]))));
  });
  return (
    <group position-z={-9}>
      {[...GROUNDS, INK].map((c, i) => (
        <mesh key={i} ref={(m) => { discs.current[i] = m; }} position-z={i * 0.03}><circleGeometry args={[13, 72]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
      ))}
    </group>
  );
}

/** Small pieces that hang in the air and rush past the camera at every cut. They shrink away where the words are. */
function Dust({ clock, wide, side }: { clock: Clock; wide: boolean; side: 1 | -1 }) {
  const all = useRef<(THREE.Mesh | null)[]>([]);
  const spots = useMemo(() => Array.from({ length: 26 }, (_, i) => {
    const a = i * 2.4, r = 1.7 + ((i * 37) % 10) / 3.4;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r * 1.25, z: -6 + ((i * 53) % 90) / 10, s: 0.09 + ((i * 17) % 7) / 60, c: [VIOLET, DEEP, "#8f5cff"][i % 3] };
  }), []);
  useFrame(() => {
    const t = clock.current;
    const rush = CUTS.slice(1, 5).reduce((n, c) => n + io(seg(t, c - 0.35, c + 0.5)), 0);
    all.current.forEach((m, i) => {
      if (!m) return;
      const s = spots[i];
      const z = ((s.z + 6 + t * 0.35 + rush * 4.5) % 13) - 6;
      m.position.set(s.x, s.y + Math.sin(t * 0.8 + i) * 0.12, z);
      const near = 10 / (10 - z), px = s.x * near, py = s.y * near;
      const words = wide ? seg(-px * side, 0.1, 0.5) * (1 - seg(Math.abs(py), 1.4, 1.8)) : seg(py, 0.4, 0.8);
      m.rotation.set(t * 0.5 + i, t * 0.7 + i * 2, 0);
      m.scale.setScalar(s.s * seg(z, -6, -4) * (1 - seg(z, 5.4, 6.8)) * (1 - words) + FAR);
    });
  });
  return <>{spots.map((s, i) => <mesh key={i} ref={(m) => { all.current[i] = m; }}>{i % 2 ? <sphereGeometry args={[1, 24, 16]} /> : <capsuleGeometry args={[0.45, 1.5, 6, 16]} />}<meshPhysicalMaterial color={s.c} {...PLASTIC} /></mesh>)}</>;
}

/** The X of the logo: its two bars fly in from either side, lock together and turn. Opens and closes the film. */
function Mark({ clock, wide }: { clock: Clock; wide: boolean }) {
  const geo = useMemo(() => solids(NOVIX_MARK), []);
  useEffect(() => () => geo.forEach((g) => g.dispose()), [geo]);
  const root = useRef<THREE.Group>(null);
  const bars = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(() => {
    const t = clock.current;
    const closing = t > 6;
    const s = closing ? t - CUTS[4] - 0.15 : t;
    if (!root.current) return;
    root.current.visible = s > 0 && (closing || t < CUTS[1] + 0.5);
    const leave = closing ? 0 : io(seg(t, 2, 2.75));
    const end = closing ? io(seg(t, CUTS[5] - 0.45, CUTS[5])) : 0;
    root.current.position.set(0, wide ? 0.55 : 0.75, leave * 9);
    root.current.scale.setScalar((wide ? 0.8 : 0.72) * (1 - end) + FAR);
    root.current.rotation.set(Math.sin(t * 0.9) * 0.12, io(seg(s, 0.55, 1.7)) * Math.PI * 2 + Math.sin(t * 1.1) * 0.28, leave * 1.4);
    bars.current.forEach((m, i) => {
      if (!m) return;
      const away = 1 - out(seg(s, i * 0.12, 0.8 + i * 0.12));
      m.position.set((i ? 5 : -5) * away, (i ? 3 : -3) * away, 5 * away);
      m.rotation.set(away * 3, away * (i ? 4 : -4), 0);
    });
  });
  return (
    <group ref={root}>
      {geo.map((g, i) => <mesh key={i} geometry={g} ref={(m) => { bars.current[i] = m; }}><meshPhysicalMaterial color={i ? VIOLET : "#ffffff"} {...PLASTIC} /></mesh>)}
    </group>
  );
}

const show = (g: THREE.Group | null, t: number, i: number) => {
  const on = t > CUTS[i] - 0.1 && t < CUTS[i + 1] + 0.35;
  if (g) g.visible = on;
  return on;
};

/** Scene one: the laptop swings in and opens on our own site. */
function Site({ clock, wide }: { clock: Clock; wide: boolean }) {
  const g = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.current;
    if (!show(g.current, t, 1) || !g.current) return;
    const s = t - CUTS[1], come = out(seg(s, 0, 1.3)), go = io(seg(s, 2.75, 3.4));
    g.current.position.set(0.35 * 1.2 + go * 5, -1 - (1 - come) * 4 + go * 1.5, go * 3);
    g.current.rotation.set(0.3 - come * 0.12, mix(-2.6, -0.42, come) + s * 0.13 - go, go * -0.4);
    if (lid.current) lid.current.rotation.x = mix(1.52, -0.2, io(seg(s, 0.35, 1.35)));
  });
  return <group ref={g} scale={wide ? 1.2 : 1.08}><Laptop shot="/demo/motion/site-desktop.webp" lid={lid} /></group>;
}

/** Scene two: the store wallet on a phone, and its card coming off the screen. */
function Pay({ clock }: { clock: Clock }) {
  const g = useRef<THREE.Group>(null), phone = useRef<THREE.Group>(null), card = useRef<THREE.Group>(null);
  const face = useMemo(() => roundedRect(1.7, 1.074, 0.1), []);
  const art = useShot("/demo/motion/wallet-card.webp");
  useFrame(() => {
    const t = clock.current;
    if (!show(g.current, t, 2) || !g.current || !phone.current || !card.current) return;
    const s = t - CUTS[2], come = out(seg(s, 0, 1.25)), go = io(seg(s, 2.75, 3.4)), off = back(seg(s, 0.95, 1.75));
    g.current.position.set(0, -go * 6, 0);
    g.current.rotation.set(0.05, mix(-0.28, 0.24, seg(s, 0, 3.2)), 0);
    phone.current.position.set(-0.55 * off, -1.75 - (1 - come) * 5, 0);
    phone.current.rotation.set(0, (1 - come) * 6.5 - 0.1, 0.06);
    card.current.position.set(mix(-0.1, 0.95, off), mix(0.45, -0.35, off) + Math.sin(s * 1.8) * 0.05 - (1 - come) * 5, mix(0.03, 1.15, off));
    card.current.rotation.set(-0.12 * off, mix(0, -0.5, off) + io(seg(s, 1.8, 2.6)) * Math.PI * 2, 0.14 * off);
    card.current.scale.setScalar(mix(0.5, 1, off) * (s > 0.85 ? 1 : 0) + FAR);
  });
  return (
    <group ref={g}>
      <group ref={phone} scale={1.55}><Phone shot="/demo/motion/wallet.webp" ratio={1688 / 780} /></group>
      <group ref={card}>
        <RoundedBox args={[1.7, 1.074, 0.045]} radius={0.022} smoothness={3}><meshPhysicalMaterial color="#8f5cff" {...PLASTIC} /></RoundedBox>
        {[0, Math.PI].map((r) => <mesh key={r} geometry={face} rotation-y={r} position-z={r ? -0.024 : 0.024}><meshBasicMaterial map={art} toneMapped={false} /></mesh>)}
      </group>
    </group>
  );
}

function Panel({ name }: { name: string }) {
  const shape = useMemo(() => roundedRect(1.5, 1.86, 0.14), []);
  const art = useShot(`/3d/v3/${name}/08.webp`);
  const map = useMemo(() => {
    // the pictures are 5:4, the panels stand upright: show the middle
    const m = art.clone(), k = (1.5 / 1.86) / 1.25;
    m.repeat.set(k, 1);
    m.offset.set((1 - k) / 2, 0);
    return m;
  }, [art]);
  return (
    <>
      <mesh geometry={shape} position-z={0.03}><meshBasicMaterial map={map} toneMapped={false} /></mesh>
      <mesh geometry={shape} rotation-y={Math.PI} position-z={-0.03}><meshPhysicalMaterial color={VIOLET} {...PLASTIC} /></mesh>
      <RoundedBox args={[1.5, 1.86, 0.056]} radius={0.027} smoothness={3}><meshPhysicalMaterial color="#ffffff" {...PLASTIC} /></RoundedBox>
    </>
  );
}

/** Scene three: our services on a ring that spins past and slows down. */
function Ring({ clock, wide }: { clock: Clock; wide: boolean }) {
  const g = useRef<THREE.Group>(null), ring = useRef<THREE.Group>(null);
  const items = useRef<(THREE.Group | null)[]>([]);
  const n = SERVICES.length, R = 2.25;
  useFrame(() => {
    const t = clock.current;
    if (!show(g.current, t, 3) || !g.current || !ring.current) return;
    const s = t - CUTS[3], go = io(seg(s, 2.75, 3.4));
    g.current.position.set(0, -0.15 + go * 6, -1.6);
    g.current.rotation.set(0.16, 0, mix(0.16, -0.04, out(seg(s, 0, 2))));
    ring.current.rotation.y = mix(-5.6, -0.3, out(seg(s, 0, 2.6))) + s * 0.14;
    items.current.forEach((m, i) => m?.scale.setScalar(Math.max(FAR, back(seg(s, 0.05 + i * 0.05, 0.55 + i * 0.05)))));
  });
  return (
    <group ref={g} scale={wide ? 0.86 : 1.3}>
      <group ref={ring}>
        {SERVICES.map((name, i) => {
          const a = (i / n) * Math.PI * 2;
          return <group key={name} position={[Math.sin(a) * R, 0, Math.cos(a) * R]} rotation-y={a}><group ref={(m) => { items.current[i] = m; }}><Panel name={name} /></group></group>;
        })}
      </group>
    </group>
  );
}

function Film({ clock, side }: { clock: Clock; side: 1 | -1 }) {
  const { width, height } = useThree((s) => s.viewport);
  const wide = width > height * 1.2;
  const rig = useRef<THREE.Group>(null);
  useFrame(() => {
    // a small push towards the lens on every cut, then a slow drift back
    const t = clock.current;
    const i = Math.max(0, CUTS.findLastIndex((c) => t >= c));
    if (rig.current) rig.current.position.z = (1 - out(seg(t, CUTS[i], CUTS[i] + 0.9))) * -2.2 + (t - CUTS[i]) * 0.1;
  });
  return (
    <>
      <directionalLight position={[1, 3, 8]} intensity={1.15} />
      <directionalLight position={[-5, 2, 2]} intensity={1.6} color={LAV} />
      <Grounds clock={clock} />
      <group ref={rig}>
        <Dust clock={clock} wide={wide} side={side} />
        <Mark clock={clock} wide={wide} />
        <group position={wide ? [side * width * 0.2, 0, 0] : [0, -height * 0.1, 0]} scale={wide ? 0.98 : Math.min(1, width / 4.3)}>
          <Site clock={clock} wide={wide} />
          <Pay clock={clock} />
          <Ring clock={clock} wide={wide} />
        </group>
      </group>
    </>
  );
}

/** The Professional sample: a short 3D ad for NOVIX, drawn live at the time the clock says. `side` is where the objects stand when it's wide. */
export default function AdFilm({ clock, side, label, className }: { clock: Clock; side: 1 | -1; label: string; className?: string }) {
  return (
    <Stage3D scaled className={className} camera={{ position: [0, 0, 10], fov: 30 }} parallax={0.3} label={label}>
      <Film clock={clock} side={side} />
    </Stage3D>
  );
}
