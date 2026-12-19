"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { Platform } from "@/lib/types";
import { Stage3D, windowPointer } from "./stage";

/**
 * Three app-icon tiles (Salla, Zid, Shopify) that float over a row of cards.
 * The canvas spans the whole row; each tile sits over the centre of its card.
 * `platforms` is in on-screen order, left to right.
 */
export default function StoreIcons({ platforms, tile = 52, className }: { platforms: Platform[]; tile?: number; className?: string }) {
  return (
    <Stage3D className={className} camera={{ position: [0, 0, 8], fov: 24 }} parallax={0}>
      <Row platforms={platforms} tile={tile} />
    </Stage3D>
  );
}

const FACE: Record<Platform, { src: string; box: string; w: number; h: number }> = {
  salla: { src: "/brands/salla.png", box: "#ffffff", w: 0.84, h: 0.84 * (330 / 588) },
  zid: { src: "/brands/zid.jpg", box: "#a874f7", w: 1.12, h: 1.12 },
  shopify: { src: "/brands/shopify.png", box: "#ffffff", w: 0.7, h: 0.7 },
};

function Row({ platforms, tile }: { platforms: Platform[]; tile: number }) {
  const viewport = useThree((s) => s.viewport);
  const size = useThree((s) => s.size);
  const perPx = viewport.height / Math.max(size.height, 1);
  const s = tile * perPx;
  const n = platforms.length;
  // Card centres in a grid with an 8px gap.
  const col = (size.width - 8 * (n - 1)) / n;
  return (
    <>
      {platforms.map((p, i) => {
        const cx = col / 2 + i * (col + 8);
        const x = (cx - size.width / 2) * perPx;
        return <Icon key={p} platform={p} x={x} scale={s} phase={i * 1.7} />;
      })}
    </>
  );
}

/** A square with rounded corners whose UVs run 0..1 across it, for the logo face. */
function roundedPlane(w: number, h: number, r: number) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(shape, 12);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  uv.needsUpdate = true;
  return g;
}

function Icon({ platform, x, scale, phase }: { platform: Platform; x: number; scale: number; phase: number }) {
  const f = FACE[platform];
  const g = useRef<THREE.Group>(null);
  // The whole front face is one canvas: a flat icon background with the logo centred on it.
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = f.box;
    ctx.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const img = new Image();
    img.onload = () => {
      const w = 512 * f.w;
      const h = 512 * f.h;
      ctx.drawImage(img, (512 - w) / 2, (512 - h) / 2, w, h);
      t.needsUpdate = true;
    };
    img.src = f.src;
    return t;
  }, [f]);
  const face = useMemo(() => roundedPlane(0.9, 0.9, 0.17), []);
  const shadow = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    const grd = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, "rgba(40,20,90,0.35)");
    grd.addColorStop(1, "rgba(40,20,90,0)");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);

  useFrame((state, dt) => {
    const o = g.current;
    if (!o) return;
    const t = state.clock.elapsedTime + phase;
    const p = windowPointer();
    const k = 1 - Math.exp(-dt * 4);
    o.position.y += (Math.sin(t * 1.3) * 0.06 * scale - o.position.y) * k;
    o.rotation.y += (Math.sin(t * 0.7) * 0.2 + p.x * 0.3 - o.rotation.y) * k;
    o.rotation.x += (Math.cos(t * 0.9) * 0.07 - p.y * 0.18 - o.rotation.x) * k;
  });

  return (
    <group position={[x, 0.02 * scale, 0]} scale={scale}>
      <mesh position={[0, -0.62, -0.3]} rotation-x={-Math.PI / 2} scale={[1.05, 0.45, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} />
      </mesh>
      <group ref={g}>
        <RoundedBox args={[1, 1, 0.3]} radius={0.19} smoothness={6}>
          <meshPhysicalMaterial color={f.box} emissive={f.box} emissiveIntensity={0.28} roughness={0.25} metalness={0} clearcoat={1} clearcoatRoughness={0.08} />
        </RoundedBox>
        <mesh geometry={face} position-z={0.152}>
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
