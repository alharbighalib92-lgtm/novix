"use client";

import Link from "next/link";
import { animate, useInView, useReducedMotion } from "motion/react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useT } from "@/lib/use-t";
import { cx, RIYAL, plainMoney, riyal } from "@/lib/format";
import type { L } from "@/lib/types";
import css from "./widgets.module.css";

const V = "#7a3dff";
const INK = "#16131b";
const u = (n: number) => `calc(var(--u) * ${n})`;
const delay = (d: number) => ({ "--d": d }) as React.CSSProperties;
const inOut = (x: number) => (x < 0.5 ? 8 * x ** 4 : 1 - 8 * (1 - x) ** 4);
const steady = (x: number) => x;
const spinDown = (x: number) => 1 - (1 - x) ** 3.2;

const On = createContext(false);

/** The number a widget shows on its way to `target`: from 0 when its tile lands, from the old value when live data changes. */
function useRun(target: number, wait: number, duration: number, ease: (x: number) => number = inOut) {
  const on = useContext(On);
  const still = useReducedMotion();
  const [v, setV] = useState(0);
  const at = useRef(0);
  const first = useRef(true);
  useEffect(() => {
    if (!on || still) return;
    const c = animate(at.current, target, {
      duration, ease, delay: first.current ? wait : 0,
      onUpdate: (x) => { at.current = x; setV(x); },
      onComplete: () => { first.current = false; },
    });
    return () => c.stop();
  }, [on, still, target, wait, duration, ease]);
  return still ? target : v;
}

/** The grey wall. It leans a little towards the pointer. */
export function WidgetWall({ children, label }: { children: React.ReactNode; label: string }) {
  const grid = useRef<HTMLDivElement>(null);
  const lean = (x: number, y: number) => {
    grid.current?.style.setProperty("--ry", `${x * 3}deg`);
    grid.current?.style.setProperty("--rx", `${-y * 3}deg`);
  };
  return (
    <div className={css.box}>
      <section
        className={css.wall}
        aria-label={label}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          lean((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
        }}
        onPointerLeave={() => lean(0, 0)}
      >
        <div ref={grid} className={css.grid}>{children}</div>
      </section>
    </div>
  );
}

type Area = "map" | "wal" | "bot" | "web" | "clk" | "pro" | "cal";
const SHAPE: Partial<Record<Area, string>> = { map: css.big, cal: css.big, web: css.wide };

function Tile({ area, i, dark, href, label, children }: { area: Area; i: number; dark?: boolean; href?: string; label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useInView(ref, { once: true, amount: 0.25 });
  const cls = cx(css.tile, SHAPE[area], dark ? css.dark : css.light, on && css.on);
  const face = <div className={css.face} style={{ "--i": i } as React.CSSProperties}><On value={on}>{children}</On></div>;
  return (
    <div ref={ref} style={{ gridArea: area }} className="min-w-0">
      {href ? <Link href={href} aria-label={label} className={cls}>{face}</Link> : <div role="img" aria-label={label} className={cls}>{face}</div>}
    </div>
  );
}

const Bolt = ({ size, color = "#fff" }: { size: number; color?: string }) => (
  <svg viewBox="0 0 24 24" fill={color} aria-hidden="true" style={{ width: u(size), height: u(size), flex: "none" }}>
    <path d="M13.6 1.5 4.2 13.4c-.4.5 0 1.1.6 1.1h5.6l-1.7 7.6c-.2.8.8 1.3 1.3.7l9.7-12.1c.4-.5 0-1.2-.6-1.2h-5.4l1.4-7.3c.1-.9-1-1.4-1.5-.7z" />
  </svg>
);
const count = (n: number) => Math.round(n).toLocaleString("en");

/* ---------------- the road ---------------- */

const ROADS = ["M-20 330H1340", "M-20 760C240 760 360 640 620 640S1000 560 1340 560", "M330-20V640C330 800 420 860 420 1020", "M860-20C860 200 760 300 760 480S900 760 900 1020", "M1130-20V1020", "M-20 520 330 460", "M620 640 560 1020", "M-20 930 420 900 900 930 1340 880", "M560-20 600 330 540 645"];
const ROUTE = "M1130 940V640C1130 590 1100 566 1040 572C900 582 760 640 620 640C500 640 430 668 330 716V460Q330 330 210 330H170";
const STOPS: { name: L; d: string }[] = [
  { name: { ar: "التصميم", en: "Design" }, d: "M7 17.5 17.4 7.1a2 2 0 0 1 2.8 2.8L9.8 20.3 6 21z" },
  { name: { ar: "التطوير", en: "Build" }, d: "M9 8l-5 5 5 5M16 8l5 5-5 5" },
  { name: { ar: "الإطلاق", en: "Launch" }, d: "M12.5 21V6M6.5 12l6-6 6 6" },
];
const NOW: L = { ar: "الآن", en: "Now" };
const DONE: L = { ar: "تم", en: "Done" };
const NEXT: L = { ar: "بعدها", en: "Next" };

/** `at` is how far the project is, 0 to 1. `stop` is the step it is on, 0 to 3 (3: all done, -1: not started). */
export function RoadTile({ i, href, title, sub, at, stop }: { i: number; href: string; title: string; sub: string; at: number; stop: number }) {
  return <Tile area="map" i={i} href={href} label={`${title}. ${sub}`}><Road title={title} sub={sub} at={at} stop={stop} /></Tile>;
}
function Road({ title, sub, at, stop }: { title: string; sub: string; at: number; stop: number }) {
  const { p } = useT();
  const go = useRun(0.07 + 0.93 * at, 0.7, 1.9);
  const route = useRef<SVGPathElement>(null);
  const mark = useRef<SVGGElement>(null);
  useEffect(() => {
    const r = route.current;
    if (!r) return;
    const len = r.getTotalLength();
    const a = r.getPointAtLength(len * go);
    const b = r.getPointAtLength(Math.max(0, len * go - 4));
    const c = r.getPointAtLength(Math.min(len, len * go + 4));
    r.style.strokeDasharray = `${len * go} ${len * 2}`;
    mark.current?.setAttribute("transform", `translate(${a.x} ${a.y}) rotate(${(Math.atan2(c.y - b.y, c.x - b.x) * 180) / Math.PI + 90})`);
  }, [go]);
  return (
    <>
      <svg viewBox="0 0 1320 1320" className={cx(css.abs, css.fade)} style={{ inset: 0, width: "100%", height: "100%", ...delay(0.3) }} aria-hidden="true">
        <defs><clipPath id="nvx-road"><rect x="44" y="44" width="1232" height="960" rx="128" /></clipPath></defs>
        <g clipPath="url(#nvx-road)" fill="none" strokeLinejoin="round">
          <rect width="1320" height="1320" fill="#d9d6de" />
          {ROADS.map((d) => <path key={d} d={d} stroke="#fff" strokeWidth="34" />)}
          <path ref={route} d={ROUTE} stroke={V} strokeWidth="30" strokeLinecap="round" />
        </g>
        <g ref={mark}>
          <circle r="60" fill={V} opacity=".22" />
          <circle r="38" fill={V} stroke="#fff" strokeWidth="9" />
          <path d="M0-17 13 14 0 7-13 14Z" fill="#fff" />
        </g>
      </svg>
      <div className={cx(css.abs, css.pop)} style={{ insetInlineStart: u(92), top: u(92), width: u(640), background: "#fff", borderRadius: u(44), padding: `${u(24)} ${u(38)} ${u(28)}`, boxShadow: "0 8px 20px rgb(43 32 69 / .12)", transformOrigin: "top", ...delay(0.45) }}>
        <div className={css.line} style={{ fontSize: u(50), fontWeight: 500 }}>{title}</div>
        <div className={css.line} style={{ fontSize: u(45), color: "#6f6979" }}>{sub}</div>
      </div>
      <div className={css.abs} style={{ inset: `auto ${u(44)} ${u(44)}`, height: u(236), display: "flex", gap: u(22) }}>
        {STOPS.map((s, k) => {
          const now = k === stop;
          return (
            <div key={s.d} className={css.pop} style={{ flex: "1 1 0", minWidth: 0, display: "flex", alignItems: "center", gap: u(22), paddingInline: u(32), borderRadius: u(52), background: now ? "#121016" : "#e9e6ed", color: now ? "#fff" : INK, transition: "background .5s, color .5s", ...delay(0.6 + k * 0.09) }}>
              <svg viewBox="0 0 25 26" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ width: u(80), flex: "none" }}><path d={s.d} /></svg>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: u(47), fontWeight: 400 }}>{p(s.name)}</div>
                <div style={{ fontSize: u(43), color: now ? "#b9b2c6" : "#6f6979" }}>{p(now ? NOW : k < stop ? DONE : NEXT)}</div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ---------------- wallet ---------------- */

export function WalletTile({ i, href, title, amount, pill }: { i: number; href: string; title: string; amount: number; pill: React.ReactNode }) {
  const { m, locale } = useT();
  return <Tile area="wal" i={i} dark href={href} label={`${title}: ${plainMoney(m(amount), locale)}`}><Wallet title={title} amount={amount} pill={pill} /></Tile>;
}
function Wallet({ title, amount, pill }: { title: string; amount: number; pill: React.ReactNode }) {
  const { locale } = useT();
  const v = useRun(amount, 0.6, 1.1);
  const size = amount >= 100000 ? 92 : amount >= 10000 ? 108 : 122;
  return (
    <>
      <div className={cx(css.abs, css.fade)} style={{ insetInline: u(62), top: u(62), display: "flex", justifyContent: "space-between", alignItems: "center", ...delay(0.4) }}>
        <span style={{ fontSize: u(52) }}>{title}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="#a27bff" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" style={{ width: u(74) }}><path d="M4 7.5V17a3 3 0 0 0 3 3h11a2 2 0 0 0 2-2V9.500a2 2 0 0 0-2-2H5.500A1.700 1.700 0 0 1 5.500 4H17" /><circle cx="16.200" cy="13.700" r=".9" fill="#a27bff" /></svg>
      </div>
      <div className={cx(css.abs, css.fade)} style={{ insetInlineStart: u(62), top: u(232), display: "flex", alignItems: "baseline", gap: u(16), fontSize: u(size), lineHeight: 1.1, whiteSpace: "nowrap", ...delay(0.5) }}>
        <span className={css.num}>{count(v)}</span>
        <span style={{ fontSize: "0.62em", color: "#a39dae", order: locale === "en" ? -1 : 0 }}>{RIYAL}</span>
      </div>
      <div className={cx(css.abs, css.pop)} style={{ insetInlineStart: u(62), bottom: u(64), maxWidth: "80%", minHeight: u(98), borderRadius: u(32), background: "#6b2cf5", padding: `0 ${u(32)}`, display: "flex", alignItems: "center", gap: u(14), fontSize: u(44), fontWeight: 500, whiteSpace: "nowrap", ...delay(1.6) }}>{pill}</div>
    </>
  );
}

/* ---------------- chat ---------------- */

export type Bubble = { id: string; mine: boolean; text: string };

/** `mine` bubbles are the customer's (violet), the others NOVIX's (white). */
export function ChatTile({ i, href, name, sub, bubbles, unread }: { i: number; href: string; name: string; sub: string; bubbles: Bubble[]; unread: number }) {
  return <Tile area="bot" i={i} href={href} label={`${name}. ${sub}. ${bubbles.at(-1)?.text ?? ""}`}><Chat name={name} sub={sub} bubbles={bubbles} unread={unread} /></Tile>;
}
function Chat({ name, sub, bubbles, unread }: { name: string; sub: string; bubbles: Bubble[]; unread: number }) {
  const { dir } = useT();
  const typed = useRun(1, 1.2, 0.5, steady) >= 1;
  const last = bubbles.length - 1;
  return (
    <>
      <div className={cx(css.abs, css.fade)} style={{ insetInline: u(54), top: u(50), display: "flex", alignItems: "center", gap: u(22), ...delay(0.4) }}>
        <span style={{ position: "relative", width: u(92), height: u(92), flex: "none", borderRadius: u(30), background: "#121016", display: "grid", placeItems: "center" }}>
          <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: u(48) }}><path d="M3 3 21 21" stroke="#fff" strokeWidth="4.2" strokeLinecap="square" /><path d="M21 3 3 21" stroke="#6b2cf5" strokeWidth="4.2" strokeLinecap="square" /></svg>
          {unread > 0 && <span className={css.num} style={{ position: "absolute", top: u(-16), insetInlineEnd: u(-16), minWidth: u(50), height: u(50), borderRadius: u(25), background: "#6b2cf5", color: "#fff", fontSize: u(34), fontWeight: 500, display: "grid", placeItems: "center", boxShadow: `0 0 0 ${u(6)} #faf9fb` }}>{Math.min(unread, 9)}</span>}
        </span>
        <span style={{ minWidth: 0, flex: 1 }}>
          <span className={css.line} style={{ display: "block", fontSize: u(46), fontWeight: 500, lineHeight: 1.25 }}>{name}</span>
          <span className={css.line} style={{ display: "block", fontSize: u(42), color: "#6f6979" }}>{sub}</span>
        </span>
      </div>
      <div className={css.abs} style={{ insetInline: u(46), top: u(184), bottom: u(50), display: "flex", flexDirection: "column", justifyContent: "center", gap: u(18) }}>
        {bubbles.map((b, k) => {
          const wait = k === last && !b.mine && !typed;
          return (
            <div key={b.id} dir="auto" className={css.pop} style={{ alignSelf: b.mine ? "flex-end" : "flex-start", maxWidth: "92%", minWidth: wait ? u(190) : undefined, borderRadius: u(44), [(b.mine ? dir === "rtl" : dir !== "rtl") ? "borderBottomLeftRadius" : "borderBottomRightRadius"]: u(12), background: b.mine ? "#6b2cf5" : "#fff", color: b.mine ? "#fff" : INK, padding: `${u(16)} ${u(32)} ${u(20)}`, fontSize: u(43), lineHeight: 1.45, fontWeight: 400, boxShadow: b.mine ? undefined : "0 6px 16px rgb(43 32 69 / .12)", ...delay(0.6 + k * 0.4) }}>
              {wait ? (
                <span className={css.dots} style={{ display: "flex", gap: u(16), alignItems: "center", height: "1.45em" }}><i /><i /><i /></span>
              ) : (
                <span style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: bubbles.length > 1 ? 2 : 4, overflow: "hidden", overflowWrap: "anywhere" }}>{b.text}</span>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ---------------- the wide one: a 3D laptop that opens as the number grows ---------------- */

const FRAMES = 24;

export function LaunchTile({ i, href, title, value, unit, share, status, pill }: { i: number; href: string; title: string; value: number; unit: string; share: number; status: string; pill?: React.ReactNode }) {
  const { locale } = useT();
  return (
    <Tile area="web" i={i} dark href={href} label={plainMoney(`${title}: ${unit === RIYAL ? riyal(count(value)) : `${count(value)} ${unit}`}. ${status}`, locale)}>
      <Launch title={title} value={value} unit={unit} share={share} status={status} pill={pill} />
    </Tile>
  );
}
function Launch({ title, value, unit, share, status, pill }: { title: string; value: number; unit: string; share: number; status: string; pill?: React.ReactNode }) {
  const { dir } = useT();
  const k = useRun(1, 0.8, 1.9);
  const bar = useRun(share, 0.8, 1.9);
  const v = useRun(value, 0.8, 1.9);
  const f = Math.round((0.42 * k + 0.58 * bar) * (FRAMES - 1));
  return (
    <>
      <div className={cx(css.abs, css.fade)} style={{ inset: 0, background: `radial-gradient(90% 150% at ${dir === "rtl" ? 100 : 0}% 40%, #6a2df2 0, #3d1599 34%, #1c0b45 62%, #100c18 100%)`, ...delay(0.7) }} />
      <div className={cx(css.lap, css.fade)} aria-hidden="true" style={{ backgroundPosition: `${(f % 6) * 20}% ${(Math.floor(f / 6) * 100) / 3}%`, ...delay(0.7) }} />
      <div className={cx(css.abs, css.fade)} style={{ insetInlineStart: u(84), top: u(66), ...delay(0.4) }}>
        <div className={css.name}>{title}</div>
      </div>
      <div className={cx(css.abs, css.fade)} style={{ insetInlineStart: u(84), top: u(value >= 1000 ? 350 : 318), fontSize: u(value >= 100000 ? 100 : value >= 1000 ? 124 : 168), lineHeight: 1.1, ...delay(0.5) }}>
        <span className={unit === "%" ? css.num : undefined} style={{ display: "flex", alignItems: "baseline", gap: u(16), whiteSpace: "nowrap" }}>
          <span className={css.num}>{count(v)}</span><span style={{ fontSize: unit === RIYAL ? "0.62em" : u(62), opacity: 0.65, order: unit === RIYAL && dir === "ltr" ? -1 : 0 }}>{unit}</span>
        </span>
      </div>
      <div className={cx(css.abs, css.fade)} style={{ insetInline: u(84), top: u(556), height: u(40), borderRadius: u(20), background: "#fff", overflow: "hidden", ...delay(0.45) }}>
        <div style={{ position: "absolute", insetBlock: -1, insetInlineStart: bar > 0 ? -1 : 0, width: `${bar * 100}%`, borderRadius: u(20), background: `linear-gradient(to ${dir === "rtl" ? "right" : "left"}, #b79bff, ${V} 30%, #6b2cf5)` }} />
      </div>
      <div className={cx(css.abs, css.fade)} style={{ insetInline: u(84), top: u(624), height: u(88), display: "flex", alignItems: "center", justifyContent: "space-between", gap: u(30), fontSize: u(44), color: "#d6cdec", ...delay(0.8) }}>
        <span className={css.line}>{status}</span>
        {pill && <span className={css.pop} style={{ height: "100%", flex: "none", display: "flex", alignItems: "center", gap: u(16), padding: `0 ${u(36)}`, borderRadius: u(30), background: "rgb(255 255 255 / .13)", color: "#fff", ...delay(2.5) }}><Bolt size={40} />{pill}</span>}
      </div>
    </>
  );
}

/* ---------------- clock ---------------- */

export function ClockTile({ i }: { i: number }) {
  const { p } = useT();
  return <Tile area="clk" i={i} label={p({ ar: "الساعة", en: "Clock" })}><Clock /></Tile>;
}
const sinceMidnight = () => {
  const d = new Date();
  return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
};
function Clock() {
  const { locale } = useT();
  const [s, setS] = useState(sinceMidnight);
  useEffect(() => {
    const id = setInterval(() => setS(sinceMidnight()), 1000);
    return () => clearInterval(id);
  }, []);
  const e = useRun(1, 0.5, 1.75, spinDown);
  const m = s / 60 + (e - 1) * 540;
  const tick = e >= 1 ? "transform .18s cubic-bezier(.3,1.7,.5,1)" : undefined;
  const hand = (deg: number): React.CSSProperties => ({ transform: `rotate(${deg}deg)`, transformOrigin: "0 0", transition: tick });
  return (
    <svg viewBox="-320 -320 640 640" className={css.abs} style={{ inset: 0, width: "100%", height: "100%" }} aria-hidden="true">
      <circle r="274" fill="#e3e0e8" />
      {Array.from({ length: 12 }, (_, k) => (k % 3 ? <path key={k} className={css.fade} style={delay(0.7 + k * 0.07)} d="M0-236V-214" transform={`rotate(${k * 30})`} stroke="#8f8a99" strokeWidth="6" strokeLinecap="round" /> : null))}
      {(locale === "ar" ? ["١٢", "٣", "٦", "٩"] : ["12", "3", "6", "9"]).map((n, k) => (
        <text key={n} className={css.fade} style={delay(0.7 + k * 0.21)} x={[0, 212, 0, -212][k]} y={[-212, 0, 212, 0][k] + 20} fontSize="60" textAnchor="middle" fill={INK}>{n}</text>
      ))}
      <path d="M0 22V-128" stroke={INK} strokeWidth="15" strokeLinecap="round" style={hand(m / 2)} />
      <path d="M0 28V-192" stroke={INK} strokeWidth="9" strokeLinecap="round" style={hand(m * 6)} />
      <path d="M0 52V-222" stroke={V} strokeWidth="6" strokeLinecap="round" style={hand(s * 6 + (e - 1) * 900)} />
      <circle r="13" fill={V} />
    </svg>
  );
}

/* ---------------- five bars ---------------- */

export function BarsTile({ i, href, value, unit = "", share, label }: { i: number; href?: string; value: number; unit?: string; share: number; label: string }) {
  return <Tile area="pro" i={i} href={href} label={`${count(value)}${unit} ${label}`}><Bars value={value} unit={unit} share={share} label={label} /></Tile>;
}
function Bars({ value, unit, share, label }: { value: number; unit: string; share: number; label: string }) {
  const v = useRun(value, 0.7, 1.35);
  const s = useRun(share, 0.7, 1.35);
  return (
    <>
      <div className={cx(css.abs, css.num, css.pop)} style={{ insetInline: 0, top: u(74), display: "flex", justifyContent: "center", alignItems: "center", gap: u(20), fontSize: u(116), lineHeight: 1.15, color: "#5f5a69", ...delay(0.4) }}>
        <Bolt size={76} color={V} />{count(v)}{unit}
      </div>
      <div className={css.abs} style={{ insetInline: u(66), top: u(264), height: u(178), display: "flex", gap: u(12) }}>
        {[0, 1, 2, 3, 4].map((k) => (
          <div key={k} className={css.pop} style={{ position: "relative", flex: 1, borderRadius: u(28), background: "#dcd8e2", overflow: "hidden", ...delay(0.45 + k * 0.06) }}>
            <div style={{ position: "absolute", inset: "auto 0 0", height: `${Math.min(1, Math.max(0, s * 5 - k)) * 100}%`, borderRadius: u(28), background: V }} />
          </div>
        ))}
      </div>
      <div className={cx(css.abs, css.line, css.fade)} style={{ insetInline: u(40), bottom: u(72), textAlign: "center", fontSize: u(47), color: "#6f6979", ...delay(0.8) }}>{label}</div>
    </>
  );
}

/* ---------------- calendar ---------------- */

export type DayKind = "start" | "run" | "end" | "due";
export const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** `days` says what a day of the month shown is; `tags` puts a small label over it. */
export function CalendarTile({ i, href, title, month, days, tags, summary }: { i: number; href: string; title: L; month: Date; days: Record<string, DayKind>; tags: Record<string, string>; summary: string }) {
  const { p, locale } = useT();
  const y = month.getFullYear();
  const mo = month.getMonth();
  const lead = new Date(y, mo, 1).getDay();
  const total = new Date(y, mo + 1, 0).getDate();
  const name = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", { month: "long" }).format(month);
  const pill: React.CSSProperties = { background: "#27232e", borderRadius: u(26), height: u(92), display: "flex", alignItems: "center", gap: u(20), padding: `0 ${u(30)}`, fontSize: u(42) };
  const look: Record<DayKind, React.CSSProperties> = {
    start: { boxShadow: `inset 0 0 0 ${u(5)} #a27bff`, color: "#fff", background: "transparent" },
    run: { background: V, color: "#fff" },
    due: { background: V, color: "#fff", fontWeight: 500 },
    end: { background: "#fff", color: INK, fontWeight: 600 },
  };
  return (
    <Tile area="cal" i={i} dark href={href} label={`${p(title).replace("\n", " ")}. ${summary}`}>
      <div className={cx(css.abs, css.fade)} style={{ insetInline: u(88), top: u(74), display: "flex", justifyContent: "space-between", ...delay(0.4) }}>
        <span style={{ fontSize: u(76), lineHeight: 1.32, whiteSpace: "pre-line" }}>{p(title)}</span>
        <span style={{ display: "flex", gap: u(16), paddingTop: u(24) }}>
          <span style={{ ...pill, padding: `0 ${u(24)}` }}><svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" style={{ width: u(46) }}><rect x="3.500" y="5" width="17" height="15.500" rx="3" /><path d="M3.500 10h17M8 2.800v4M16 2.800v4" /></svg></span>
          <span style={pill}><span>{name}</span><span className={css.num}>{y}</span></span>
        </span>
      </div>
      <div className={css.abs} style={{ insetInline: u(80), top: u(366), display: "grid", gridTemplateColumns: "repeat(7, 1fr)", rowGap: u(lead + total > 35 ? 26 : 56), justifyItems: "center" }}>
        {Array.from({ length: lead + total }, (_, k) => {
          const d = new Date(y, mo, k - lead + 1);
          const key = dayKey(d);
          const kind = k >= lead ? days[key] : undefined;
          const tag = k >= lead ? tags[key] : undefined;
          return (
            <div key={key} style={{ position: "relative", zIndex: tag ? 1 : undefined }}>
              <div className={cx(css.cell, css.num, css.pop)} style={{ ...(k < lead ? { color: "#6b6474" } : kind ? look[kind] : { background: "#1f1c25" }), ...delay(0.6 + k * 0.03) }}>{d.getDate()}</div>
              {tag && <div className={cx(css.tag, css.pop)} style={delay(1 + k * 0.03)}>{tag}</div>}
            </div>
          );
        })}
      </div>
    </Tile>
  );
}
