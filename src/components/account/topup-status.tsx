"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CircleAlert, CircleCheck, Loader2 } from "lucide-react";
import { checkTopUp, myTopUps } from "@/server/actions";
import { HOLD, backFromPay, saysRefused, usePayReturn, wait } from "@/lib/pay-trip";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { PayScreen, type PayPhase } from "@/components/site/pay-screen";

type Item = Awaited<ReturnType<typeof myTopUps>>[number];
const WAITS = [0, 2, 2, 3, 4, 6, 8, 10, 30, 30, 30, 30, 30, 30];

/** Shows how a top-up went when the customer is back from paying, then follows it until its money is in the balance. */
export function TopUpStatus() {
  const { t, m } = useT();
  const q = useSearchParams();
  // What Tuwaiq Pay's return address said, read once: it's taken off the address so a reload doesn't tell it again.
  const [ret] = useState(() => ({ id: q.get("paid"), key: q.get("k") ?? undefined, refused: saysRefused(q) }));
  const refresh = useStore((s) => s.refresh);
  const [list, setList] = useState<Item[]>([]);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<PayPhase | null>(ret.id && (ret.key || ret.refused) ? "wait" : null);
  const [note, setNote] = useState("");
  const [declined, setDeclined] = useState(false);
  const [refused, setRefused] = useState(false);
  /** A top-up that wasn't finished: watched a while longer, in case its confirmation is only late. */
  const late = useRef<string | null>(null);

  /** Plays the outcome, then uncovers the wallet. */
  const show = async (p: "ok" | "no", amount = 0) => {
    if (p === "ok") await refresh().catch(() => {});
    setNote(p === "ok" ? t("top.toWallet").replace("{x}", m(amount)) : t("top.back"));
    setRefused(p === "no");
    // An earlier top-up's "added" would read as this one's.
    if (p === "no") setList((l) => l.filter((x) => x.state !== "paid"));
    setPhase(p);
    await wait(HOLD);
    setPhase(null);
  };
  const play = useRef(show);
  useEffect(() => {
    play.current = show;
  });

  useEffect(() => {
    let live = true;
    (async () => {
      if (round === 0 && ret.id) {
        backFromPay((id) => id === ret.id);
        window.history.replaceState(null, "", window.location.pathname);
        if (ret.refused) {
          setDeclined(true);
          await play.current("no");
        } else if (ret.key) {
          const r = await checkTopUp(ret.id, { key: ret.key }).catch(() => null);
          if (!live) return;
          if (r?.state === "paid") setList([{ id: ret.id, ...r }]);
          if (r?.state === "paid" || r?.state === "accepted") await play.current("ok", r.amount);
          else setPhase(null);
        }
        if (!live) return;
      }
      let watched: Item[] = [];
      for (const s of WAITS) {
        await wait(s * 1000);
        if (!live) return;
        const now = await myTopUps().catch(() => null);
        if (!live) return;
        if (!now) continue;
        const gone = watched.filter((w) => w.state !== "paid" && !now.some((n) => n.id === w.id));
        watched = [...now, ...watched.filter((w) => w.state === "paid"), ...gone.map((g) => ({ ...g, state: "paid" as const }))];
        setList((old) => [...watched, ...old.filter((o) => o.state === "paid" && !watched.some((w) => w.id === o.id))]);
        if (gone.length) {
          await refresh().catch(() => {});
          if (gone.some((g) => g.id === late.current)) {
            late.current = null;
            setRefused(false);
          }
        }
        if (!late.current && !now.some((n) => n.state !== "open")) break;
      }
    })();
    return () => {
      live = false;
    };
  }, [ret, refresh, round]);

  usePayReturn(true, (id) => id.startsWith("WTU-") && id !== ret.id, async (id) => {
    setPhase("wait");
    setDeclined(false);
    let heard = false;
    for (const s of [0, 1, 1.5]) {
      await wait(s * 1000);
      const r = await checkTopUp(id).catch(() => null);
      if (!r) continue;
      heard = true;
      if (r.state === "open") continue;
      if (r.state === "claimed") setPhase(null);
      else {
        if (r.state === "paid") setList((l) => [{ id, ...r }, ...l.filter((x) => x.id !== id)]);
        await show("ok", r.amount);
      }
      return setRound((n) => n + 1);
    }
    // Without an answer from the site there's nothing to say about the payment.
    if (!heard) return setPhase(null);
    late.current = id;
    setRound((n) => n + 1);
    await show("no");
  });

  // Never "not completed" beside "accepted": one top-up went through, so that's what is told.
  const told = list.filter((x) => x.state !== "open");

  return (
    <>
      <PayScreen phase={phase} title={phase === "no" ? t(declined ? "pay.declined" : "pay.notYetT") : undefined} note={note} />
      {refused && !told.length && (
        <p role="alert" className="mt-6 flex items-start gap-3 rounded-2xl bg-bad/8 px-5 py-4 text-[15px] leading-relaxed text-bad">
          <CircleAlert size={20} className="mt-0.5 shrink-0" /> {t(declined ? "pay.refusedD" : "pay.notYet")}
        </p>
      )}
      {told.map((x) => (
        <div key={x.id} role="status" className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-lav px-5 py-4 text-[15px] leading-relaxed">
          {x.state === "claimed" ? <Loader2 size={18} className="shrink-0 animate-spin text-violet" /> : <CircleCheck size={20} className="shrink-0 text-ok" />}
          <span className="min-w-0 flex-1">{t(x.state === "paid" ? "top.paidD" : x.state === "accepted" ? "top.acceptedD" : "top.claimedD").replace("{x}", m(x.amount))}</span>
        </div>
      ))}
    </>
  );
}
