"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronUp, Eye, EyeOff, Link2, LoaderCircle, Pause, Pencil, Play, Plus, Trash2, Volume2, VolumeX, X } from "lucide-react";
import { SHORTS } from "@/lib/shorts";
import type { L } from "@/lib/types";
import type { VideoLookup } from "@/server/video-link";
import { cx } from "@/lib/format";
import { GoodArt, input, Page, useGoods, useToast, useTr, Word } from "./kit";

interface Clip { id: string; title: L; hidden?: boolean; src?: string; poster?: string; embed?: string; from?: "TikTok" | "YouTube" }

const START: Clip[] = ["store-ad", "v4-promovideos", "chatstory", "v2-whynovix", "launch"].flatMap((id) => {
  const s = SHORTS.find((x) => x.id === id);
  return s ? [{ id, title: s.title, src: `/shorts/${id}.mp4`, poster: `/shorts/${id}.jpg` }] : [];
});

/** Dynamic Shorts: the row in the shop, the full-screen player, and the dashboard that runs both. */
export default function ShortsDemo() {
  const { tr } = useTr();
  const [clips, setClips] = useState(START);
  const [tab, setTab] = useState<"store" | "admin">("store");
  const [at, setAt] = useState<number | null>(null);
  const [toast, toastNode] = useToast();
  const live = clips.filter((c) => !c.hidden);
  /** Puts a linked video first in the row, or brings back the one that is there already. */
  const add = (clip: Clip) => setClips((c) => [{ ...(c.find((x) => x.id === clip.id) ?? clip), hidden: false }, ...c.filter((x) => x.id !== clip.id)]);

  return (
    <Page className="bg-white" overlay={<>{<AnimatePresence>{at !== null && live[at] && <Player key="player" clips={live} at={at} setAt={setAt} />}</AnimatePresence>}{toastNode}</>}>
      <div className="sticky top-0 z-20 flex justify-center border-b border-black/10 bg-white/95 p-3 backdrop-blur">
        <div className="flex rounded-full bg-black/6 p-1" role="tablist">
          {(["store", "admin"] as const).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx("h-10 rounded-full px-5 text-[14px] font-medium", tab === k && "bg-black text-white")}>
              {k === "store" ? tr("واجهة المتجر", "The shop") : tr("لوحة التحكم", "The dashboard")}
            </button>
          ))}
        </div>
      </div>
      {tab === "store" ? (
        <Shop clips={live} open={setAt}>
          <LinkForm label={tr("اربط مقطعك برابط", "Link your own video")} button={tr("اربطه", "Link it")} onAdd={(c) => { add(c); setAt(0); }} />
        </Shop>
      ) : (
        <div className="grid @4xl:grid-cols-[1.15fr_1fr]">
          <Admin clips={clips} setClips={setClips} onAdd={(c) => { add(c); toast(tr("انضاف المقطع وظهر في المتجر", "Added, and showing in the shop")); }} />
          <div className="hidden border-s border-black/10 @4xl:block"><p className="px-6 pt-6 text-[13.5px] text-black/65">{tr("كذا يشوفها العميل الحين", "What shoppers see right now")}</p><Shop clips={live} open={setAt} small /></div>
        </div>
      )}
    </Page>
  );
}

/** Paste a link from TikTok or YouTube, share links included, and the video joins the shop. */
function LinkForm({ label, button, onAdd, titled }: { label: string; button: string; onAdd: (c: Clip) => void; titled?: boolean }) {
  const { tr } = useTr();
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!url.trim()) return setErr(tr("الصق رابط المقطع أول", "Paste the video link first"));
    setErr("");
    setBusy(true);
    const r = await fetch(`/api/demo/video?url=${encodeURIComponent(url.trim().slice(0, 600))}`).then((x) => x.json() as Promise<VideoLookup>).catch(() => ({ error: "offline" as const }));
    setBusy(false);
    if ("error" in r) {
      return setErr({
        link: tr("هذا مو رابط مقطع. افتح المقطع في TikTok أو YouTube، اضغط مشاركة ثم نسخ الرابط.", "That isn't a video link. Open the video in TikTok or YouTube, tap Share, then Copy link."),
        missing: tr("ما قدرنا نفتح هذا المقطع. تأكد إنه عام ومسموح بتضمينه.", "We couldn't open that video. Check that it's public and allows embedding."),
        offline: tr("ما وصلنا للمقطع. جرّب مرة ثانية.", "We couldn't reach the video. Try again."),
      }[r.error]);
    }
    const title = name.trim() || r.title || tr("مقطعك", "Your video");
    onAdd({ id: `${r.video.from}-${r.video.id}`, title: { ar: title, en: title }, embed: r.video.embed, from: r.video.from, poster: r.poster });
    setUrl(""); setName(""); setErr("");
  };

  return (
    <form onSubmit={submit} noValidate className="rounded-[22px] bg-black/4 p-4">
      <p className="flex items-center gap-2 text-[15.5px] font-semibold"><Link2 size={18} /> {label}</p>
      <div className="mt-3 flex flex-col gap-2">
        {titled && <input className={input} aria-label={tr("العنوان", "Title")} placeholder={tr("عنوان المقطع (اختياري)", "Video title (optional)")} value={name} onChange={(e) => setName(e.target.value)} />}
        <div className="flex gap-2">
          <input className={input} dir={url ? "ltr" : undefined} inputMode="url" readOnly={busy} autoCapitalize="none" autoCorrect="off" aria-label={tr("رابط المقطع", "Video link")} aria-invalid={!!err} placeholder={tr("رابط TikTok أو YouTube", "TikTok or YouTube link")} value={url} onChange={(e) => { setUrl(e.target.value); setErr(""); }} />
          <button aria-busy={busy} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-black px-4 text-[14px] font-medium text-white">{busy ? <LoaderCircle size={16} className="animate-spin" /> : <Plus size={16} />} {button}</button>
        </div>
      </div>
      {err && <p role="alert" className="mt-2 text-[13px] text-bad">{err}</p>}
    </form>
  );
}

/** A clip's cover. Covers of linked videos come straight from TikTok or YouTube. */
function Cover({ clip, sizes, className }: { clip: Clip; sizes: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (clip.poster && !broken) return <Image src={clip.poster} alt="" fill sizes={sizes} unoptimized={!!clip.embed} referrerPolicy="no-referrer" onError={() => setBroken(true)} className={cx("object-cover", className)} />;
  return null;
}

function Shop({ clips, open, small, children }: { clips: Clip[]; open: (i: number) => void; small?: boolean; children?: React.ReactNode }) {
  const { tr, p, m } = useTr();
  const goods = useGoods();
  return (
    <div className="p-5 pb-12 @3xl:p-9">
      <Word className={cx("mb-4", small ? "text-[15px]" : "text-[20px]")} />
      <h2 className={cx("display font-semibold", small ? "text-[22px]" : "text-[28px] @3xl:text-[40px]")}>{tr("شاهد وتسوّق", "Watch and shop")}</h2>
      {children && <div className="mt-4 max-w-[620px]">{children}</div>}
      {clips.length ? (
        <div className="-mx-5 mt-5 flex gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] @3xl:-mx-9 @3xl:px-9">
          <AnimatePresence initial={false} mode="popLayout">
            {clips.map((c, i) => (
              <motion.button layout key={c.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} onClick={() => open(i)} className={cx("group relative shrink-0 overflow-hidden rounded-[22px] bg-black text-start text-white", small ? "h-[230px] w-[130px]" : "h-[300px] w-[169px] @3xl:h-[372px] @3xl:w-[209px]")}>
                {c.embed && <span className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#25304a] to-black text-[15px] font-semibold">{c.from}</span>}
                <Cover clip={c} sizes="210px" className="transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent to-50%" />
                <span className="absolute start-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-black"><Play size={15} fill="currentColor" /></span>
                <span className="absolute inset-x-3 bottom-3 text-[13.5px] font-medium leading-snug">{p(c.title)}</span>
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <p className="mt-5 text-[15px] text-black/65">{tr("ما فيه مقاطع ظاهرة. أضف واحداً برابط.", "No videos are showing. Add one by link.")}</p>
      )}
      {!small && (
        <>
          <h3 className="mt-9 text-[19px] font-semibold">{tr("خدمات نوفكس", "NOVIX services")}</h3>
          <div className="mt-4 grid grid-cols-2 gap-4 @3xl:grid-cols-4">
            {goods.slice(0, 4).map((x) => (
              <div key={x.id}><div className="relative aspect-square overflow-hidden rounded-[20px]"><GoodArt good={x} sizes="300px" /></div><p className="mt-2 text-[14px] font-medium">{p(x.name)}</p><p className="num text-[13.5px] text-black/65">{tr("من", "From")} {m(x.price)}</p></div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Player({ clips, at, setAt }: { clips: Clip[]; at: number; setAt: (n: number | null) => void }) {
  const { tr, p } = useTr();
  const c = clips[at];
  const vid = useRef<HTMLVideoElement>(null);
  const start = useRef<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [pct, setPct] = useState(0);
  const step = (n: number) => {
    setPct(0);
    setPaused(false);
    setAt((at + n + clips.length) % clips.length);
  };
  const toggle = () => {
    const v = vid.current;
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  };
  useEffect(() => {
    vid.current?.focus({ preventScroll: true });
  }, []);
  const round = "flex h-12 w-12 items-center justify-center rounded-full bg-white/18 text-white backdrop-blur hover:bg-white/30";
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-label={p(c.title)}
      onKeyDown={(e) => { if (e.key === "Escape") setAt(null); if (e.key === "ArrowDown") { e.preventDefault(); step(1); } if (e.key === "ArrowUp") { e.preventDefault(); step(-1); } }}
      onWheel={(e) => { if (Math.abs(e.deltaY) > 60 && start.current === null) { start.current = -1; step(e.deltaY > 0 ? 1 : -1); setTimeout(() => (start.current = null), 700); } }}
      onPointerDown={(e) => { start.current = e.clientY; }}
      onPointerUp={(e) => { const s = start.current; start.current = null; if (s !== null && s >= 0 && Math.abs(e.clientY - s) > 60) step(e.clientY < s ? 1 : -1); }}
      className="absolute inset-0 z-40 flex touch-none items-center justify-center bg-black"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={c.id} initial={{ y: "60%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ type: "spring", stiffness: 260, damping: 30 }} className="relative aspect-[9/16] h-full max-w-full overflow-hidden bg-black">
          {c.embed ? (
            <iframe src={c.embed} title={p(c.title)} allow="autoplay; encrypted-media; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="h-full w-full border-0" />
          ) : (
            <button onClick={toggle} aria-label={paused ? tr("تشغيل", "Play") : tr("إيقاف", "Pause")} className="block h-full w-full">
              <video ref={vid} src={c.src} poster={c.poster} autoPlay playsInline loop muted={muted} onPlay={() => setPaused(false)} onPause={() => setPaused(true)} onTimeUpdate={(e) => setPct((e.currentTarget.currentTime / (e.currentTarget.duration || 1)) * 100)} className="h-full w-full object-contain" />
              {paused && <span className="absolute inset-0 flex items-center justify-center"><span className="flex h-20 w-20 items-center justify-center rounded-full bg-black/55 text-white"><Play size={32} fill="currentColor" /></span></span>}
            </button>
          )}
          {!c.embed && <span className="absolute inset-x-0 bottom-0 h-1 bg-white/25"><span className="block h-full bg-white" style={{ width: `${pct}%` }} /></span>}
        </motion.div>
      </AnimatePresence>
      <div className="absolute end-3 top-3 @3xl:end-6 @3xl:top-6"><button onClick={() => setAt(null)} aria-label={tr("إغلاق", "Close")} className={round}><X size={20} /></button></div>
      <div className="absolute end-3 top-1/2 flex -translate-y-1/2 flex-col gap-3 @3xl:end-6">
        <button onClick={() => step(-1)} aria-label={tr("المقطع السابق", "Previous video")} className={round}><ChevronUp size={22} /></button>
        {!c.embed && <button onClick={toggle} aria-label={paused ? tr("تشغيل", "Play") : tr("إيقاف", "Pause")} className={round}>{paused ? <Play size={18} fill="currentColor" /> : <Pause size={18} fill="currentColor" />}</button>}
        {!c.embed && <button onClick={() => setMuted(!muted)} aria-label={muted ? tr("تشغيل الصوت", "Sound on") : tr("كتم الصوت", "Mute")} className={round}>{muted ? <VolumeX size={19} /> : <Volume2 size={19} />}</button>}
        <button onClick={() => step(1)} aria-label={tr("المقطع التالي", "Next video")} className={round}><ChevronDown size={22} /></button>
      </div>
    </motion.div>
  );
}

function Admin({ clips, setClips, onAdd }: { clips: Clip[]; setClips: React.Dispatch<React.SetStateAction<Clip[]>>; onAdd: (c: Clip) => void }) {
  const { tr, p } = useTr();
  const [edit, setEdit] = useState<string | null>(null);

  const move = (i: number, d: number) => setClips((c) => { const n = [...c]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });
  const set = (id: string, patch: Partial<Clip>) => setClips((c) => c.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const ib = "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl hover:bg-black/6 disabled:opacity-25";

  return (
    <div className="p-5 pb-16 @3xl:p-8">
      <LinkForm titled label={tr("أضف مقطعاً برابط", "Add a video by link")} button={tr("أضف", "Add")} onAdd={onAdd} />
      <ul className="mt-5 flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {clips.map((c, i) => (
            <motion.li layout key={c.id} exit={{ opacity: 0, x: 40 }} className={cx("flex flex-wrap items-center gap-2 rounded-2xl border border-black/12 bg-white p-2 @lg:flex-nowrap", c.hidden && "opacity-60")}>
              <span className="relative h-14 w-9 shrink-0 overflow-hidden rounded-lg bg-black"><Play size={14} fill="currentColor" className="absolute inset-0 m-auto text-white" /><Cover clip={c} sizes="40px" /></span>
              <span className="min-w-0 flex-1 px-1">
                {edit === c.id ? (
                  <input autoFocus className={cx(input, "h-9")} aria-label={tr("العنوان", "Title")} defaultValue={p(c.title)} onBlur={(e) => { const v = e.target.value.trim(); if (v) set(c.id, { title: { ar: v, en: v } }); setEdit(null); }} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
                ) : (
                  <><span className="block truncate text-[14px] font-medium">{p(c.title)}</span><span className="text-[12.5px] text-black/60">{c.from ?? tr("مرفوع", "Uploaded")}{c.hidden && ` · ${tr("مخفي", "Hidden")}`}</span></>
                )}
              </span>
              <span className="flex w-full justify-between @lg:w-auto">
                <button className={cx(ib, "@lg:h-8 @lg:w-8")} disabled={!i} onClick={() => move(i, -1)} aria-label={tr("ارفعه", "Move up")}><ChevronUp size={17} /></button>
                <button className={cx(ib, "@lg:h-8 @lg:w-8")} disabled={i === clips.length - 1} onClick={() => move(i, 1)} aria-label={tr("نزّله", "Move down")}><ChevronDown size={17} /></button>
                <button className={cx(ib, "@lg:h-8 @lg:w-8")} onClick={() => setEdit(c.id)} aria-label={tr("عدّل العنوان", "Edit title")}><Pencil size={15} /></button>
                <button className={cx(ib, "@lg:h-8 @lg:w-8")} onClick={() => set(c.id, { hidden: !c.hidden })} aria-label={c.hidden ? tr("أظهره", "Show") : tr("أخفه", "Hide")}>{c.hidden ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                <button className={cx(ib, "text-bad @lg:h-8 @lg:w-8")} onClick={() => setClips((x) => x.filter((y) => y.id !== c.id))} aria-label={tr("احذفه", "Delete")}><Trash2 size={15} /></button>
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
