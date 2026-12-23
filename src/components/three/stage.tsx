"use client";

import { Component, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { useReducedMotion } from "motion/react";
import * as THREE from "three";
import { cx } from "@/lib/format";

/* ---------- window-wide pointer, so scenes react even when the cursor is elsewhere ---------- */

const pointer = new THREE.Vector2();
let listening = false;
function listen() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    },
    { passive: true },
  );
}
export function windowPointer() {
  listen();
  return pointer;
}

/* ---------- canvas host: mounts when near the viewport, pauses when it leaves ---------- */

class GLBoundary extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function Stage3D({
  children,
  className,
  camera,
  label,
  target = [0, 0, 0],
  parallax = 0.25,
  scaled,
}: {
  children: React.ReactNode;
  className?: string;
  camera: { position: [number, number, number]; fov?: number };
  label?: string;
  target?: [number, number, number];
  parallax?: number;
  /** Set when a parent is scaled with CSS, so the canvas takes its laid-out size. */
  scaled?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setVisible(e.isIntersecting);
        if (e.isIntersecting) setMounted(true);
      },
      { rootMargin: "240px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={host} className={cx("relative", className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {mounted && (
        <GLBoundary>
          <Canvas
            className="!absolute inset-0"
            frameloop={visible && !reduce ? "always" : "demand"}
            resize={scaled ? { offsetSize: true } : undefined}
            dpr={[1, 1.75]}
            camera={{ fov: 30, near: 0.1, far: 60, ...camera }}
            gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          >
            <Suspense fallback={null}>
              <Rig target={target} parallax={reduce ? 0 : parallax} />
              <Studio />
              {children}
            </Suspense>
          </Canvas>
        </GLBoundary>
      )}
    </div>
  );
}

/** Keeps the camera on its target and drifts it a little with the pointer. */
function Rig({ target, parallax }: { target: [number, number, number]; parallax: number }) {
  const get = useThree((s) => s.get);
  const base = useRef<THREE.Vector3 | null>(null);
  const look = useRef(new THREE.Vector3(...target));
  useLayoutEffect(() => {
    const cam = get().camera;
    base.current = cam.position.clone();
    cam.lookAt(look.current);
  }, [get]);
  useFrame((state, dt) => {
    if (!base.current || !parallax) return;
    const cam = state.camera;
    const p = windowPointer();
    const k = 1 - Math.exp(-dt * 2.5);
    cam.position.x += (base.current.x + p.x * parallax - cam.position.x) * k;
    cam.position.y += (base.current.y + p.y * parallax * 0.6 - cam.position.y) * k;
    cam.lookAt(look.current);
  });
  return null;
}

/** Soft studio light made only of in-scene light panels, so nothing is downloaded. */
export function Studio() {
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} />
      <directionalLight position={[-4, 2, -3]} intensity={0.6} color="#b9a2ff" />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 4, 2]} scale={[6, 2, 1]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.4} color="#b9a2ff" position={[-4, 1, 1]} scale={[2, 4, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.2} position={[4, 1, 2]} scale={[2, 4, 1]} rotation-y={-Math.PI / 2} />
        <Lightformer form="ring" intensity={1.5} color="#6b2cf5" position={[0, 1, -4]} scale={3} />
      </Environment>
    </>
  );
}

export const PALETTE = {
  ink: "#0b0a10",
  violet: "#6b2cf5",
  violetDeep: "#4c14d0",
  lav: "#e3d8ff",
  white: "#f7f6fb",
  graphite: "#6e6e73",
  ok: "#22c08a",
};
