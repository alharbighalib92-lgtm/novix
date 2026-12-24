"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Music, Pause, Play, RefreshCw, Volume2, VolumeX } from "lucide-react";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import { input, useTr } from "./kit";
import { BASIC_CUTS, drawBasic, drawProWords, PIXELS, PRO_CUTS, sceneAt, siteFonts, type Size } from "./motion-draw";
import { Soundtrack } from "./motion-sound";

const AdFilm = dynamic(() => import("@/components/three/ad-film"), { ssr: false, loading: () => null });

/** The moment each clip's button is pressed. */
const PRESS = { basic: 9, pro: 14.5 };
const SCRIPTS: { ar: string[]; en: string[] }[] = [
  { ar: ["موقعك أول انطباع", "ومتجرك يبيع من الجوال", "وكل خدماتك في مكان واحد", "ابدأ مع نوفكس"], en: ["Your site is the first impression", "Your store sells from a phone", "Every service in one place", "Start with NOVIX"] },
  { ar: ["عندك فكرة؟", "نخليها تجربة بين يدين عميلك", "تصميم وتطوير وأتمتة", "اطلب مقطعك الآن"], en: ["Got an idea?", "We put it in your customer's hands", "Design, develop, automate", "Order your video"] },
  { ar: ["عميلك يقرر خلال ثواني", "سهّل عليه الشراء", "وخلّه يتذكر هويتك", "كلّمنا اليوم"], en: ["Customers decide in seconds", "Make it easy to buy", "Make your brand stick", "Talk to us today"] },
];

/** Two packages, one ad: Basic moves the visitor's text in 2D; Professional goes from script to storyboard to a 3D film. */
export default function MotionAdDemo() {
  const { tr, locale, rtl } = useTr();
  const { t } = useT();
  const still = !!useReducedMotion();
  const [pro, setPro] = useState(false);
  const [script, setScript] = useState(0);
  const [lines, setLines] = useState(SCRIPTS[0][locale]);
  const [size, setSize] = useState<Size>("9:16");
  const [playing, setPlaying] = useState(!still);
  const [sound, setSound] = useState(false);
  const [music, setMusic] = useState(true);
  const [scene, setScene] = useState(0);

  const cuts = pro ? PRO_CUTS : BASIC_CUTS;
  const length = cuts[cuts.length - 1];
  const clock = useRef(still ? 1.6 : 0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLInputElement>(null);
  const track = useRef<Soundtrack | null>(null);
  const poke = useRef<(() => void) | null>(null);
  const [w, h] = PIXELS[size];

  // Someone who asked for less motion gets a stopped clip. The 3D canvas then only draws when told to.
  useEffect(() => { import("@react-three/fiber").then((m) => { poke.current = () => m.invalidate(); }); }, []);

  useEffect(() => {
    const x = canvas.current?.getContext("2d");
    if (!x) return;
    let raf = 0, last = 0;
    let fonts = siteFonts();
    document.fonts.ready.then(() => { fonts = siteFonts(); });
    const tick = (now: number) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (playing) {
        clock.current += dt;
        if (clock.current >= length) { clock.current %= length; void track.current?.play(() => clock.current); }
      }
      (pro ? drawProWords : drawBasic)(x, w, h, clock.current, lines, fonts, rtl);
      if (still) poke.current?.();
      if (bar.current && document.activeElement !== bar.current) bar.current.value = String(clock.current);
      setScene(sceneAt(cuts, clock.current));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pro, playing, lines, w, h, rtl, cuts, length, still]);

  // The sound belongs to the clip on screen, and stops with it.
  useEffect(() => {
    if (!sound) return;
    const s = new Soundtrack(length, cuts, pro ? PRESS.pro : PRESS.basic, pro);
    track.current = s;
    return () => { s.close(); track.current = null; };
  }, [sound, pro, length, cuts]);
  useEffect(() => { track.current?.withMusic(music); }, [music, sound, pro]);
  useEffect(() => {
    if (playing) void track.current?.play(() => clock.current); else track.current?.pause();
    const hide = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [playing, sound, pro]);

  const jump = useCallback((at: number) => {
    clock.current = at;
    if (playing) void track.current?.play(() => clock.current);
  }, [playing]);
  const choose = (v: boolean) => {
    if (v === pro) return;
    clock.current = still ? 1.6 : 0;
    setPro(v);
    if (v && size === "1:1") setSize("9:16");
  };
  const another = () => { const n = (script + 1) % SCRIPTS.length; setScript(n); setLines(SCRIPTS[n][locale]); jump(0); };
  const edit = (i: number, v: string) => { setLines(lines.map((x, k) => (k === i ? v : x))); jump(cuts[pro ? i + 1 : i] + 1.3); };

  const label = tr(pro ? "إعلان ثلاثي الأبعاد لنوفكس" : "مقطع موشن جرافيكس لنوفكس", pro ? "A 3D ad for NOVIX" : "A NOVIX motion graphics video");
  const chip = (on: boolean) => cx("flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-[14.5px] font-semibold transition-colors", on ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-black/12");
  const sizes: [Size, string][] = [["9:16", tr("ستوري", "Story")], ...(pro ? [] : [["1:1", tr("منشور", "Post")] as [Size, string]]), ["16:9", tr("يوتيوب", "YouTube")]];
  const head = "text-[17px] font-semibold";

  return (
    <div className="flex h-full flex-col bg-white text-ink @3xl:flex-row">
      {/* the screen */}
      <div className="flex h-[54%] shrink-0 flex-col bg-ink @3xl:h-full @3xl:w-[62%]">
        <div className="flex min-h-0 flex-1 items-center justify-center p-3 @3xl:p-6">
          <div className="relative overflow-hidden rounded-[18px] bg-black" style={{ aspectRatio: `${w} / ${h}`, ...(w > h ? { width: "100%" } : { height: "100%" }) }}>
            {pro && <AdFilm clock={clock} side={rtl ? -1 : 1} label={label} className="!absolute inset-0" />}
            <canvas ref={canvas} width={w} height={h} role={pro ? undefined : "img"} aria-hidden={pro || undefined} aria-label={pro ? undefined : label} className="absolute inset-0 h-full w-full" />
          </div>
        </div>
        <div dir="ltr" className="flex h-14 shrink-0 items-center gap-2 bg-black px-2.5 text-white">
          <button type="button" onClick={() => setPlaying(!playing)} aria-label={t(playing ? "motion.pause" : "motion.play")} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-black">{playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" className="ms-0.5" />}</button>
          <input ref={bar} type="range" min={0} max={length - 0.01} step={0.01} defaultValue={0} aria-label={t("motion.seek")} onChange={(e) => jump(+e.target.value)} onPointerUp={(e) => e.currentTarget.blur()} className="h-11 min-w-0 flex-1" style={{ accentColor: "#8f5cff" }} />
          <button type="button" onClick={() => setSound(!sound)} aria-pressed={sound} className={cx("flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-semibold", sound ? "bg-violet" : "bg-white/15")}>{sound ? <Volume2 size={18} /> : <VolumeX size={18} />} {tr("الصوت", "Sound")}</button>
        </div>
      </div>

      {/* what the package gives */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-8 [scrollbar-width:thin] @3xl:p-6">
        <div className="flex rounded-2xl bg-lav p-1" role="group" aria-label={tr("الباقة", "Package")}>
          {[false, true].map((v) => <button key={String(v)} type="button" aria-pressed={pro === v} onClick={() => choose(v)} className={cx("h-11 flex-1 rounded-xl text-[15.5px] font-semibold transition-colors", pro === v ? "bg-violet text-white" : "text-ink")}>{v ? tr("الاحترافية", "Professional") : tr("الأساسية", "Basic")}</button>)}
        </div>
        <p className="mt-3 text-[14.5px] leading-relaxed text-black/75">
          {pro ? tr("سيناريو وستوري بورد ثم إعلان ثلاثي الأبعاد بمقدمة وخاتمة. التعليق الصوتي نسجّله لمشروعك.", "A script and storyboard, then a 3D ad with an intro and outro. We record the voice-over for your project.") : tr("نصّك الجاهز يتحرك مع موسيقى ومؤثرات، بمقاس واحد. هذه عينة 10 ثواني، ومقطعك 30.", "Your own text, animated with music and effects, in one size. This sample is 10 seconds; yours is 30.")}
        </p>

        <div className="mt-5 flex items-center justify-between gap-3">
          <h2 className={head}>{pro ? tr("السيناريو", "Script") : tr("نصّك", "Your text")}</h2>
          {pro && <button type="button" onClick={another} className="flex h-11 items-center gap-2 rounded-xl px-3 text-[14.5px] font-semibold text-violet"><RefreshCw size={16} /> {tr("سيناريو ثاني", "Another script")}</button>}
        </div>
        <div className={cx("flex flex-col gap-2", pro ? "mt-1" : "mt-3")}>
          {lines.map((x, i) => <input key={i} className={cx(input, scene === (pro ? i + 1 : i) && "!border-violet")} maxLength={36} value={x} aria-label={`${tr("جملة المشهد", "Line for scene")} ${i + 1}`} onChange={(e) => edit(i, e.target.value)} />)}
        </div>

        {pro && (
          <>
            <h2 className={cx(head, "mt-6")}>{tr("الستوري بورد", "Storyboard")}</h2>
            <ul className="-mx-4 mt-3 flex gap-2.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] @3xl:mx-0 @3xl:grid @3xl:grid-cols-3 @3xl:px-0">
              {SHOTS.map((s, i) => (
                <li key={i} className="w-[118px] shrink-0 @3xl:w-auto">
                  <button type="button" onClick={() => jump(cuts[i] + (i ? 0.9 : 0.6))} aria-current={scene === i || undefined} className="block w-full text-start">
                    <svg viewBox="0 0 120 84" className={cx("w-full rounded-lg border-2 bg-[#fbfaf7]", scene === i ? "border-violet" : "border-black/15")} fill="none" stroke="#2c2933" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={s.ink} /><path d={s.move} stroke="#6b2cf5" strokeWidth="2.4" /></svg>
                    <span className="mt-1.5 block text-[13px] leading-snug">{tr(s.ar, s.en)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        <h2 className={cx(head, "mt-6")}>{pro ? tr("مقاسان للنشر", "Two sizes") : tr("مقاس واحد تختاره", "One size, your choice")}</h2>
        <div className="mt-3 flex gap-2">{sizes.map(([k, n]) => <button key={k} type="button" aria-pressed={size === k} onClick={() => setSize(k)} className={cx(chip(size === k), "min-w-0 flex-1 !gap-1.5 !px-1.5 whitespace-nowrap")}>{n} <span dir="ltr" className="num font-normal opacity-75">{k}</span></button>)}</div>

        {pro && (
          <>
            <h2 className={cx(head, "mt-6")}>{tr("النسختان", "Two versions")}</h2>
            <div className="mt-3 flex gap-2">
              {[true, false].map((v) => <button key={String(v)} type="button" aria-pressed={music === v} onClick={() => { setMusic(v); setSound(true); setPlaying(true); }} className={cx(chip(music === v), "flex-1 !px-2")}>{v && <Music size={16} />} {v ? tr("مع موسيقى", "With music") : tr("بدون موسيقى", "Without music")}</button>)}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** The storyboard, in pencil. Violet marks what moves. */
const SHOTS = [
  { ar: "الشعار يتجمع من الجهتين", en: "The logo locks together", ink: "M46 24l28 34M74 24l-28 34M44 72h32", move: "M8 41h22m-6-5l6 5-6 5M112 41H90m6-5l-6 5 6 5" },
  { ar: "لابتوب يدور ويفتح", en: "A laptop turns and opens", ink: "M38 24h46v32H38zM30 64h62l-8-8H38zM46 34h16M46 41h10M66 32h12v16H66z", move: "M98 58c9-12 8-28-5-39m-1 8l1-8 8 1" },
  { ar: "البطاقة تطلع من الجوال", en: "The card leaves the phone", ink: "M30 12h30v60H30zM40 17h10M36 26h18v12H36zM36 46h18M36 53h18M36 60h12M70 40l30-6 4 20-30 6zM77 50l8-2", move: "M60 28c8-8 18-8 26 0m-1-8l1 8-8 0" },
  { ar: "خدماتنا تدور حول الكاميرا", en: "Services circle the camera", ink: "M44 22h32v40H44zM12 28l22-3v32l-22-3zM108 28l-22-3v32l22-3zM50 50l8-10 6 7 4-4 4 7", move: "M22 70c22 9 54 9 76 0m-8-2l8 2-5 7" },
  { ar: "الخاتمة وزر الطلب", en: "Closing logo and button", ink: "M50 14l20 22M70 14L50 36M38 46h44M36 56h48a7 7 0 010 14H36a7 7 0 010-14z", move: "M78 64l4 14 3-6 6-2zM98 56l6-4M100 64h8" },
];
