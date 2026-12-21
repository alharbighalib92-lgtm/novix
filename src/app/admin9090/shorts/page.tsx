"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, ExternalLink, Loader2, Pencil, RefreshCw, Trash2, Upload } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { AdminHead, Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { cx } from "@/lib/format";
import type { ShortItem } from "@/lib/types";

const CHUNK = 3 * 1024 * 1024;
const MAX = 60 * 1024 * 1024;
const field = "w-full rounded-xl border border-line bg-paper px-3 text-[14px]";

/** Grabs a frame a second in, as a JPEG poster. */
function posterFrom(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.src = url;
    const done = (b: Blob | null) => {
      URL.revokeObjectURL(url);
      resolve(b);
    };
    v.onloadeddata = () => {
      v.currentTime = Math.min(1, (v.duration || 2) / 2);
    };
    v.onseeked = () => {
      const w = 540;
      const h = Math.round((w * v.videoHeight) / (v.videoWidth || 1)) || 960;
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d")!.drawImage(v, 0, 0, w, h);
      c.toBlob(done, "image/jpeg", 0.82);
    };
    v.onerror = () => done(null);
    setTimeout(() => done(null), 15000);
  });
}

async function send(id: string, idx: number, blob: Blob) {
  const f = new FormData();
  f.set("id", id);
  f.set("idx", String(idx));
  f.set("file", blob, "part");
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch("/api/shorts/upload", { method: "POST", body: f }).catch(() => null);
    if (r?.ok) return;
    await new Promise((res) => setTimeout(res, 800 * (attempt + 1)));
  }
  throw new Error("upload");
}

/** Uploads a video in pieces, with its poster; returns the new sources. */
async function uploadVideo(id: string, file: File, onProgress: (n: number) => void) {
  const poster = await posterFrom(file);
  const parts = Math.ceil(file.size / CHUNK);
  for (let i = 0; i < parts; i++) {
    await send(id, i, file.slice(i * CHUNK, (i + 1) * CHUNK));
    onProgress(Math.round(((i + 1) / parts) * 100));
  }
  if (poster) await send(id, -1, poster);
  const v = Date.now().toString(36);
  return { src: `/api/shorts/${id}/video?v=${v}`, poster: poster ? `/api/shorts/${id}/poster?v=${v}` : "", size: file.size };
}

type Draft = Omit<ShortItem, "order" | "createdAt">;

function Editor({ draft, onDone }: { draft: Draft; onDone: () => void }) {
  const { a } = useT();
  const save = useStore((s) => s.saveShort);
  const [d, setD] = useState(draft);
  const [tags, setTags] = useState(draft.tags.map((x) => "#" + x).join(" "));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(false);
    try {
      await save({ ...d, tags: tags.split(/[\s,،]+/).map((x) => x.replace(/^#/, "")).filter(Boolean) });
      onDone();
    } catch {
      setErr(true);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-2xl bg-mist p-5 sm:grid-cols-2">
      <label className="text-[13px]">
        <span className="mb-1 block text-graphite">{a("shTitleAr")}</span>
        <input dir="rtl" value={d.title.ar} onChange={(e) => set({ title: { ...d.title, ar: e.target.value } })} maxLength={120} className={cx(field, "h-11")} />
      </label>
      <label className="text-[13px]">
        <span className="mb-1 block text-graphite">{a("shTitleEn")}</span>
        <input dir="ltr" value={d.title.en} onChange={(e) => set({ title: { ...d.title, en: e.target.value } })} maxLength={120} className={cx(field, "h-11")} />
      </label>
      <label className="text-[13px]">
        <span className="mb-1 block text-graphite">{a("shCapAr")}</span>
        <textarea dir="rtl" rows={3} value={d.caption.ar} onChange={(e) => set({ caption: { ...d.caption, ar: e.target.value } })} maxLength={400} className={cx(field, "py-2")} />
      </label>
      <label className="text-[13px]">
        <span className="mb-1 block text-graphite">{a("shCapEn")}</span>
        <textarea dir="ltr" rows={3} value={d.caption.en} onChange={(e) => set({ caption: { ...d.caption, en: e.target.value } })} maxLength={400} className={cx(field, "py-2")} />
      </label>
      <label className="text-[13px]">
        <span className="mb-1 block text-graphite">{a("shTags")}</span>
        <input value={tags} onChange={(e) => setTags(e.target.value)} className={cx(field, "h-11")} placeholder="#نوفكس #تصميم" />
      </label>
      <label className="text-[13px]">
        <span className="mb-1 block text-graphite">{a("shLink")}</span>
        <input dir="ltr" value={d.href} onChange={(e) => set({ href: e.target.value })} className={cx(field, "h-11")} placeholder="/checkout" />
      </label>
      {err && <p role="alert" className="rounded-lg bg-bad/8 px-3 py-2 text-[13px] text-bad sm:col-span-2">{a("shErr")}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" variant="accent" disabled={busy} aria-busy={busy}>
          {busy && <Loader2 size={16} className="animate-spin" />} {a("shSave")}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>{a("shCancel")}</Button>
      </div>
    </form>
  );
}

export default function AdminShorts() {
  const { a, p } = useT();
  const shorts = useStore((s) => s.shorts);
  const arrange = useStore((s) => s.arrangeShorts);
  const remove = useStore((s) => s.removeShort);
  const save = useStore((s) => s.saveShort);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [progress, setProgress] = useState<{ id: string; n: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const fileIn = useRef<HTMLInputElement>(null);
  const replaceFor = useRef<ShortItem | null>(null);

  const list = [...shorts].sort((x, y) => x.order - y.order);
  const visible = list.filter((s) => !s.hidden).length;

  const pickFile = (target: ShortItem | null) => {
    replaceFor.current = target;
    setErr(null);
    fileIn.current?.click();
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^video\/(mp4|quicktime)$/.test(file.type) || file.size > MAX) return setErr(a("shBadFile"));
    const target = replaceFor.current;
    const id = target?.id ?? "u-" + Math.random().toString(36).slice(2, 10);
    setProgress({ id, n: 0 });
    try {
      const up = await uploadVideo(id, file, (n) => setProgress({ id, n }));
      if (target) {
        await save({ ...target, ...up });
      } else {
        const name = file.name.replace(/\.[^.]+$/, "").slice(0, 80);
        setDraft({ id, title: { ar: name, en: "" }, caption: { ar: "", en: "" }, tags: ["نوفكس"], href: "/checkout", hidden: false, ...up });
      }
    } catch {
      setErr(a("shUpErr"));
    }
    setProgress(null);
  };

  const move = async (i: number, d: -1 | 1) => {
    const ids = list.map((s) => s.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    setBusy(ids[j]);
    await arrange(ids).catch(() => {});
    setBusy(null);
  };

  const toggle = async (s: ShortItem) => {
    setBusy(s.id);
    await arrange(list.map((x) => x.id), { id: s.id, hidden: !s.hidden }).catch(() => {});
    setBusy(null);
  };

  const drop = async (s: ShortItem) => {
    if (!window.confirm(a("shDeleteQ"))) return;
    setBusy(s.id);
    await remove(s.id).catch(() => {});
    setBusy(null);
  };

  return (
    <>
      <AdminHead title={a("shorts")} sub={a("shortsLead")}>
        <div className="flex items-center gap-3">
          <Link href="/shorts" target="_blank" className="flex h-11 items-center gap-1.5 rounded-full border border-line px-4 text-[14px] hover:border-ink">
            <ExternalLink size={15} /> {a("shOpen")}
          </Link>
          <Button variant="accent" onClick={() => pickFile(null)} disabled={!!progress}>
            <Upload size={16} /> {a("shAdd")}
          </Button>
        </div>
      </AdminHead>
      <input ref={fileIn} type="file" accept="video/mp4,video/quicktime" className="hidden" onChange={onFile} />

      {progress && (
        <div role="status" className="mb-5 rounded-2xl bg-lav p-4 text-[14px] text-violet">
          <p className="flex items-center gap-2 font-medium"><Loader2 size={16} className="animate-spin" /> {a("shUploading").replace("{x}", String(progress.n))}</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-violet transition-[width]" style={{ width: `${progress.n}%` }} />
          </div>
        </div>
      )}
      {err && <p role="alert" className="mb-5 rounded-2xl bg-bad/8 p-4 text-[14px] text-bad">{err}</p>}
      {draft && (
        <Panel className="mb-6" title={a("shAdd")}>
          <div className="grid gap-5 md:grid-cols-[150px_1fr]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {draft.poster ? <img src={draft.poster} alt="" className="aspect-[9/16] w-full rounded-xl bg-black object-cover" /> : <div className="aspect-[9/16] rounded-xl bg-black" />}
            <Editor draft={draft} onDone={() => setDraft(null)} />
          </div>
        </Panel>
      )}

      <Panel title={a("shCount").replace("{x}", String(visible))} action={<p className="text-[13px] text-graphite">{a("shAddLead")}</p>}>
        {list.length === 0 ? (
          <p className="py-10 text-center text-graphite">{a("shEmpty")}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {list.map((s, i) => (
              <li key={s.id} className={cx("rounded-2xl border border-line p-3", s.hidden && "border-dashed bg-mist/60", busy === s.id && "animate-pulse")}>
                <div className="flex items-center gap-4">
                  <span className="num w-6 text-center text-[13px] text-graphite">{i + 1}</span>
                  <a href={`/shorts?v=${s.id}`} target="_blank" rel="noreferrer" className="relative block w-[64px] shrink-0 overflow-hidden rounded-lg bg-black">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {s.poster && <img src={s.poster} alt="" className="aspect-[9/16] w-full object-cover" loading="lazy" />}
                  </a>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-medium">
                      <span className="truncate">{p(s.title)}</span>
                      {s.hidden && <span className="shrink-0 rounded-full bg-mist px-2 py-0.5 text-[11.5px] text-graphite">{a("shHidden")}</span>}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[13px] text-graphite">{p(s.caption)}</p>
                    <p className="mt-1 truncate text-[12.5px] text-violet">{s.tags.map((x) => "#" + x).join(" ")}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                    <IconBtn label={a("shUp")} onClick={() => move(i, -1)} disabled={i === 0}><ArrowUp size={16} /></IconBtn>
                    <IconBtn label={a("shDown")} onClick={() => move(i, 1)} disabled={i === list.length - 1}><ArrowDown size={16} /></IconBtn>
                    <IconBtn label={s.hidden ? a("shShow") : a("shHide")} onClick={() => toggle(s)}>{s.hidden ? <Eye size={16} /> : <EyeOff size={16} />}</IconBtn>
                    <IconBtn label={a("shEdit")} onClick={() => setEditing(editing === s.id ? null : s.id)}><Pencil size={16} /></IconBtn>
                    <IconBtn label={a("shReplace")} onClick={() => pickFile(s)} disabled={!!progress}><RefreshCw size={16} /></IconBtn>
                    <IconBtn label={a("shDelete")} onClick={() => drop(s)} danger><Trash2 size={16} /></IconBtn>
                  </div>
                </div>
                {editing === s.id && (
                  <div className="mt-3">
                    <Editor draft={s} onDone={() => setEditing(null)} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}

function IconBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cx("flex h-10 w-10 items-center justify-center rounded-full transition-colors disabled:opacity-30", danger ? "text-bad hover:bg-bad/8" : "text-graphite hover:bg-mist hover:text-ink")}
    >
      {children}
    </button>
  );
}
