"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CircleCheck, Loader2 } from "lucide-react";
import { checkTopUp, myTopUps } from "@/server/actions";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";

type Item = Awaited<ReturnType<typeof myTopUps>>[number];
const WAITS = [0, 2, 2, 3, 4, 6, 8, 10, 30, 30, 30, 30, 30, 30];

/** Top-ups still being confirmed, and the news that one has just been added to the balance. */
export function TopUpStatus() {
  const { t, m } = useT();
  const router = useRouter();
  const q = useSearchParams();
  const back = q.get("paid");
  const key = q.get("k") ?? undefined;
  const refresh = useStore((s) => s.refresh);
  const [list, setList] = useState<Item[]>([]);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let live = true;
    (async () => {
      if (back && key) {
        // Said once: the list below then follows it, also after a reload.
        await checkTopUp(back, { key }).catch(() => null);
        if (!live) return;
      }
      let watched: Item[] = [];
      for (const s of WAITS) {
        await new Promise((r) => setTimeout(r, s * 1000));
        if (!live) return;
        const now = await myTopUps().catch(() => null);
        if (!live) return;
        if (!now) continue;
        const gone = watched.filter((w) => w.state !== "paid" && !now.some((n) => n.id === w.id));
        // One that was already added before the customer got back here.
        if (s === 0 && back && !now.some((n) => n.id === back)) {
          const r = await checkTopUp(back).catch(() => null);
          if (r?.state === "paid") gone.push({ id: back, ...r });
        }
        watched = [...now, ...watched.filter((w) => w.state === "paid"), ...gone.map((g) => ({ ...g, state: "paid" as const }))];
        if (!live) return;
        setList(watched);
        if (gone.length) await refresh().catch(() => {});
        if (!now.some((n) => n.state !== "open")) break;
      }
    })();
    return () => {
      live = false;
    };
  }, [back, key, refresh, round]);

  const claim = async (id: string) => {
    await checkTopUp(id, { claim: true }).catch(() => null);
    router.replace("/account/wallet");
    setRound((n) => n + 1);
  };

  return list.map((x) => {
    const text = (k: "top.paidD" | "top.acceptedD" | "top.claimedD" | "top.didPay") => t(k).replace("{x}", m(x.amount));
    return (
      <div key={x.id} role="status" className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-lav px-5 py-4 text-[15px] leading-relaxed">
        {x.state === "claimed" ? <Loader2 size={18} className="shrink-0 animate-spin text-violet" /> : x.state !== "open" && <CircleCheck size={20} className="shrink-0 text-ok" />}
        <span className="min-w-0 flex-1">{text(x.state === "paid" ? "top.paidD" : x.state === "accepted" ? "top.acceptedD" : x.state === "claimed" ? "top.claimedD" : "top.didPay")}</span>
        {x.state === "open" && (
          <button type="button" onClick={() => claim(x.id)} className="h-9 rounded-full bg-ink px-4 text-[13.5px] font-medium text-paper hover:bg-violet">{t("top.iPaid")}</button>
        )}
      </div>
    );
  });
}
