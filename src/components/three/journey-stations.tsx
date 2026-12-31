"use client";

import { useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  Bubble,
  Fill,
  Float,
  HomeScreen,
  INK,
  LAV,
  Mark,
  Mirror,
  Motion,
  PAPER,
  Pencil,
  Phone,
  PhoneChecks,
  SOFT,
  Stroke,
  Tag,
  VIOLET,
  arc,
  circle,
  cubeEdges,
  kOf,
  ln,
  rr,
  sketchy,
  useFilm,
  type P,
} from "./film-kit";

/* The stations of the app, motion graphics and online store journeys. */

/** x on the reading side: the scenes below run right to left in Arabic. */
const useSide = () => (useFilm().rtl ? -1 : 1);

const TICK = ln([-0.17, 0.01], [-0.04, -0.13], [0.19, 0.15]);

/** A violet seal with a tick: approved, or fixed. */
function Approved({ at, scale = 1 }: { at: number; scale?: number }) {
  return (
    <group scale={scale}>
      <Fill w={0.8} h={0.8} r={0.4} color={VIOLET} at={at} dur={0.5} pop position={[0, 0, 0.01]} />
      <group position-z={0.02}>
        <Stroke pts={TICK} at={at + 0.25} dur={0.4} color={PAPER} width={2.6} />
      </group>
    </group>
  );
}

/* ----------------------------------- app ----------------------------------- */

const UI_LOGIN = {
  face: circle(0.2, 0, 0.62),
  f1: rr(0.9, 0.24, 0.06, 0, 0.1),
  f2: rr(0.9, 0.24, 0.06, 0, -0.24),
  link: ln([-0.2, -0.98], [0.2, -0.98]),
};
const UI_HOME = {
  title: ln([-0.45, 0.88], [0.05, 0.88]),
  me: circle(0.08, 0.4, 0.88),
  cards: [
    [-0.24, -0.12],
    [0.24, -0.12],
    [-0.24, -0.6],
    [0.24, -0.6],
  ].map(([x, y]) => ({ x, y, box: rr(0.42, 0.42, 0.06, x, y) })),
  bar: ln([-0.5, -0.94], [0.5, -0.94]),
  tabs: [-0.36, -0.12, 0.12, 0.36],
};
const UI_ITEM = {
  img: rr(0.98, 0.86, 0.06, 0, 0.5),
  t1: ln([-0.48, -0.1], [0.22, -0.1]),
  t: [-0.28, -0.41, -0.54].map((y, i) => ln([-0.48, y], [i === 2 ? 0.05 : 0.46, y])),
};

function LoginUi({ at }: { at: number }) {
  return (
    <group position-z={0.005}>
      <Fill w={0.4} h={0.4} r={0.2} color={LAV} at={at + 0.2} position={[0, 0.62, -0.002]} />
      <Stroke pts={UI_LOGIN.face} at={at} dur={0.6} color={VIOLET} width={1.8} />
      <Stroke pts={UI_LOGIN.f1} at={at + 0.3} dur={0.6} opacity={0.7} />
      <Stroke pts={UI_LOGIN.f2} at={at + 0.5} dur={0.6} opacity={0.7} />
      <Fill w={0.9} h={0.24} r={0.12} color={VIOLET} at={at + 0.9} pop position={[0, -0.64, 0]} />
      <Stroke pts={UI_LOGIN.link} at={at + 1.1} dur={0.3} opacity={0.5} />
    </group>
  );
}

function HomeUi({ at }: { at: number }) {
  return (
    <group position-z={0.005}>
      <Stroke pts={UI_HOME.title} at={at} dur={0.4} width={2.4} />
      <Stroke pts={UI_HOME.me} at={at + 0.1} dur={0.4} />
      <Fill w={0.9} h={0.42} r={0.07} color={VIOLET} at={at + 0.4} position={[0, 0.46, 0]} />
      {UI_HOME.cards.map((c, i) => (
        <group key={i}>
          <Fill w={0.42} h={0.42} r={0.06} color={i === 1 ? SOFT : LAV} at={at + 0.7 + i * 0.12} position={[c.x, c.y, -0.002]} />
          <Stroke pts={c.box} at={at + 0.6 + i * 0.12} dur={0.4} opacity={0.6} />
        </group>
      ))}
      <Stroke pts={UI_HOME.bar} at={at + 1.1} dur={0.4} opacity={0.35} />
      {UI_HOME.tabs.map((x, i) => (
        <Fill key={x} w={0.1} h={0.1} r={0.05} color={i ? INK : VIOLET} opacity={i ? 0.3 : 1} at={at + 1.2} pop position={[x, -1.06, 0]} />
      ))}
    </group>
  );
}

function ItemUi({ at }: { at: number }) {
  return (
    <group position-z={0.005}>
      <Fill w={0.98} h={0.86} r={0.06} color={LAV} at={at + 0.3} position={[0, 0.5, -0.002]} />
      <Stroke pts={UI_ITEM.img} at={at} dur={0.7} />
      <Stroke pts={UI_ITEM.t1} at={at + 0.5} dur={0.4} width={2.4} />
      {UI_ITEM.t.map((p, i) => (
        <Stroke key={i} pts={p} at={at + 0.7 + i * 0.1} dur={0.3} opacity={0.5} />
      ))}
      <Fill w={0.98} h={0.24} r={0.12} color={VIOLET} at={at + 1.1} pop position={[0, -0.88, 0]} />
    </group>
  );
}

const FLOW = [-1.45, 1.45].map((x) => ({
  line: arc(0.62, Math.PI * 0.8, Math.PI * 0.2, x, 0, 24),
  head: ln([x + 0.24, 0.38], [x + 0.5, 0.36], [x + 0.5, 0.63]),
}));

/** Every screen drawn, and how one leads to the next. */
export function Screens() {
  const { rtl } = useFilm();
  const s = useSide();
  return (
    <group position={[0, 1.75, 0]}>
      {[LoginUi, HomeUi, ItemUi].map((Ui, i) => (
        <Float key={i} position={[(i - 1) * 2.9 * s, 0, i === 1 ? 0.5 : 0]} rotation={[0, (1 - i) * 0.16 * s, 0]} phase={i * 1.3} amp={0.05}>
          <Phone at={i * 0.8}>
            <Mirror on={rtl}>
              <Ui at={0.6 + i * 0.8} />
            </Mirror>
          </Phone>
        </Float>
      ))}
      <Mirror on={rtl}>
        <group position-z={0.7}>
          {FLOW.map((f, i) => (
            <group key={i}>
              <Stroke pts={f.line} at={2.2 + i * 0.7} dur={0.7} color={VIOLET} width={2.2} />
              <Stroke pts={f.head} at={2.75 + i * 0.7} dur={0.3} color={VIOLET} width={2.2} />
            </group>
          ))}
        </group>
      </Mirror>
      <group position={[3.6 * s, -1.05, 0.6]}>
        <Approved at={4.2} />
      </group>
      <Tag i={0} position={[-2.9 * s, 1.75, 0]} at={1.2} />
      <Tag i={1} position={[0, 1.75, 0.5]} at={2.6} />
      <Tag i={2} position={[2.9 * s, 1.75, 0]} at={4.4} />
    </group>
  );
}

const WIN = rr(3.7, 2.75, 0.12);
const WIN_BAR = ln([-1.85, 1.02], [1.85, 1.02]);
/** Code, as its shape: indent, then the lengths of the words on the line. */
const CODE: [number, number[]][] = [
  [0, [0.45, 0.7]],
  [1, [0.3, 0.55, 0.35]],
  [1, [0.6, 0.4]],
  [2, [0.35, 0.8]],
  [2, [0.5, 0.3, 0.45]],
  [1, [0.25]],
  [1, [0.55, 0.65]],
  [0, [0.2]],
];
const CODE_WORDS = CODE.flatMap(([indent, words], row) => {
  let x = -1.55 + indent * 0.28;
  return words.map((w, i) => {
    const pts = ln([x, 0.74 - row * 0.27], [x + w, 0.74 - row * 0.27]);
    x += w + 0.14;
    return { pts, row, i };
  });
});

/** A code window whose lines are typed one after another. Code reads left to right in every language. */
function CodeWindow({ at }: { at: number }) {
  return (
    <group>
      <Fill w={3.7} h={2.75} r={0.12} at={at} opacity={1} position={[0, 0, -0.02]} />
      <Stroke pts={WIN} at={at} dur={1.1} width={1.6} />
      <Stroke pts={WIN_BAR} at={at + 0.4} dur={0.6} opacity={0.4} />
      {[0, 1, 2].map((i) => (
        <Fill key={i} w={0.12} h={0.12} r={0.06} color={i ? LAV : VIOLET} at={at + 0.5 + i * 0.1} pop position={[-1.62 + i * 0.2, 1.2, 0]} />
      ))}
      {CODE_WORDS.map(({ pts, row, i }) => (
        <Stroke
          key={`${row}-${i}`}
          pts={pts}
          at={at + 0.7 + row * 0.38 + i * 0.12}
          dur={0.25}
          width={3.4}
          color={i === 0 ? VIOLET : i === 1 ? INK : SOFT}
          opacity={i === 1 ? 0.8 : 1}
        />
      ))}
    </group>
  );
}

/** Coded once, running on both kinds of phone. */
export function Code() {
  const { rtl } = useFilm();
  const s = useSide();
  return (
    <>
      <group position={[-1.95 * s, 1.95, 0]} rotation-y={0.2 * s}>
        <CodeWindow at={0} />
        <Tag i={0} position={[0, 1.7, 0]} at={1} />
      </group>
      {[1.45, 3.3].map((x, i) => (
        <Float key={x} position={[x * s, 1.7, 0.9 - i * 0.3]} rotation={[0, -0.2 * s, 0]} phase={1 + i} amp={0.06}>
          <Phone at={1 + i * 0.4}>
            <Mirror on={rtl}>
              <HomeUi at={2 + i * 0.8} />
            </Mirror>
          </Phone>
          <Tag i={i + 1} position={[0, 1.65, 0]} at={2.4 + i * 0.8} />
        </Float>
      ))}
    </>
  );
}

const DB_TOP = circle(0.55).map(([x, y]) => [x, y * 0.32 + 0.5, 0] as P);
const DB_SIDE: P[] = [[-0.55, 0.5, 0], [-0.55, -0.5, 0], ...arc(0.55, Math.PI, Math.PI * 2, 0, 0, 30).map(([x, y]) => [x, y * 0.32 - 0.5, 0] as P), [0.55, 0.5, 0]];
const DB_RINGS = [0.17, -0.17].map((y) => arc(0.55, Math.PI, Math.PI * 2, 0, 0, 30).map(([x, q]) => [x, q * 0.32 + y, 0] as P));
const HEAD = circle(0.24, 0, 0.22);
const BODY: P[] = [...arc(0.46, 0, Math.PI, 0, -0.55, 30), [0.46, -0.55, 0]];
const BELL: P[] = [[-0.5, -0.36, 0], [-0.38, -0.2, 0], ...arc(0.38, Math.PI, 0, 0, 0.12, 26), [0.38, -0.2, 0], [0.5, -0.36, 0], [-0.5, -0.36, 0]];
const CLAPPER = arc(0.13, Math.PI, Math.PI * 2, 0, -0.38, 14);
const PANEL = rr(1.7, 1.2, 0.09);
const PANEL_SIDE = ln([-0.45, 0.6], [-0.45, -0.6]);
const BARS = [0.35, 0.6, 0.45, 0.8];
const HUB = rr(1.5, 1.5, 0.36);
const NODES: { at: [number, number]; line: P[] }[] = (
  [
    [-3, 3.0],
    [-3, 1.45],
    [3, 3.0],
    [3, 1.15],
  ] as [number, number][]
).map(([x, y]) => {
  const s = Math.sign(x);
  const c = new THREE.CubicBezierCurve(new THREE.Vector2(s * 0.8, 2), new THREE.Vector2(s * 1.5, 2), new THREE.Vector2(s * 1.4, y), new THREE.Vector2(s * 2, y));
  return { at: [x, y], line: c.getPoints(28).map((v) => [v.x, v.y, 0] as P) };
});

/** A dot that keeps running along a line while the chapter plays. */
function Pulse({ pts, at, phase }: { pts: P[]; at: number; phase: number }) {
  const { clock, station } = useFilm();
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!g.current) return;
    const c = clock.current;
    const on = c.phase === "play" && c.chapter === station && c.t > at;
    g.current.visible = on;
    if (!on) return;
    const k = (((c.t - at) / 1.5 + phase) % 1) * (pts.length - 1);
    const i = Math.floor(k);
    const [ax, ay] = pts[i];
    const [bx, by] = pts[Math.min(i + 1, pts.length - 1)];
    g.current.position.set(ax + (bx - ax) * (k - i), ay + (by - ay) * (k - i), 0.02);
  });
  return (
    <group ref={g} visible={false}>
      <Fill w={0.15} h={0.15} r={0.075} color={VIOLET} at={at} dur={0.1} position={[0, 0, 0]} order={1} />
    </group>
  );
}

/** The app in the middle, joined to everything behind it. */
export function Connect() {
  const node = (i: number, children: ReactNode) => (
    <Float position={[NODES[i].at[0], NODES[i].at[1], 0]} phase={i * 1.4} amp={0.04}>
      {children}
    </Float>
  );
  return (
    <>
      <group position={[0, 2, 0.05]}>
        <Fill w={1.5} h={1.5} r={0.36} color={VIOLET} at={0} pop opacity={1} position={[0, 0, 0]} />
        <Stroke pts={HUB} at={0} dur={0.8} color={VIOLET} width={1.6} />
        <group position-z={0.02}>
          <Mark at={0.4} scale={0.42} width={2.4} color={PAPER} fill={0} />
        </group>
      </group>
      {NODES.map((n, i) => (
        <group key={i}>
          <Stroke pts={n.line} at={0.9 + i * 0.6} dur={0.8} color={VIOLET} width={2} opacity={0.75} />
          <Pulse pts={n.line} at={2 + i * 0.6} phase={i * 0.25} />
        </group>
      ))}
      {node(
        0,
        <>
          <Fill shape={DB_SIDE} color={LAV} at={1.4} opacity={0.9} />
          <Stroke pts={DB_TOP} at={1.2} dur={0.6} width={1.6} />
          <Stroke pts={DB_SIDE} at={1.4} dur={0.7} width={1.6} />
          {DB_RINGS.map((p, i) => (
            <Stroke key={i} pts={p} at={1.7 + i * 0.15} dur={0.4} opacity={0.5} />
          ))}
          <Tag i={0} position={[0, 1.05, 0]} at={1.8} />
        </>,
      )}
      {node(
        1,
        <>
          <Fill shape={BODY} color={SOFT} at={2.1} opacity={0.8} />
          <Fill w={0.48} h={0.48} r={0.24} color={LAV} at={2} position={[0, 0.22, -0.005]} />
          <Stroke pts={HEAD} at={1.9} dur={0.5} width={1.6} />
          <Stroke pts={BODY} at={2.1} dur={0.6} width={1.6} />
        </>,
      )}
      {node(
        2,
        <>
          <Fill w={1.7} h={1.2} r={0.09} at={2.4} opacity={1} />
          <Stroke pts={PANEL} at={2.4} dur={0.8} width={1.6} />
          <Stroke pts={PANEL_SIDE} at={2.8} dur={0.4} opacity={0.5} />
          {[0.35, 0.12, -0.11].map((y, i) => (
            <Stroke key={y} pts={ln([-0.72, y], [-0.57, y])} at={2.9 + i * 0.1} dur={0.2} width={2} color={i ? INK : VIOLET} opacity={i ? 0.4 : 1} />
          ))}
          {BARS.map((h, i) => (
            <Fill key={i} w={0.16} h={h} r={0.03} color={i === 3 ? VIOLET : SOFT} at={3 + i * 0.15} position={[-0.2 + i * 0.27, -0.42 + h / 2, 0]} />
          ))}
          <Tag i={1} position={[0, 0.95, 0]} at={3} />
        </>,
      )}
      {node(
        3,
        <>
          <Fill shape={BELL} color={LAV} at={3.2} opacity={1} />
          <Stroke pts={BELL} at={3} dur={0.8} width={1.6} />
          <Stroke pts={CLAPPER} at={3.6} dur={0.3} width={1.6} />
          <Fill w={0.26} h={0.26} r={0.13} color={VIOLET} at={3.9} pop position={[0.36, 0.42, 0.01]} />
          <Tag i={2} position={[0, 0.9, 0]} at={3.8} />
        </>,
      )}
    </>
  );
}

const LENS = circle(0.95);
const LENS_HANDLE = ln([0.67, -0.67], [1.4, -1.4]);
const BUG = circle(0.3).map(([x, y]) => [x * 0.85, y * 1.25, 0] as P);
const BUG_LINES = [
  ln([0, 0.37], [0, -0.37]),
  ln([-0.24, 0.12], [-0.5, 0.28]),
  ln([-0.26, -0.04], [-0.54, -0.04]),
  ln([-0.22, -0.2], [-0.48, -0.36]),
  ln([0.24, 0.12], [0.5, 0.28]),
  ln([0.26, -0.04], [0.54, -0.04]),
  ln([0.22, -0.2], [0.48, -0.36]),
];

/** The app tried on both phones, and the faults found and fixed. */
export function AppTest() {
  const s = useSide();
  return (
    <>
      <group position={[-2.6 * s, 1.7, 0.2]} rotation-y={0.18 * s}>
        <Phone at={0}>
          <PhoneChecks />
        </Phone>
        <Tag i={0} position={[0, 1.65, 0]} at={1} />
      </group>
      <group position={[-0.5 * s, 1.75, 0.6]}>
        <Phone at={0.4}>
          <PhoneChecks />
        </Phone>
        <Tag i={1} position={[0, 1.65, 0]} at={1.8} />
      </group>
      <Float position={[2.5 * s, 2.1, 0.7]} phase={1.8} amp={0.1}>
        <Fill w={1.9} h={1.9} r={0.95} color={LAV} at={1.8} opacity={0.55} position={[0, 0, -0.02]} />
        <Stroke pts={LENS} at={1.4} dur={0.9} width={2} />
        <Stroke pts={LENS_HANDLE} at={2.1} dur={0.4} width={4} />
        <Stroke pts={BUG} at={2.4} dur={0.6} width={1.6} />
        {BUG_LINES.map((p, i) => (
          <Stroke key={i} pts={p} at={2.7 + i * 0.08} dur={0.3} width={1.4} />
        ))}
        <group position={[0.75, 0.7, 0.05]}>
          <Approved at={4.4} scale={0.85} />
        </group>
        <Tag i={2} position={[0, 1.45, 0]} at={4.4} />
      </Float>
    </>
  );
}

const LISTING = rr(2.05, 2.8, 0.14);
const LISTING_T = [ln([-0.2, 1.05], [0.7, 1.05]), ln([-0.2, 0.86], [0.35, 0.86])];
const SHOTS = [-0.6, 0, 0.6].map((x) => rr(0.5, 1.0, 0.07, x, -0.72));
const LIFT = [-1, 1].map((s) => ({ line: ln([s * 0.85, 1.75], [s * 1.6, 1.75]), head: ln([s * 1.42, 1.93], [s * 1.6, 1.75], [s * 1.42, 1.57]) }));

function Listing({ at }: { at: number }) {
  const s = useSide();
  return (
    <group>
      <Fill w={2.05} h={2.8} r={0.14} at={at} opacity={1} position={[0, 0, -0.02]} />
      <Stroke pts={LISTING} at={at} dur={1} width={1.6} />
      <group position={[-0.62 * s, 0.95, 0]}>
        <Fill w={0.55} h={0.55} r={0.14} color={VIOLET} at={at + 0.7} pop position={[0, 0, 0]} />
        <group position-z={0.01}>
          <Mark at={at + 0.9} scale={0.15} width={1.6} color={PAPER} fill={0} dot={false} />
        </group>
      </group>
      {LISTING_T.map((p, i) => (
        <Stroke key={i} pts={p} at={at + 0.8 + i * 0.1} dur={0.3} width={i ? 1.2 : 2.4} opacity={i ? 0.5 : 1} />
      ))}
      <Fill w={1.7} h={0.3} r={0.15} color={VIOLET} at={at + 1.3} pop position={[0, 0.28, 0]} />
      {SHOTS.map((p, i) => (
        <group key={i}>
          <Fill w={0.5} h={1} r={0.07} color={i === 1 ? SOFT : LAV} at={at + 1.5 + i * 0.15} position={[-0.6 + i * 0.6, -0.72, -0.005]} />
          <Stroke pts={p} at={at + 1.4 + i * 0.15} dur={0.5} opacity={0.6} />
        </group>
      ))}
    </group>
  );
}

/** The finished app on the phone, with its page on each store. */
export function Stores() {
  const { rtl } = useFilm();
  return (
    <>
      <group position={[0, 1.6, 0.6]}>
        <Phone at={0}>
          <HomeScreen at={0.6} />
        </Phone>
        <Tag i={0} position={[0, 1.65, 0]} at={1.4} />
      </group>
      {[-1, 1].map((s, i) => (
        <Float key={s} position={[s * 3, 1.75, 0]} rotation={[0, -s * 0.28, 0]} phase={i * 2} amp={0.05}>
          <Mirror on={rtl}>
            <Listing at={1.6 + i * 0.8} />
          </Mirror>
          <Tag i={i + 1} position={[0, 1.75, 0]} at={2.6 + i * 0.8} />
        </Float>
      ))}
      {LIFT.map((p, i) => (
        <group key={i} position-z={0.4}>
          <Stroke pts={p.line} at={1.2 + i * 0.8} dur={0.5} color={VIOLET} width={2.4} />
          <Stroke pts={p.head} at={1.6 + i * 0.8} dur={0.3} color={VIOLET} width={2.4} />
        </group>
      ))}
    </>
  );
}

/* ------------------------------ motion graphics ----------------------------- */

const BULB: P[] = [[-0.38, -0.95, 0], [-0.42, -0.72, 0], ...arc(1, Math.PI * 1.28, -Math.PI * 0.28, 0, 0.15, 48), [0.42, -0.72, 0], [0.38, -0.95, 0], [-0.38, -0.95, 0]];
const BULB_BASE = [ln([-0.36, -1.1], [0.36, -1.1]), ln([-0.32, -1.25], [0.32, -1.25]), ln([-0.18, -1.4], [0.18, -1.4])];
const FILAMENT = ln([-0.18, -0.9], [-0.3, -0.05], [-0.12, 0.2], [0, -0.05], [0.12, 0.2], [0.3, -0.05], [0.18, -0.9]);
const RAYS: P[] = Array.from({ length: 9 }, (_, i) => Math.PI * (-0.12 + (i / 8) * 1.24)).flatMap((a) => [
  [Math.cos(a) * 1.28, 0.15 + Math.sin(a) * 1.28, 0] as P,
  [Math.cos(a) * 1.58, 0.15 + Math.sin(a) * 1.58, 0] as P,
]);

export function Spark() {
  return (
    <>
      <Float position={[0, 1.95, 0]} amp={0.05}>
        <Fill shape={BULB} color={LAV} at={2} dur={1.2} opacity={1} />
        <Stroke pts={BULB} at={0} dur={1.4} width={1.7} />
        {BULB_BASE.map((p, i) => (
          <Stroke key={i} pts={p} at={1 + i * 0.12} dur={0.3} width={2.4} />
        ))}
        <Stroke pts={FILAMENT} at={1.4} dur={0.9} color={VIOLET} width={2.4} />
        <Stroke pts={RAYS} at={2.2} dur={0.9} segments color={VIOLET} width={2.4} />
        <Tag i={2} position={[0, 2.05, 0]} at={3} />
      </Float>
      <Float position={[-3.2, 2.5, 0.8]} phase={1.4}>
        <Bubble at={0.6} />
        <Tag i={0} position={[0, 0.85, 0]} at={1.2} />
      </Float>
      <group position={[3.2, 1.6, 0.5]}>
        {[
          { x: -0.75, y: 0, z: -0.1 },
          { x: 0.75, y: 0, z: -0.1 },
          { x: 0, y: -0.15, z: 0.1 },
        ].map((q, i) => (
          <group key={i} position={[q.x, q.y, q.z]} scale={i === 2 ? 1.25 : 1}>
            <Fill shape={BODY} color={i === 2 ? VIOLET : LAV} at={1.6 + i * 0.25} opacity={1} />
            <Fill w={0.48} h={0.48} r={0.24} color={i === 2 ? VIOLET : LAV} at={1.5 + i * 0.25} position={[0, 0.22, -0.005]} />
            <Stroke pts={HEAD} at={1.4 + i * 0.25} dur={0.5} width={1.6} color={i === 2 ? VIOLET : INK} />
            <Stroke pts={BODY} at={1.5 + i * 0.25} dur={0.6} width={1.6} color={i === 2 ? VIOLET : INK} />
          </group>
        ))}
        <Tag i={1} position={[0, 1.05, 0]} at={2} />
      </group>
    </>
  );
}

const SCRIPT = rr(3, 3.6, 0.1);
const SCRIPT_TITLE = ln([-0.55, 1.42], [0.55, 1.42]);
/** Scene heads and what's said in them. */
const SCENES = [0.98, -0.02, -1.02].map((y, i) => ({
  no: rr(0.34, 0.26, 0.07, -1.1, y),
  head: ln([-0.78, y], [0.35, y]),
  say: [0.26, 0.45, 0.64].slice(0, i === 1 ? 2 : 3).map((d, k) => ln([-0.78, y - d], [k === 2 || (i === 1 && k === 1) ? 0.3 : 1.15, y - d])),
}));

export function Script() {
  const { rtl } = useFilm();
  const s = useSide();
  return (
    <>
      <group position={[0, 1.95, 0]} rotation-x={-0.12}>
        <Fill w={3} h={3.6} r={0.1} opacity={1} position={[0, 0, -0.02]} />
        <Stroke pts={SCRIPT} dur={1.2} width={1.5} />
        <Stroke pts={SCRIPT_TITLE} at={0.6} dur={0.4} width={2.8} />
        <Mirror on={rtl}>
          {SCENES.map((c, i) => (
            <group key={i}>
              <Fill w={0.34} h={0.26} r={0.07} color={VIOLET} at={1 + i * 1.1} pop position={[-1.1, [0.98, -0.02, -1.02][i], 0]} />
              <Stroke pts={c.head} at={1.1 + i * 1.1} dur={0.3} width={2} />
              {c.say.map((p, k) => (
                <Stroke key={k} pts={p} at={1.3 + i * 1.1 + k * 0.25} dur={0.3} opacity={0.5} />
              ))}
            </group>
          ))}
        </Mirror>
        <Tag i={0} position={[0, 2.05, 0]} at={1.2} />
      </group>
      <Float position={[2.7 * s, 1.75, 0.9]} rotation={[0, -0.3 * s, 0.6 * s]} amp={0.14} speed={1.8}>
        <Pencil />
      </Float>
      <group position={[-2.75 * s, 1.75, 0.6]}>
        <Stroke pts={circle(0.78)} at={4.2} dur={0.6} color={VIOLET} width={1.8} opacity={0.6} />
        <Approved at={4.4} scale={1.4} />
        <Tag i={1} position={[0, 1.15, 0]} at={4.5} />
      </group>
    </>
  );
}

const FRAME = rr(1.5, 0.9, 0.05);
const FRAME_NOTE = ln([-0.72, -0.62], [0.2, -0.62]);
/** What each shot shows, roughly, as a storyboard would. */
const SHOT_ART: P[][][] = [
  [ln([-0.7, -0.25], [-0.3, 0.15], [-0.05, -0.1], [0.25, 0.25], [0.7, -0.25]), sketchy(0.12, 0.42, 0.26, 1)],
  [sketchy(0.13, -0.2, 0.18, 2), ln([-0.45, -0.38], [-0.38, -0.08], [-0.02, -0.08], [0.05, -0.38]), ln([0.2, 0.2], [0.6, 0.2]), ln([0.2, 0.05], [0.5, 0.05])],
  [rr(0.34, 0.66, 0.06), ln([-0.6, 0], [-0.32, 0]), ln([0.32, 0], [0.6, 0])],
  [sketchy(0.25, 0, 0, 4), ln([-0.6, 0.3], [-0.32, 0.14]), ln([0.6, 0.3], [0.32, 0.14]), ln([-0.6, -0.3], [-0.32, -0.14]), ln([0.6, -0.3], [0.32, -0.14])],
  [ln([-0.55, -0.3], [-0.2, -0.05], [0.1, -0.15], [0.55, 0.28]), ln([0.32, 0.28], [0.55, 0.28], [0.52, 0.06])],
  [],
];

export function Board() {
  const { rtl } = useFilm();
  const s = useSide();
  return (
    <group position={[0, 1.95, 0]} rotation-x={-0.1}>
      {SHOT_ART.map((art, i) => {
        const x = ((i % 3) - 1) * 1.95 * s;
        const y = i < 3 ? 0.85 : -0.75;
        const at = 0.3 + i * 0.6;
        return (
          <Motion key={i} at={at} dur={0.7} position={[x, y, 0]} from={[0, 0.5, 0.8]}>
            <Fill w={1.5} h={0.9} r={0.05} color={i === 5 ? VIOLET : PAPER} at={at} opacity={1} />
            <Stroke pts={FRAME} at={at} dur={0.6} width={1.6} />
            <Mirror on={rtl}>
              {art.map((p, k) => (
                <Stroke key={k} pts={p} at={at + 0.4 + k * 0.12} dur={0.5} width={1.5} opacity={k ? 0.6 : 0.9} />
              ))}
              <Stroke pts={FRAME_NOTE} at={at + 0.7} dur={0.3} opacity={0.4} />
            </Mirror>
            {i === 5 && (
              <group position-z={0.01}>
                <Mark at={at + 0.5} scale={0.26} width={2} color={PAPER} fill={0} />
              </group>
            )}
          </Motion>
        );
      })}
      <Tag i={0} position={[-1.95 * s, 1.7, 0]} at={1.4} />
      <Tag i={1} position={[1.95 * s, 1.7, 0]} at={4.2} />
    </group>
  );
}

const VIEW = rr(5.2, 2.3, 0.1);
const TRACKS = rr(5.2, 1.0, 0.1);
/** A ball crossing the frame in three falling bounces. */
const BOUNCE: P[] = (() => {
  const out: P[] = [];
  const hops = [
    [-2.1, -0.6, 1.5],
    [-0.6, 0.35, 0.95],
    [0.35, 0.95, 0.5],
  ];
  for (const [a, b, h] of hops) for (let i = 0; i <= 20; i++) out.push([a + ((b - a) * i) / 20, -0.75 + 4 * h * (i / 20) * (1 - i / 20), 0]);
  return out;
})();
const KEYS = [0, 10, 20, 31, 41, 52, 62].map((i) => BOUNCE[i]);
const CUBE = cubeEdges(0.85, 0.85, 0.85);
const ROWS = [0.24, 0, -0.24].map((y, i) => ({ y, line: ln([-2.35, y], [2.35, y]), keys: [[-1.9, -0.7, 0.9], [-1.3, 0.2, 1.6], [-0.4, 1.2]][i] }));
const LOOP = 2.4;

/** 0..1 along the clip that plays in the viewport, over and over. */
function useClip(at: number) {
  const { clock, station } = useFilm();
  return () => {
    const c = clock.current;
    if (c.phase !== "play" || c.chapter !== station || c.t < at) return null;
    return ((c.t - at) / LOOP) % 1;
  };
}

function Ball({ at }: { at: number }) {
  const { rtl } = useFilm();
  const clip = useClip(at);
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!g.current) return;
    const k = clip();
    const [x, y] = BOUNCE[k === null ? BOUNCE.length - 1 : Math.min(BOUNCE.length - 1, Math.floor(k * BOUNCE.length))];
    g.current.position.set(rtl ? -x : x, y, 0.02);
  });
  return (
    <group ref={g}>
      <Fill w={0.36} h={0.36} r={0.18} color={VIOLET} at={at - 0.4} dur={0.4} position={[0, 0, 0]} />
    </group>
  );
}

function Playhead({ at, w, h, still }: { at: number; w: number; h: number; still: number }) {
  const { rtl } = useFilm();
  const clip = useClip(at);
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.position.x = (rtl ? -1 : 1) * ((clip() ?? still) - 0.5) * w;
  });
  return (
    <group ref={g} position-z={0.02}>
      <Fill w={0.035} h={h} r={0} color={VIOLET} at={at - 0.4} dur={0.4} position={[0, 0, 0]} order={1} />
      <Fill w={0.17} h={0.17} r={0.085} color={VIOLET} at={at - 0.4} dur={0.4} position={[0, h / 2, 0]} order={1} />
    </group>
  );
}

function Spin({ children }: { children: ReactNode }) {
  const { reduce } = useFilm();
  const g = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (g.current && !reduce) g.current.rotation.set(0.45, s.clock.elapsedTime * 0.7, 0);
  });
  return (
    <group ref={g} rotation={[0.45, 0.6, 0]}>
      {children}
    </group>
  );
}

export function Animate() {
  const { rtl } = useFilm();
  const s = useSide();
  return (
    <>
      <group position={[0, 2.35, 0]}>
        <Fill w={5.2} h={2.3} r={0.1} opacity={1} position={[0, 0, -0.5]} />
        <Stroke pts={VIEW} dur={1.2} width={1.6} />
        <Mirror on={rtl}>
          <Stroke pts={ln([-2.35, -0.95], [2.35, -0.95])} at={0.6} dur={0.6} opacity={0.35} />
          <Stroke pts={BOUNCE} at={1} dur={1.6} color={SOFT} width={1.8} />
          {KEYS.map(([x, y], i) => (
            <group key={i} position-z={0.005}>
              <Stroke pts={circle(0.18, x, y)} at={1.2 + i * 0.18} dur={0.4} opacity={0.35} />
            </group>
          ))}
        </Mirror>
        <Ball at={2.8} />
        <group position={[1.65 * s, 0, 0.1]}>
          <Spin>
            <Stroke pts={CUBE} at={1.4} dur={1.4} segments width={1.8} />
          </Spin>
        </group>
        <Tag i={0} position={[-1.7 * s, 1.4, 0]} at={1.4} />
        <Tag i={1} position={[1.6 * s, 1.4, 0]} at={2.4} />
      </group>
      <group position={[0, 0.62, 0.3]}>
        <Fill w={5.2} h={1} r={0.1} at={0.6} opacity={1} position={[0, 0, -0.02]} />
        <Stroke pts={TRACKS} at={0.6} dur={1} width={1.6} />
        <Mirror on={rtl}>
          {ROWS.map((r, i) => (
            <group key={i}>
              <Stroke pts={r.line} at={1 + i * 0.15} dur={0.6} opacity={0.25} />
              {r.keys.map((x, k) => (
                <group key={k}>
                  {k > 0 && <Fill w={x - r.keys[k - 1]} h={0.1} r={0.05} color={i === 1 ? SOFT : LAV} at={1.6 + i * 0.2 + k * 0.2} position={[(x + r.keys[k - 1]) / 2, r.y, 0]} />}
                  <Fill w={0.15} h={0.15} r={0.03} color={INK} at={1.4 + i * 0.2 + k * 0.2} pop position={[x, r.y, 0.004]} />
                </group>
              ))}
            </group>
          ))}
        </Mirror>
        <Playhead at={2.8} w={4.7} h={0.86} still={0.98} />
        <Tag i={2} position={[1.9 * s, -0.65, 0.3]} at={3.4} />
      </group>
    </>
  );
}

/** The two halves of a soundtrack, as upright strokes: the voice, and the music under it. */
const WAVES = [0, 1].map((n) =>
  Array.from({ length: 46 }, (_, i) => {
    const x = -2.7 + (i / 45) * 5.4;
    const talk = Math.pow(Math.abs(Math.sin(i * 0.42 + 0.4)), 0.7) * (0.55 + 0.45 * Math.sin(i * 1.9));
    const h = n ? 0.1 + 0.16 * Math.abs(Math.sin(i * 0.85) + 0.4 * Math.sin(i * 2.3)) : 0.07 + 0.62 * Math.abs(talk);
    return [[x, -h, 0] as P, [x, h, 0] as P];
  }).flat(),
);
const MIC = rr(0.62, 1.15, 0.31, 0, 0.35);
const MIC_CUP = arc(0.52, Math.PI, Math.PI * 2, 0, 0.25, 24);
const MIC_STAND = ln([0, -0.27], [0, -0.75], [-0.35, -0.75], [0.35, -0.75]);
const MIC_GRILL = [0.6, 0.42, 0.24].map((y) => ln([-0.2, y], [0.2, y]));
const NOTES = [ln([-0.3, -0.45], [-0.3, 0.5], [0.4, 0.68], [0.4, -0.28]), ln([-0.3, 0.3], [0.4, 0.48])];

export function Sound() {
  const s = useSide();
  return (
    <>
      <group position={[0, 1.35, 0.2]}>
        <Fill w={6} h={2} r={0.14} opacity={1} position={[0, 0, -0.02]} />
        <Stroke pts={rr(6, 2, 0.14)} dur={1.2} width={1.6} />
        <group position-y={0.32} scale-y={0.8}>
          <Stroke pts={WAVES[0]} at={0.8} dur={2.4} segments color={VIOLET} width={2.8} />
        </group>
        <group position-y={-0.6} scale-y={0.8}>
          <Stroke pts={WAVES[1]} at={1.8} dur={2.4} segments color={INK} width={2} opacity={0.55} />
        </group>
        <Playhead at={3} w={5.4} h={1.75} still={0.98} />
        <Tag i={2} position={[0, 1.3, 0]} at={3.4} />
      </group>
      <Float position={[-2.3 * s, 2.92, 0.5]} phase={0.6} amp={0.04}>
        <group scale={0.68}>
        <Fill w={0.62} h={1.15} r={0.31} color={LAV} at={1} position={[0, 0.35, -0.005]} />
        <Stroke pts={MIC} at={0.6} dur={0.8} width={1.7} />
        {MIC_GRILL.map((p, i) => (
          <Stroke key={i} pts={p} at={1 + i * 0.1} dur={0.3} opacity={0.5} />
        ))}
        <Stroke pts={MIC_CUP} at={1} dur={0.5} width={1.7} />
        <Stroke pts={MIC_STAND} at={1.3} dur={0.4} width={1.7} />
        </group>
        <Tag i={0} position={[0, 0.9, 0]} at={1.4} />
      </Float>
      <Float position={[2.3 * s, 2.98, 0.5]} phase={2} amp={0.06}>
        <group scale={0.72}>
        {NOTES.map((p, i) => (
          <Stroke key={i} pts={p} at={1.6 + i * 0.3} dur={0.7} width={2.2} />
        ))}
        <Fill w={0.36} h={0.28} r={0.14} color={VIOLET} at={2.2} pop position={[-0.45, -0.45, 0]} />
        <Fill w={0.36} h={0.28} r={0.14} color={VIOLET} at={2.4} pop position={[0.25, -0.28, 0]} />
        </group>
        <Tag i={1} position={[0, 0.84, 0]} at={2.4} />
      </Float>
    </>
  );
}

const WIDE = rr(4.3, 2.42, 0.1);
const TALL = rr(1.36, 2.42, 0.12);
const PLAY = ln([-0.16, -0.24], [0.27, 0], [-0.16, 0.24], [-0.16, -0.24]);
const SLATE = rr(1.7, 1.05, 0.06, 0, -0.2);
const SLATE_ARM: P[] = ln([0, 0], [1.7, 0], [1.7, 0.24], [0, 0.24], [0, 0]);
const STRIPES = [0.25, 0.65, 1.05, 1.45].map((x) => ln([x, 0], [x + 0.16, 0.24]));

function PlayButton({ at, scale = 1 }: { at: number; scale?: number }) {
  return (
    <group scale={scale} position-z={0.02}>
      <Fill w={1} h={1} r={0.5} color={PAPER} at={at} pop opacity={1} position={[0, 0, 0]} order={1} />
      <Fill shape={PLAY} color={VIOLET} at={at + 0.3} position={[0, 0, 0.01]} order={2} />
    </group>
  );
}

function SlateArm({ at }: { at: number }) {
  const { clock, station, rtl } = useFilm();
  const s = rtl ? -1 : 1;
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.rotation.z = s * 0.45 * (1 - kOf(clock.current, station, at, 0.35));
  });
  return (
    <group ref={g} position={[-0.85 * s, 0.36, 0]} rotation-z={0.45 * s}>
      <Fill shape={SLATE_ARM} color={PAPER} at={0.8} opacity={1} />
      <Stroke pts={SLATE_ARM} at={0.8} dur={0.7} width={1.6} />
      {STRIPES.map((p, i) => (
        <Stroke key={i} pts={p} at={1.1 + i * 0.1} dur={0.3} width={3} color={VIOLET} />
      ))}
    </group>
  );
}

/** The finished film, wide and tall. */
export function Film() {
  const { rtl } = useFilm();
  const s = useSide();
  return (
    <>
      <group position={[-1.1 * s, 2.15, 0]} rotation-y={0.1 * s}>
        <Fill w={4.3} h={2.42} r={0.1} color={VIOLET} at={0.6} opacity={1} position={[0, 0, -0.02]} />
        <Stroke pts={WIDE} dur={1.1} width={1.6} />
        <PlayButton at={1.6} />
        <Tag i={0} position={[0, 1.55, 0]} at={1.6} />
      </group>
      <Float position={[2.55 * s, 2, 0.6]} rotation={[0, -0.22 * s, 0]} phase={1} amp={0.06}>
        <Fill w={1.36} h={2.42} r={0.12} color={SOFT} at={1.8} opacity={1} position={[0, 0, -0.02]} />
        <Stroke pts={TALL} at={1.4} dur={0.9} width={1.6} />
        <PlayButton at={2.6} scale={0.62} />
        <Tag i={1} position={[0, 1.55, 0]} at={2.8} />
      </Float>
      <group position={[1 * s, 0.95, 1.5]} rotation-y={-0.12 * s} scale={0.9}>
        <Mirror on={rtl}>
          <Fill w={1.7} h={1.05} r={0.06} color={INK} at={0.7} opacity={1} position={[0, -0.2, -0.01]} />
          <Stroke pts={SLATE} at={0.5} dur={0.8} width={1.6} />
          {[0, -0.22, -0.44].map((y, i) => (
            <Stroke key={y} pts={ln([-0.65, y], [i === 1 ? 0.2 : 0.6, y])} at={1.2 + i * 0.12} dur={0.3} color={PAPER} opacity={i ? 0.6 : 1} width={i ? 1.2 : 2} />
          ))}
          <SlateArm at={3.6} />
        </Mirror>
      </group>
      <Tag i={2} position={[1.7 * s, 0.02, 1.2]} at={3.8} />
    </>
  );
}

/* ------------------------------- online store ------------------------------- */

const TILE = rr(1.5, 1.5, 0.34);
const BRACKETS = [ln([-0.24, 0.32], [-0.52, 0], [-0.24, -0.32]), ln([0.24, 0.32], [0.52, 0], [0.24, -0.32]), ln([0.09, 0.42], [-0.09, -0.42])];

/** Stands where the platform's logo does on the Salla, Zid and Shopify journeys: this store is our own code. */
export function CodeTile({ at }: { at: number }) {
  return (
    <group>
      <Fill w={1.5} h={1.5} r={0.34} color={VIOLET} at={at} opacity={1} pop />
      <Stroke pts={TILE} at={at} dur={0.9} color={VIOLET} width={1.5} />
      <group position-z={0.01}>
        {BRACKETS.map((p, i) => (
          <Stroke key={i} pts={p} at={at + 0.5 + i * 0.25} dur={0.4} color={PAPER} width={3} />
        ))}
      </group>
    </group>
  );
}

const SHELF_Y = [0.55, 1.6, 2.65];
const SHELVES = SHELF_Y.map((y) => ln([-1.5, y], [1.5, y]));
const POSTS = [ln([-1.5, 0], [-1.5, 3.55]), ln([1.5, 0], [1.5, 3.55])];
const STOCK = SHELF_Y.flatMap((y, r) =>
  [-0.95, 0, 0.95].map((x, c) => {
    const w = [0.62, 0.5, 0.7][(r + c) % 3];
    const h = [0.66, 0.5, 0.42][(r * 2 + c) % 3];
    return { x, y: y + h / 2 + 0.02, w, h, box: rr(w, h, 0.04), color: (r + c) % 3 === 0 ? VIOLET : (r + c) % 3 === 1 ? LAV : SOFT };
  }),
);
const STOCK_PANEL = rr(3.1, 2.7, 0.12);
const STOCK_ROWS = [0.55, 0.05, -0.45, -0.95].map((y, i) => ({
  y,
  thumb: rr(0.32, 0.32, 0.05, -1.22, y),
  name: ln([-0.92, y + 0.07], [-0.3, y + 0.07]),
  sub: ln([-0.92, y - 0.08], [-0.55, y - 0.08]),
  full: [0.85, 0.55, 0.95, 0.3][i],
}));
const PRICE_TAG: P[] = ln([-0.55, 0], [-0.2, 0.36], [0.6, 0.36], [0.6, -0.36], [-0.2, -0.36], [-0.55, 0]);
const PERCENT = [ln([0.05, -0.16], [0.35, 0.16]), circle(0.07, 0.07, 0.12), circle(0.07, 0.34, -0.12)];

/** Products on the shelf, and the same products counted in the dashboard. */
export function Stock() {
  const { rtl } = useFilm();
  const s = useSide();
  return (
    <>
      <group position={[-2.1 * s, 0, 0]} rotation-y={0.22 * s}>
        {POSTS.map((p, i) => (
          <Stroke key={i} pts={p} at={i * 0.15} dur={0.8} width={1.6} />
        ))}
        {SHELVES.map((p, i) => (
          <Stroke key={i} pts={p} at={0.3 + i * 0.15} dur={0.6} width={2.4} />
        ))}
        {STOCK.map((b, i) => (
          <Motion key={i} at={0.9 + i * 0.2} dur={0.6} position={[b.x, b.y, 0.01]} from={[0, 0.5, 0.5]}>
            <Fill w={b.w} h={b.h} r={0.04} color={b.color} at={0.9 + i * 0.2} opacity={1} />
            <Stroke pts={b.box} at={0.9 + i * 0.2} dur={0.4} width={1.4} />
          </Motion>
        ))}
        <Tag i={0} position={[0, 3.85, 0]} at={1.4} />
      </group>
      <group position={[1.95 * s, 1.85, 0.5]} rotation-y={-0.18 * s}>
        <Fill w={3.1} h={2.7} r={0.12} at={1} opacity={1} position={[0, 0, -0.02]} />
        <Stroke pts={STOCK_PANEL} at={1} dur={1} width={1.6} />
        <Mirror on={rtl}>
          <Stroke pts={ln([-1.35, 1.02], [-0.35, 1.02])} at={1.5} dur={0.4} width={2.6} />
          {STOCK_ROWS.map((r, i) => (
            <group key={i}>
              <Fill w={0.32} h={0.32} r={0.05} color={i % 2 ? SOFT : LAV} at={1.8 + i * 0.3} position={[-1.22, r.y, -0.002]} />
              <Stroke pts={r.thumb} at={1.7 + i * 0.3} dur={0.4} opacity={0.6} />
              <Stroke pts={r.name} at={1.9 + i * 0.3} dur={0.3} width={1.8} />
              <Stroke pts={r.sub} at={2 + i * 0.3} dur={0.3} opacity={0.4} />
              <Fill w={1.25} h={0.13} r={0.065} color={LAV} at={2 + i * 0.3} position={[0.65, r.y, 0]} />
              <Fill w={1.25 * r.full} h={0.13} r={0.065} color={VIOLET} at={2.4 + i * 0.3} dur={0.9} position={[0.025 + (1.25 * r.full) / 2, r.y, 0.003]} />
            </group>
          ))}
        </Mirror>
        <Tag i={1} position={[0, 1.75, 0]} at={2.4} />
        <Float position={[1.35 * s, -1.35, 0.5]} rotation={[0, 0, 0.12]} amp={0.05} speed={1.4}>
          <Fill shape={PRICE_TAG} color={PAPER} at={3.8} opacity={1} />
          <Stroke pts={PRICE_TAG} at={3.8} dur={0.7} width={1.8} />
          <Fill w={0.12} h={0.12} r={0.06} color={VIOLET} at={4.2} pop position={[-0.28, 0, 0.004]} />
          {PERCENT.map((p, i) => (
            <Stroke key={i} pts={p} at={4.2 + i * 0.15} dur={0.3} color={VIOLET} width={2} />
          ))}
          <Tag i={2} position={[0, -0.65, 0]} at={4.4} />
        </Float>
      </group>
    </>
  );
}
