"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { ContactShadows, RoundedBox, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import type { Stage } from "@/lib/types";
import { Stage3D, PALETTE as P } from "./stage";
import { drawScreen, SCREEN_H, SCREEN_W } from "./screen";

export type WorkstationProps = {
  stage: Stage;
  /** 0-100, drawn as the floating ring. */
  pct: number;
  orderId?: string;
  tone?: "dark" | "light";
  className?: string;
  label?: string;
};

export default function Workstation({ stage, pct, orderId = "NVX", tone = "dark", className, label }: WorkstationProps) {
  return (
    <Stage3D className={className} label={label} camera={{ position: [3.25, 2.3, 3.4], fov: 30 }} target={[0.08, 0.86, 0.05]} parallax={0.35}>
      <Scene stage={stage} pct={pct} orderId={orderId} tone={tone} />
    </Stage3D>
  );
}

const SKIN = "#c98e6b";
const HAIR = "#1b1820";
const PANTS = "#2a2733";

function Scene({ stage, pct, orderId, tone }: { stage: Stage; pct: number; orderId: string; tone: "dark" | "light" }) {
  const dark = tone === "dark";
  return (
    <group position={[0, -0.05, 0]}>
      {/* platform */}
      <mesh position={[0, -0.03, 0.15]} receiveShadow>
        <cylinderGeometry args={[1.85, 1.85, 0.06, 96]} />
        <meshStandardMaterial color={dark ? "#16131e" : "#efeaff"} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.002, 0.15]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[1.78, 1.84, 96]} />
        <meshBasicMaterial color={P.violet} transparent opacity={dark ? 0.7 : 0.45} />
      </mesh>
      <ContactShadows position={[0, 0.005, 0.15]} scale={4} blur={2.4} opacity={dark ? 0.7 : 0.35} far={2} resolution={512} color="#000000" />

      <Desk dark={dark} />
      <Monitor stage={stage} orderId={orderId} />
      <Keyboard />
      <Mouse stage={stage} />
      <Mug />
      <Lamp />
      <Plant />
      <Person stage={stage} />
      <ProgressRing pct={pct} done={stage === "delivered"} />
      {stage === "delivered" && <Confetti />}
      <Sparkles count={26} scale={[3.2, 2, 2.6]} position={[0, 1.2, 0.1]} size={2.2} speed={0.35} color={P.lav} opacity={0.7} />
    </group>
  );
}

/* ---------------- furniture ---------------- */

function Desk({ dark }: { dark: boolean }) {
  const leg = [
    [-0.8, 0.37, -0.32],
    [0.8, 0.37, -0.32],
    [-0.8, 0.37, 0.32],
    [0.8, 0.37, 0.32],
  ] as const;
  return (
    <group>
      <RoundedBox args={[1.78, 0.05, 0.86]} radius={0.02} position={[0, 0.745, 0]}>
        <meshStandardMaterial color={dark ? "#efedf6" : "#ffffff"} roughness={0.35} />
      </RoundedBox>
      {leg.map((p, i) => (
        <mesh key={i} position={p as unknown as [number, number, number]}>
          <boxGeometry args={[0.045, 0.74, 0.045]} />
          <meshStandardMaterial color={P.ink} roughness={0.4} metalness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function Monitor({ stage, orderId }: { stage: Stage; orderId: string }) {
  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = SCREEN_W;
    c.height = SCREEN_H;
    return c;
  }, []);
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [canvas]);
  useEffect(() => () => tex.dispose(), [tex]);
  const acc = useRef(1);
  const glow = useRef<THREE.PointLight>(null);
  const screen = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((s, dt) => {
    acc.current += dt;
    if (acc.current < 1 / 20) return;
    acc.current = 0;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawScreen(ctx, stage, s.clock.elapsedTime, orderId);
    if (screen.current?.map) screen.current.map.needsUpdate = true;
    if (glow.current) glow.current.intensity = 0.9 + Math.sin(s.clock.elapsedTime * 2) * 0.1;
  });

  return (
    <group position={[0.02, 0.77, -0.22]}>
      {/* stand */}
      <mesh position={[0, 0.012, 0]}>
        <cylinderGeometry args={[0.13, 0.15, 0.024, 40]} />
        <meshStandardMaterial color={P.ink} metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.12, -0.02]}>
        <boxGeometry args={[0.05, 0.22, 0.03]} />
        <meshStandardMaterial color={P.ink} metalness={0.7} roughness={0.3} />
      </mesh>
      {/* body */}
      <RoundedBox args={[1.08, 0.66, 0.045]} radius={0.02} position={[0, 0.44, 0]}>
        <meshStandardMaterial color={P.ink} metalness={0.5} roughness={0.25} />
      </RoundedBox>
      {/* screen */}
      <mesh position={[0, 0.44, 0.0235]}>
        <planeGeometry args={[1.02, 0.6]} />
        <meshBasicMaterial ref={screen} map={tex} toneMapped={false} />
      </mesh>
      <pointLight ref={glow} position={[0, 0.45, 0.35]} color="#8f6bff" intensity={0.9} distance={1.6} />
    </group>
  );
}

function Keyboard() {
  const keys = useMemo(() => {
    const out: [number, number][] = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) out.push([-0.228 + c * 0.038, -0.054 + r * 0.036]);
    return out;
  }, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = new THREE.Matrix4();
    keys.forEach(([x, z], i) => {
      m.makeTranslation(x, 0, z);
      ref.current?.setMatrixAt(i, m);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [keys]);
  return (
    <group position={[-0.05, 0.775, 0.2]}>
      <RoundedBox args={[0.52, 0.018, 0.17]} radius={0.008}>
        <meshStandardMaterial color="#1d1a25" roughness={0.5} />
      </RoundedBox>
      <instancedMesh ref={ref} args={[undefined, undefined, keys.length]} position={[0, 0.013, 0]}>
        <boxGeometry args={[0.03, 0.01, 0.028]} />
        <meshStandardMaterial color="#efedf6" roughness={0.6} />
      </instancedMesh>
    </group>
  );
}

function Mouse({ stage }: { stage: Stage }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (!ref.current) return;
    const t = s.clock.elapsedTime;
    const on = stage === "design" || stage === "discovery";
    ref.current.position.x = 0.33 + (on ? Math.sin(t * 1.3) * 0.02 : 0);
    ref.current.position.z = 0.2 + (on ? Math.cos(t * 1.7) * 0.015 : 0);
  });
  return (
    <mesh ref={ref} position={[0.33, 0.782, 0.2]} scale={[1, 0.55, 1.4]}>
      <sphereGeometry args={[0.032, 24, 16]} />
      <meshStandardMaterial color={P.white} roughness={0.3} />
    </mesh>
  );
}

function Mug() {
  const steam = useRef<THREE.Group>(null);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    steam.current?.children.forEach((c, i) => {
      const k = (t * 0.45 + i / 3) % 1;
      c.position.y = 0.09 + k * 0.22;
      c.position.x = Math.sin(t * 2 + i * 2) * 0.012;
      c.scale.setScalar(0.6 + k * 0.9);
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.35 * (1 - k);
    });
  });
  return (
    <group position={[0.68, 0.77, 0.12]}>
      <mesh position={[0, 0.045, 0]}>
        <cylinderGeometry args={[0.038, 0.034, 0.09, 32]} />
        <meshStandardMaterial color={P.violet} roughness={0.35} />
      </mesh>
      <mesh position={[0.045, 0.048, 0]} rotation-z={Math.PI / 2}>
        <torusGeometry args={[0.022, 0.007, 10, 24]} />
        <meshStandardMaterial color={P.violet} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.087, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.032, 24]} />
        <meshStandardMaterial color="#3a2414" roughness={0.2} />
      </mesh>
      <group ref={steam}>
        {[0, 1, 2].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.018, 12, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.3} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Lamp() {
  return (
    <group position={[-0.7, 0.77, -0.2]}>
      <mesh position={[0, 0.012, 0]}>
        <cylinderGeometry args={[0.07, 0.08, 0.024, 32]} />
        <meshStandardMaterial color={P.ink} metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0.05, 0.2, 0]} rotation-z={-0.35}>
        <cylinderGeometry args={[0.01, 0.01, 0.4, 12]} />
        <meshStandardMaterial color={P.ink} metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0.15, 0.4, 0.03]} rotation={[0.3, 0, -1.2]}>
        <coneGeometry args={[0.07, 0.11, 32, 1, true]} />
        <meshStandardMaterial color={P.white} side={THREE.DoubleSide} roughness={0.4} />
      </mesh>
      <mesh position={[0.18, 0.37, 0.04]}>
        <sphereGeometry args={[0.025, 16, 12]} />
        <meshBasicMaterial color="#ffe2b0" toneMapped={false} />
      </mesh>
      <pointLight position={[0.2, 0.32, 0.08]} color="#ffd59a" intensity={1.1} distance={1.4} />
    </group>
  );
}

function Plant() {
  const leaves = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (leaves.current) leaves.current.rotation.z = Math.sin(s.clock.elapsedTime * 0.8) * 0.04;
  });
  return (
    <group position={[1.2, 0, -0.35]}>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.14, 0.11, 0.4, 32]} />
        <meshStandardMaterial color={P.white} roughness={0.5} />
      </mesh>
      <group ref={leaves} position={[0, 0.4, 0]}>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const a = (i / 7) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.07, 0.18 + (i % 3) * 0.06, Math.sin(a) * 0.07]} rotation={[Math.sin(a) * 0.5, a, Math.cos(a) * 0.5]} scale={[0.6, 1.6, 0.25]}>
              <sphereGeometry args={[0.09, 16, 12]} />
              <meshStandardMaterial color={i % 2 ? "#2f9e6e" : "#3cb47f"} roughness={0.6} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

/* ---------------- the developer ---------------- */

const UP = new THREE.Vector3(0, 1, 0);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

type Pose = { eL: THREE.Vector3; hL: THREE.Vector3; eR: THREE.Vector3; hR: THREE.Vector3; lean: number; nod: number; turn: number; yaw: number };

const SH_L = V(-0.2, 1.02, -0.04);
const SH_R = V(0.2, 1.02, -0.04);
const HIP = V(0, 0.56, 0);
const X_AXIS = V(1, 0, 0);
const shoulder = (sh: THREE.Vector3, lean: number, out: THREE.Vector3) => out.copy(sh).sub(HIP).applyAxisAngle(X_AXIS, lean).add(HIP);

function poseFor(stage: Stage, t: number): Pose {
  const typing = (phase: number, speed: number) => Math.max(0, Math.sin(t * speed + phase)) * 0.016;
  switch (stage) {
    case "delivered": {
      const w = Math.sin(t * 5) * 0.07;
      return { eL: V(-0.34, 1.3, -0.02), hL: V(-0.33 + w, 1.62, -0.05), eR: V(0.34, 1.3, -0.02), hR: V(0.33 - w, 1.62, -0.05), lean: 0.12, nod: -0.25, turn: 0, yaw: Math.sin(t * 1.6) * 0.35 };
    }
    case "review":
      return { eL: V(-0.36, 1.3, -0.06), hL: V(-0.11, 1.34, 0.09), eR: V(0.36, 1.3, -0.06), hR: V(0.11, 1.34, 0.09), lean: 0.14, nod: -0.08 + Math.sin(t * 0.9) * 0.03, turn: Math.sin(t * 0.5) * 0.08, yaw: Math.sin(t * 0.4) * 0.12 };
    case "discovery":
      return { eL: V(-0.17, 0.82, -0.3), hL: V(-0.03, 1.1, -0.2), eR: V(0.3, 0.8, -0.24), hR: V(0.38, 0.795, -0.56), lean: -0.1, nod: 0.06 + Math.sin(t * 0.7) * 0.05, turn: Math.sin(t * 0.6) * 0.15, yaw: 0 };
    case "design":
      return { eL: V(-0.22, 0.8, -0.25), hL: V(-0.12, 0.8 + typing(0, 6), -0.56), eR: V(0.3, 0.8, -0.24), hR: V(0.38 + Math.sin(t * 1.3) * 0.02, 0.795, -0.56 + Math.cos(t * 1.7) * 0.015), lean: -0.14, nod: 0.08, turn: Math.sin(t * 1.3) * 0.06, yaw: 0 };
    case "development":
      return { eL: V(-0.22, 0.8, -0.25), hL: V(-0.12, 0.8 + typing(0, 22), -0.56), eR: V(0.22, 0.8, -0.25), hR: V(0.12, 0.8 + typing(Math.PI, 22), -0.56), lean: -0.16, nod: 0.1 + Math.sin(t * 9) * 0.008, turn: 0, yaw: 0 };
    default:
      return { eL: V(-0.22, 0.8, -0.25), hL: V(-0.12, 0.8 + typing(0, 10), -0.56), eR: V(0.22, 0.8, -0.25), hR: V(0.12, 0.8 + typing(Math.PI, 10), -0.56), lean: -0.12, nod: 0.06, turn: 0, yaw: 0 };
  }
}

function place(mesh: THREE.Object3D | null, a: THREE.Vector3, b: THREE.Vector3, rest: number) {
  if (!mesh) return;
  const dir = b.clone().sub(a);
  const len = dir.length();
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
  mesh.scale.set(1, len / rest, 1);
}

function Person({ stage }: { stage: Stage }) {
  const rig = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Mesh>(null);
  const foreL = useRef<THREE.Mesh>(null);
  const armR = useRef<THREE.Mesh>(null);
  const foreR = useRef<THREE.Mesh>(null);
  const handL = useRef<THREE.Mesh>(null);
  const handR = useRef<THREE.Mesh>(null);
  const cur = useRef<Pose>(poseFor(stage, 0));
  const sl = useMemo(() => new THREE.Vector3(), []);
  const sr = useMemo(() => new THREE.Vector3(), []);

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const target = poseFor(stage, t);
    const c = cur.current;
    const k = 1 - Math.exp(-dt * 7);
    c.eL.lerp(target.eL, k);
    c.hL.lerp(target.hL, k);
    c.eR.lerp(target.eR, k);
    c.hR.lerp(target.hR, k);
    c.lean += (target.lean - c.lean) * k;
    c.nod += (target.nod - c.nod) * k;
    c.turn += (target.turn - c.turn) * k;
    c.yaw += (target.yaw - c.yaw) * k;

    if (rig.current) rig.current.rotation.y = c.yaw;
    if (torso.current) torso.current.rotation.x = c.lean;
    if (head.current) {
      head.current.rotation.x = c.nod + Math.sin(t * 1.1) * 0.015;
      head.current.rotation.y = c.turn;
    }
    // breathing
    const br = 1 + Math.sin(t * 1.8) * 0.012;
    if (torso.current) torso.current.scale.set(br, 1, br);
    shoulder(SH_L, c.lean, sl);
    shoulder(SH_R, c.lean, sr);
    place(armL.current, sl, c.eL, 0.3);
    place(foreL.current, c.eL, c.hL, 0.32);
    place(armR.current, sr, c.eR, 0.3);
    place(foreR.current, c.eR, c.hR, 0.32);
    handL.current?.position.copy(c.hL);
    handR.current?.position.copy(c.hR);
  });

  const hoodie = <meshStandardMaterial color={P.violet} roughness={0.7} />;
  const skin = <meshStandardMaterial color={SKIN} roughness={0.6} />;

  return (
    <group ref={rig} position={[-0.05, 0, 0.82]}>
      <Chair />
      {/* legs */}
      {[-0.09, 0.09].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.53, -0.18]} rotation-x={Math.PI / 2 - 0.05}>
            <capsuleGeometry args={[0.068, 0.3, 6, 14]} />
            <meshStandardMaterial color={PANTS} roughness={0.8} />
          </mesh>
          <mesh position={[x, 0.29, -0.36]}>
            <capsuleGeometry args={[0.058, 0.38, 6, 14]} />
            <meshStandardMaterial color={PANTS} roughness={0.8} />
          </mesh>
          <RoundedBox args={[0.1, 0.06, 0.2]} radius={0.025} position={[x, 0.05, -0.41]}>
            <meshStandardMaterial color={P.white} roughness={0.5} />
          </RoundedBox>
        </group>
      ))}

      {/* torso + head pivot at the hips */}
      <group ref={torso} position={[0, 0.56, 0]}>
        <mesh position={[0, 0.3, 0]}>
          <capsuleGeometry args={[0.17, 0.26, 8, 20]} />
          {hoodie}
        </mesh>
        {/* hood */}
        <mesh position={[0, 0.5, 0.08]} rotation-x={0.4} scale={[1, 0.6, 0.8]}>
          <torusGeometry args={[0.12, 0.045, 10, 24]} />
          {hoodie}
        </mesh>
        <group ref={head} position={[0, 0.66, -0.04]}>
          <mesh>
            <sphereGeometry args={[0.15, 32, 24]} />
            {skin}
          </mesh>
          {/* hair */}
          <mesh rotation-x={0.35} scale={1.04}>
            <sphereGeometry args={[0.15, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
            <meshStandardMaterial color={HAIR} roughness={0.9} />
          </mesh>
          {/* headphones */}
          <mesh>
            <torusGeometry args={[0.165, 0.014, 10, 40, Math.PI]} />
            <meshStandardMaterial color={P.ink} metalness={0.5} roughness={0.3} />
          </mesh>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.155, -0.005, 0]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.055, 0.055, 0.04, 24]} />
              <meshStandardMaterial color={P.ink} metalness={0.4} roughness={0.3} />
            </mesh>
          ))}
          {[-1, 1].map((sd) => (
            <mesh key={`g${sd}`} position={[sd * 0.178, -0.005, 0]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.03, 0.03, 0.008, 20]} />
              <meshBasicMaterial color={P.violet} toneMapped={false} />
            </mesh>
          ))}
          {/* nose, to read the face direction */}
          <mesh position={[0, -0.01, -0.15]}>
            <sphereGeometry args={[0.022, 12, 10]} />
            {skin}
          </mesh>
        </group>
      </group>

      {/* arms are placed in rig space every frame */}
      <mesh ref={armL}>
        <capsuleGeometry args={[0.055, 0.22, 6, 14]} />
        {hoodie}
      </mesh>
      <mesh ref={foreL}>
        <capsuleGeometry args={[0.048, 0.26, 6, 14]} />
        {hoodie}
      </mesh>
      <mesh ref={armR}>
        <capsuleGeometry args={[0.055, 0.22, 6, 14]} />
        {hoodie}
      </mesh>
      <mesh ref={foreR}>
        <capsuleGeometry args={[0.048, 0.26, 6, 14]} />
        {hoodie}
      </mesh>
      <mesh ref={handL}>
        <sphereGeometry args={[0.045, 16, 12]} />
        {skin}
      </mesh>
      <mesh ref={handR}>
        <sphereGeometry args={[0.045, 16, 12]} />
        {skin}
      </mesh>
    </group>
  );
}

function Chair() {
  return (
    <group>
      <RoundedBox args={[0.46, 0.07, 0.44]} radius={0.03} position={[0, 0.46, 0.02]}>
        <meshStandardMaterial color={P.ink} roughness={0.55} />
      </RoundedBox>
      <RoundedBox args={[0.44, 0.52, 0.06]} radius={0.03} position={[0, 0.8, 0.23]} rotation-x={-0.12}>
        <meshStandardMaterial color={P.ink} roughness={0.55} />
      </RoundedBox>
      <mesh position={[0, 0.25, 0.02]}>
        <cylinderGeometry args={[0.025, 0.025, 0.4, 12]} />
        <meshStandardMaterial color="#3a3644" metalness={0.8} roughness={0.25} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <group key={i} position={[0, 0.06, 0.02]} rotation-y={a}>
            <mesh position={[0.15, 0, 0]}>
              <boxGeometry args={[0.3, 0.025, 0.035]} />
              <meshStandardMaterial color="#3a3644" metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh position={[0.29, -0.03, 0]}>
              <sphereGeometry args={[0.028, 12, 10]} />
              <meshStandardMaterial color={P.ink} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/* ---------------- progress + celebration ---------------- */

function ProgressRing({ pct, done }: { pct: number; done: boolean }) {
  const g = useRef<THREE.Group>(null);
  const arc = Math.max(0.02, Math.min(1, pct / 100)) * Math.PI * 2;
  useFrame((s) => {
    if (!g.current) return;
    const t = s.clock.elapsedTime;
    g.current.position.y = 1.72 + Math.sin(t * 1.2) * 0.04;
    g.current.lookAt(s.camera.position);
  });
  return (
    <group ref={g} position={[0.95, 1.72, -0.35]}>
      <mesh>
        <torusGeometry args={[0.2, 0.012, 12, 80]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.15} />
      </mesh>
      <mesh rotation-z={Math.PI / 2}>
        <torusGeometry args={[0.2, 0.024, 14, 120, arc]} />
        <meshBasicMaterial color={done ? P.ok : "#8f6bff"} toneMapped={false} />
      </mesh>
      <mesh>
        <circleGeometry args={[0.15, 48]} />
        <meshBasicMaterial color={done ? P.ok : P.violet} transparent opacity={0.22} />
      </mesh>
      {done && (
        <mesh>
          <sphereGeometry args={[0.07, 24, 16]} />
          <meshBasicMaterial color={P.ok} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

function Confetti({ count = 90 }: { count?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (Math.sin(i * 12.9898) * 43758.5453) % 1,
        z: (Math.sin(i * 78.233) * 12345.678) % 1,
        s: 0.35 + (((Math.sin(i * 3.7) * 999) % 1) + 1) * 0.3,
        o: ((Math.sin(i * 1.3) * 777) % 1 + 1) / 2,
        r: i * 1.7,
      })),
    [count],
  );
  const colors = useMemo(() => {
    const pal = [P.violet, "#8f6bff", "#ffcf5c", P.ok, "#ff7ab8", P.violet, "#ffffff"].map((c) => new THREE.Color(c));
    const arr = new Float32Array(seeds.length * 3);
    seeds.forEach((_, i) => pal[i % pal.length].toArray(arr, i * 3));
    return arr;
  }, [seeds]);
  const m = useMemo(() => new THREE.Object3D(), []);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    seeds.forEach((p, i) => {
      const k = (t * 0.22 * p.s + p.o) % 1;
      m.position.set(p.x * 1.25 + Math.sin(t * 2 + p.r) * 0.06, 2.3 - k * 2.3, p.z * 1.1 + 0.15);
      m.rotation.set(t * 3 * p.s + p.r, t * 2 + p.r, t * p.s);
      m.scale.setScalar(1);
      m.updateMatrix();
      ref.current?.setMatrixAt(i, m.matrix);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <instancedBufferAttribute attach="instanceColor" args={[colors, 3]} />
      <planeGeometry args={[0.028, 0.05]} />
      <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />
    </instancedMesh>
  );
}
