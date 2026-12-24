"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Stage3D, windowPointer } from "./stage";

/**
 * A laptop and a phone showing a project's real screenshots, floating on the project's own colour.
 * `layout` "wide" puts the phone in front-right of the laptop; "tall" stacks them closer for narrow cards; "mid" keeps the wide pose with the camera pulled back for 4:3 cards.
 */
export default function Devices({
  desktop,
  mobile,
  className,
  label,
  layout = "wide",
}: {
  desktop: string;
  mobile: string;
  className?: string;
  label?: string;
  layout?: "wide" | "tall" | "mid";
}) {
  const tall = layout === "tall";
  return (
    <Stage3D
      className={className}
      label={label}
      camera={{ position: tall ? [0, 1.9, 10.8] : layout === "mid" ? [0, 1.9, 9.3] : [0, 1.9, 7.6], fov: 30 }}
      target={tall ? [0.35, 0.85, 0] : layout === "mid" ? [0.4, 0.9, 0] : [0.25, 0.9, 0]}
      parallax={0.35}
    >
      <Scene desktop={desktop} mobile={mobile} tall={tall} />
    </Stage3D>
  );
}

export function useShot(src: string) {
  return useMemo(() => {
    const t = new THREE.TextureLoader().load(src);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [src]);
}

/** A rectangle with rounded corners whose UVs run 0..1 across it. */
export function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(s, 10);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  return g;
}

const ALU = "#a7a7ae";
const DARK = "#141417";

function Scene({ desktop, mobile, tall }: { desktop: string; mobile: string; tall: boolean }) {
  const root = useRef<THREE.Group>(null);
  const phone = useRef<THREE.Group>(null);
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const p = windowPointer();
    const k = 1 - Math.exp(-dt * 2.5);
    if (root.current) {
      root.current.rotation.y += (-0.32 + Math.sin(t * 0.35) * 0.1 + p.x * 0.25 - root.current.rotation.y) * k;
      root.current.rotation.x += (-p.y * 0.08 - root.current.rotation.x) * k;
      root.current.position.y = Math.sin(t * 0.8) * 0.06;
    }
    if (phone.current) {
      phone.current.position.y = (tall ? 0.15 : 0.3) + Math.sin(t * 1.1 + 1) * 0.1;
      phone.current.rotation.z = -0.06 + Math.sin(t * 0.7) * 0.03;
    }
  });

  return (
    <group ref={root} scale={tall ? 0.82 : 1}>
      <Laptop shot={desktop} />
      <group ref={phone} position={tall ? [1.5, 0.15, 1.35] : [2.45, 0.3, 0.9]} rotation={[0, -0.42, -0.06]}>
        <Phone shot={mobile} />
      </group>
      {/* soft contact shadow */}
      <mesh position={[0.3, -0.13, 0.2]} rotation-x={-Math.PI / 2} scale={[6.2, 3.4, 1]}>
        <planeGeometry />
        <Blob />
      </mesh>
    </group>
  );
}

function Blob() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,0.45)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  return <meshBasicMaterial map={tex} transparent depthWrite={false} />;
}

export function Laptop({ shot, lid }: { shot: string; lid?: React.Ref<THREE.Group> }) {
  const tex = useShot(shot);
  // 16:10 screen
  const W = 3.4;
  const H = 2.2;
  const screen = useMemo(() => roundedRect(W - 0.16, (W - 0.16) / 1.6, 0.04), []);
  return (
    <group position={[-0.35, 0, 0]}>
      {/* base */}
      <RoundedBox args={[W, 0.1, 2.25]} radius={0.05} smoothness={4} position={[0, -0.05, 0]}>
        <meshStandardMaterial color={ALU} metalness={0.05} roughness={0.55} envMapIntensity={0.35} />
      </RoundedBox>
      {/* keyboard well and trackpad */}
      <mesh position={[0, 0.002, -0.2]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[W - 0.4, 1.0]} />
        <meshStandardMaterial color="#2b2b30" roughness={0.8} envMapIntensity={0.2} />
      </mesh>
      <mesh position={[0, 0.002, 0.68]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1.1, 0.6]} />
        <meshStandardMaterial color="#95959d" metalness={0.05} roughness={0.5} envMapIntensity={0.3} />
      </mesh>
      {/* lid, hinged at the back edge */}
      <group ref={lid} position={[0, 0, -1.1]} rotation-x={-0.22}>
        <RoundedBox args={[W, H, 0.07]} radius={0.05} smoothness={4} position={[0, H / 2, 0]}>
          <meshPhysicalMaterial color={DARK} metalness={0.3} roughness={0.4} />
        </RoundedBox>
        <mesh geometry={screen} position={[0, H / 2 + 0.02, 0.037]}>
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

export function Phone({ shot, ratio = 1992 / 1170 }: { shot: string; /** height over width of the screenshot */ ratio?: number }) {
  const tex = useShot(shot);
  const w = 1.02;
  const h = w * ratio;
  const screen = useMemo(() => roundedRect(w, h, 0.1), [h]);
  return (
    <group>
      <RoundedBox args={[w + 0.1, h + 0.1, 0.1]} radius={0.12} smoothness={6} position={[0, h / 2, 0]}>
        <meshPhysicalMaterial color={DARK} metalness={0.5} roughness={0.25} clearcoat={1} />
      </RoundedBox>
      <mesh geometry={screen} position={[0, h / 2, 0.052]}>
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {/* dynamic island */}
      <mesh position={[0, h - 0.07, 0.054]}>
        <planeGeometry args={[0.24, 0.06]} />
        <meshBasicMaterial color="#000" />
      </mesh>
    </group>
  );
}
