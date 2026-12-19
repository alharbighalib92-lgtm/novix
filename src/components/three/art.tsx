"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { Stage } from "@/lib/types";
import { Stage3D, windowPointer, PALETTE as P } from "./stage";
import { drawScreen, SCREEN_H, SCREEN_W } from "./screen";

export type ArtKind = "mark" | "mark-on-violet" | "shapes" | "tiers" | "windows" | "bubbles";

export default function Art({ kind, className }: { kind: ArtKind; className?: string }) {
  const cam: [number, number, number] = kind === "tiers" ? [0, 2.2, 6.4] : [0, 0, 6.6];
  return (
    <Stage3D className={className} camera={{ position: cam, fov: 30 }} target={[0, 0, 0]} parallax={0.4}>
      <Tilt>
        {kind === "mark" && <XMark />}
        {kind === "mark-on-violet" && <XMark onViolet />}
        {kind === "shapes" && <Shapes />}
        {kind === "tiers" && <Tiers />}
        {kind === "windows" && <Windows />}
        {kind === "bubbles" && <Bubbles />}
      </Tilt>
    </Stage3D>
  );
}

/* Turns the whole piece a little toward the pointer. */
function Tilt({ children }: { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!g.current) return;
    const p = windowPointer();
    const k = 1 - Math.exp(-dt * 3);
    g.current.rotation.y += (p.x * 0.35 - g.current.rotation.y) * k;
    g.current.rotation.x += (-p.y * 0.2 - g.current.rotation.x) * k;
  });
  return <group ref={g}>{children}</group>;
}

const gloss = (color: string, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => (
  <meshPhysicalMaterial color={color} roughness={0.18} metalness={0.1} clearcoat={1} clearcoatRoughness={0.08} {...extra} />
);

/* ---------------- the NOVIX X ---------------- */

function XMark({ onViolet = false }: { onViolet?: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (g.current) g.current.rotation.y = Math.sin(s.clock.elapsedTime * 0.5) * 0.55;
  });
  return (
    <Float speed={1.6} rotationIntensity={0.25} floatIntensity={0.6}>
      <group ref={g} scale={0.82}>
        <RoundedBox args={[2.7, 0.52, 0.52]} radius={0.12} smoothness={6} rotation-z={-Math.PI / 4}>
          {onViolet ? gloss("#ffffff") : gloss(P.ink)}
        </RoundedBox>
        <RoundedBox args={[2.7, 0.52, 0.52]} radius={0.12} smoothness={6} rotation-z={Math.PI / 4} position-z={0.02}>
          {onViolet ? gloss(P.ink) : gloss(P.violet)}
        </RoundedBox>
      </group>
      <Orbiters radius={1.4} colors={onViolet ? ["#ffffff", P.ink, P.lav] : [P.violet, P.ink, P.lav]} />
    </Float>
  );
}

function Orbiters({ radius, colors }: { radius: number; colors: string[] }) {
  const g = useRef<THREE.Group>(null);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    g.current?.children.forEach((c, i) => {
      const a = t * (0.45 + i * 0.12) + (i * Math.PI * 2) / colors.length;
      c.position.set(Math.cos(a) * radius, Math.sin(a * 1.3) * 0.5, Math.sin(a) * radius * 0.6);
    });
  });
  return (
    <group ref={g}>
      {colors.map((c, i) => (
        <mesh key={i} scale={0.13 + i * 0.035}>
          <sphereGeometry args={[1, 32, 24]} />
          {gloss(c)}
        </mesh>
      ))}
    </group>
  );
}

/* ---------------- services: a cluster of forms ---------------- */

function Spin({ children, speed = 0.4, axis = [0.3, 1, 0.2] }: { children: React.ReactNode; speed?: number; axis?: [number, number, number] }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!g.current) return;
    g.current.rotation.x += dt * speed * axis[0];
    g.current.rotation.y += dt * speed * axis[1];
    g.current.rotation.z += dt * speed * axis[2];
  });
  return <group ref={g}>{children}</group>;
}

function Shapes() {
  return (
    <group scale={0.92}>
      <Float speed={1.4} floatIntensity={0.7}>
        <mesh position={[-0.45, 0.2, 0]}>
          <sphereGeometry args={[0.78, 64, 48]} />
          {gloss(P.violet)}
        </mesh>
      </Float>
      <Float speed={1.8} floatIntensity={0.9}>
        <group position={[0.95, -0.6, -0.2]}>
          <Spin speed={0.5}>
            <RoundedBox args={[0.95, 0.95, 0.95]} radius={0.16} smoothness={5}>
              {gloss(P.ink)}
            </RoundedBox>
          </Spin>
        </group>
      </Float>
      <Float speed={2} floatIntensity={0.8}>
        <group position={[0.7, 0.95, 0.35]}>
          <Spin speed={0.7} axis={[1, 0.4, 0]}>
            <mesh>
              <torusGeometry args={[0.42, 0.16, 32, 80]} />
              {gloss("#ffffff")}
            </mesh>
          </Spin>
        </group>
      </Float>
      <Float speed={2.4} floatIntensity={1.1}>
        <group position={[-1.25, -0.85, 0.5]}>
          <Spin speed={0.6} axis={[0.6, 1, 0]}>
            <mesh>
              <coneGeometry args={[0.34, 0.56, 4]} />
              {gloss(P.lav)}
            </mesh>
          </Spin>
        </group>
      </Float>
      <Float speed={1.6} floatIntensity={1}>
        <mesh position={[-1.35, 0.95, -0.4]} rotation-z={0.6}>
          <capsuleGeometry args={[0.16, 0.5, 12, 24]} />
          {gloss(P.lav)}
        </mesh>
      </Float>
    </group>
  );
}

/* ---------------- pricing: three stacked tiers ---------------- */

function Tiers() {
  const slabs = useRef<THREE.Group>(null);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    slabs.current?.children.forEach((c, i) => {
      c.rotation.y = t * 0.25 + Math.sin(t * 0.8 + i * 0.9) * 0.35 * (i - 1);
      c.position.y = -0.62 + i * 0.58 + Math.sin(t * 1.2 + i) * 0.04;
    });
  });
  const tiers: [number, React.ReactNode][] = [
    [1.9, gloss("#ffffff")],
    [1.5, gloss(P.ink)],
    [1.1, gloss(P.violet)],
  ];
  return (
    <group position-y={-0.1}>
      <group ref={slabs}>
        {tiers.map(([w, mat], i) => (
          <RoundedBox key={i} args={[w, 0.26, w]} radius={0.09} smoothness={5}>
            {mat}
          </RoundedBox>
        ))}
      </group>
      <Float speed={2.2} floatIntensity={0.6}>
        <mesh position={[0, 1.02, 0]} scale={0.22}>
          <icosahedronGeometry args={[1, 0]} />
          {gloss(P.ink, { flatShading: true })}
        </mesh>
      </Float>
    </group>
  );
}

/* ---------------- work: floating browser windows ---------------- */

function useScreenTexture(stage: Stage, t: number) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = SCREEN_W;
    c.height = SCREEN_H;
    const ctx = c.getContext("2d");
    if (ctx) drawScreen(ctx, stage, t, "NVX");
    const x = new THREE.CanvasTexture(c);
    x.colorSpace = THREE.SRGBColorSpace;
    x.anisotropy = 4;
    return x;
  }, [stage, t]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function Pane({ stage, t, ...props }: { stage: Stage; t: number } & ThreeElements["group"]) {
  const tex = useScreenTexture(stage, t);
  return (
    <group {...props}>
      <RoundedBox args={[2.1, 1.3, 0.06]} radius={0.05} smoothness={4}>
        {gloss(P.ink)}
      </RoundedBox>
      <mesh position-z={0.031}>
        <planeGeometry args={[2.02, 1.21]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Windows() {
  return (
    <group scale={0.8}>
      <Float speed={1.3} floatIntensity={0.5} rotationIntensity={0.15}>
        <Pane stage="development" t={30} position={[-0.95, 0.55, -0.7]} rotation-y={0.4} />
      </Float>
      <Float speed={1.6} floatIntensity={0.5} rotationIntensity={0.15}>
        <Pane stage="design" t={4} position={[0.95, -0.55, -0.6]} rotation-y={-0.4} />
      </Float>
      <Float speed={1.1} floatIntensity={0.6} rotationIntensity={0.1}>
        <Pane stage="review" t={8} position={[0, 0, 0.3]} />
      </Float>
    </group>
  );
}

/* ---------------- contact: speech bubbles ---------------- */

function Bubbles() {
  const dots = useRef<THREE.Group>(null);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    dots.current?.children.forEach((c, i) => {
      c.position.y = Math.max(0, Math.sin(t * 6 - i * 0.7)) * 0.09;
    });
  });
  return (
    <group scale={0.95}>
      <Float speed={1.4} floatIntensity={0.7} rotationIntensity={0.2}>
        <group position={[-0.45, -0.35, 0]}>
          <RoundedBox args={[2.1, 1.25, 0.42]} radius={0.2} smoothness={6}>
            {gloss(P.violet)}
          </RoundedBox>
          <mesh position={[-0.62, -0.75, 0]} rotation-z={Math.PI * 0.12}>
            <coneGeometry args={[0.2, 0.42, 4]} />
            {gloss(P.violet)}
          </mesh>
          {[0, 1].map((i) => (
            <RoundedBox key={i} args={[i ? 0.9 : 1.4, 0.13, 0.05]} radius={0.06} position={[i ? -0.25 : 0, 0.2 - i * 0.32, 0.22]}>
              <meshStandardMaterial color="#ffffff" roughness={0.4} />
            </RoundedBox>
          ))}
        </group>
      </Float>
      <Float speed={1.9} floatIntensity={0.8} rotationIntensity={0.2}>
        <group position={[0.85, 0.75, 0.45]}>
          <RoundedBox args={[1.3, 0.72, 0.34]} radius={0.17} smoothness={6}>
            {gloss("#ffffff")}
          </RoundedBox>
          <mesh position={[0.42, -0.45, 0]} rotation-z={-Math.PI * 0.12}>
            <coneGeometry args={[0.14, 0.3, 4]} />
            {gloss("#ffffff")}
          </mesh>
          <group ref={dots} position-z={0.18}>
            {[-0.28, 0, 0.28].map((x) => (
              <mesh key={x} position-x={x} scale={0.085}>
                <sphereGeometry args={[1, 24, 16]} />
                {gloss(P.ink)}
              </mesh>
            ))}
          </group>
        </group>
      </Float>
    </group>
  );
}
