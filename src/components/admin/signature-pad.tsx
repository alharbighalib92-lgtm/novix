"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Eraser, Loader2, PenLine, Undo2 } from "lucide-react";
import { dropSignature, getSignature, saveSignature } from "@/server/actions";
import { INK, PAD, inkBox, inkPath, type Signature, type Stroke } from "@/lib/signature";
import { useT } from "@/lib/use-t";
import { Button } from "@/components/ui/button";
import { Panel } from "./shell";

/** The owner signs here with a finger, a pen or the mouse, and the signature goes on every certificate. */
export function SignaturePanel() {
  const { a, t } = useT();
  const [saved, setSaved] = useState<Signature | null | undefined>(undefined);
  const [drawing, setDrawing] = useState(false);
  const [strokes, setStrokes] = useState<Signature>([]);
  const [live, setLive] = useState<Stroke | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const pen = useRef<{ id: number; at: number; stroke: Stroke } | null>(null);
  const ink = useMemo(() => inkPath(strokes), [strokes]);

  useEffect(() => {
    let on = true;
    getSignature().then((s) => on && setSaved(s), () => on && setSaved(null));
    return () => { on = false; };
  }, []);

  const add = (e: PointerEvent, box: DOMRect) => {
    const p = pen.current!;
    const x = ((e.clientX - box.left) / box.width) * PAD.w, y = ((e.clientY - box.top) / box.height) * PAD.h;
    const last = p.stroke.at(-1);
    if (!last) return void p.stroke.push([x, y, 13]);
    const far = Math.hypot(x - last[0], y - last[1]);
    if (far < 4) return;
    // A quick pen leaves a thinner line.
    const speed = far / Math.max(1, e.timeStamp - p.at);
    p.stroke.push([x, y, last[2] * 0.7 + (5 + 9 / (1 + speed * 0.55)) * 0.3]);
    p.at = e.timeStamp;
  };
  const down = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pen.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pen.current = { id: e.pointerId, at: e.timeStamp, stroke: [] };
    add(e.nativeEvent, e.currentTarget.getBoundingClientRect());
    setMsg(null);
    setLive([...pen.current.stroke]);
  };
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pen.current?.id !== e.pointerId) return;
    const box = e.currentTarget.getBoundingClientRect(), all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const x of all.length ? all : [e.nativeEvent]) add(x, box);
    setLive([...pen.current.stroke]);
  };
  const up = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pen.current?.id !== e.pointerId) return;
    const { stroke } = pen.current;
    pen.current = null;
    setLive(null);
    setStrokes((s) => [...s, stroke]);
  };

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await work();
    } catch {
      setMsg({ ok: false, text: t("auth.err.network") });
    } finally {
      setBusy(false);
    }
  };
  const save = () => run(async () => {
    const s = await saveSignature(strokes);
    if (!s) return setMsg({ ok: false, text: a("signSmall") });
    setSaved(s);
    setDrawing(false);
    setStrokes([]);
    setMsg({ ok: true, text: a("signSaved") });
  });
  const drop = () => run(async () => {
    await dropSignature();
    setSaved(null);
    setMsg({ ok: true, text: a("signDropped") });
  });

  const box = saved && inkBox(saved);
  const open = drawing || saved === null;
  return (
    <Panel title={a("signTitle")} className="mt-4 max-w-xl">
      <p className="-mt-2 mb-5 text-[14.5px] text-graphite">{a("signLead")}</p>
      {saved === undefined ? (
        <p className="text-sm text-graphite">{t("common.loading")}</p>
      ) : open ? (
        <>
          <div className="relative">
            <svg
              viewBox={`0 0 ${PAD.w} ${PAD.h}`}
              role="img"
              aria-label={a("signPad")}
              data-sign-pad
              className="block w-full cursor-crosshair touch-none rounded-[var(--radius-field)] border border-line bg-paper select-none"
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
            >
              <path d={`M90 ${PAD.h - 130}H${PAD.w - 90}`} stroke="#0b0910" strokeOpacity=".18" strokeWidth="3" />
              <path d={ink} fill={INK} />
              {live && <path d={inkPath([live])} fill={INK} />}
            </svg>
            {!strokes.length && !live && <p className="pointer-events-none absolute inset-x-0 bottom-[7%] text-center text-sm text-graphite">{a("signHere")}</p>}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button size="lg" onClick={save} disabled={busy || !strokes.length} aria-busy={busy}>
              {busy ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />} {a("signSave")}
            </Button>
            <Button size="lg" variant="outline" onClick={() => setStrokes((s) => s.slice(0, -1))} disabled={busy || !strokes.length}><Undo2 size={18} /> {a("signUndo")}</Button>
            <Button size="lg" variant="outline" onClick={() => setStrokes([])} disabled={busy || !strokes.length}><Eraser size={18} /> {a("signClear")}</Button>
            {saved && <Button size="lg" variant="ghost" onClick={() => { setDrawing(false); setStrokes([]); }} disabled={busy}>{a("signKeep")}</Button>}
          </div>
        </>
      ) : (
        <>
          {/* The certificate itself with sample names, so the owner sees it as customers will. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/certificate/sample?v=${Math.round(box!.x + box!.w * 7 + box!.h * 13)}`} width={1600} height={1131} alt={a("signSample")} className="block h-auto w-full rounded-[10px] border border-line bg-paper" />
          <div className="mt-5 flex flex-wrap gap-3">
            <Button size="lg" variant="outline" onClick={() => { setDrawing(true); setMsg(null); }} disabled={busy}><PenLine size={18} /> {a("signAgain")}</Button>
            <Button size="lg" variant="danger" onClick={drop} disabled={busy}>{a("signDrop")}</Button>
          </div>
        </>
      )}
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "mt-5 flex items-center gap-2 rounded-xl bg-ok/10 px-4 py-3 text-sm text-ok" : "mt-5 rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad"}>
          {msg.ok && <Check size={16} />} {msg.text}
        </p>
      )}
    </Panel>
  );
}
