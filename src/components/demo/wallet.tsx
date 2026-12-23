"use client";

import { useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { ArrowDownLeft, ArrowUpRight, Gift, Plus, RotateCcw, ShoppingBag } from "lucide-react";
import { cx } from "@/lib/format";
import { CountUp } from "./count";
import { input, Page, PRODUCTS, useToast, useTr } from "./kit";

const SKINS = [
  { id: "forest", bg: "linear-gradient(135deg,#16382d,#0b1c17 55%,#2d6b54)", ink: "#fff", name: { ar: "غابة", en: "Forest" } },
  { id: "copper", bg: "linear-gradient(135deg,#7b2418,#c0562f 50%,#f0a36b)", ink: "#fff", name: { ar: "نحاس", en: "Copper" } },
  { id: "sky", bg: "linear-gradient(135deg,#d9ecff,#8fbdf0 60%,#5f8fe0)", ink: "#0c1f3d", name: { ar: "سماء", en: "Sky" } },
] as const;

type Kind = "top" | "buy" | "gift" | "back";
interface Tx { id: number; kind: Kind; label: { ar: string; en: string }; amount: number }
const ICON = { top: Plus, buy: ShoppingBag, gift: Gift, back: RotateCcw };

/** A store wallet: every button changes the balance, the card and the history. */
export default function WalletDemo() {
  const { tr, p, m } = useTr();
  const [name, setName] = useState("");
  const [skin, setSkin] = useState<(typeof SKINS)[number]>(SKINS[0]);
  const [txs, setTxs] = useState<Tx[]>([{ id: 1, kind: "gift", label: { ar: "هدية ترحيب", en: "Welcome gift" }, amount: 50 }]);
  const [toast, toastNode] = useToast();
  const balance = txs.reduce((n, t) => n + t.amount, 0);
  const lastBuy = txs.find((t) => t.kind === "buy");

  const push = (kind: Kind, label: Tx["label"], amount: number) => setTxs((x) => [{ id: x[0].id + 1, kind, label, amount }, ...x]);
  const buy = (x: (typeof PRODUCTS)[number]) => {
    if (balance < x.price) return toast(tr(`ينقصك ${m(x.price - balance)}، اشحن المحفظة أولاً`, `You need ${m(x.price - balance)} more. Top up first`));
    push("buy", x.name, -x.price);
    toast(tr("تم الشراء من المحفظة", "Paid from the wallet"));
  };

  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [12, -12]), { stiffness: 160, damping: 18 });
  const ry = useSpring(useTransform(mx, [0, 1], [-16, 16]), { stiffness: 160, damping: 18 });
  const shine = useTransform(mx, (v) => `linear-gradient(105deg,transparent ${v * 100 - 28}%,rgba(255,255,255,.38) ${v * 100}%,transparent ${v * 100 + 28}%)`);

  return (
    <Page className="bg-white" overlay={toastNode}>
      <div className="mx-auto grid max-w-5xl gap-8 p-5 pb-16 @3xl:min-h-full @3xl:content-center @3xl:grid-cols-2 @3xl:gap-12 @3xl:p-10">
        <div>
          <h2 className="display text-[28px] font-semibold">{tr("محفظتي", "My wallet")}</h2>
          <div className="mt-5" style={{ perspective: 1100 }}>
            <motion.div
              onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); mx.set((e.clientX - r.left) / r.width); my.set((e.clientY - r.top) / r.height); }}
              onPointerLeave={() => { mx.set(0.5); my.set(0.5); }}
              style={{ rotateX: rx, rotateY: ry, background: skin.bg, color: skin.ink }}
              className="relative aspect-[1.586] w-full overflow-hidden rounded-[26px] p-6 shadow-2xl"
            >
              <motion.span aria-hidden="true" style={{ background: shine }} className="absolute inset-0" />
              <span aria-hidden="true" className="absolute -bottom-24 -end-16 h-64 w-64 rounded-full border-[34px] border-current opacity-[.09]" />
              <div className="relative flex h-full flex-col justify-between">
                <div className="flex justify-between"><span className="display text-[24px] font-semibold">{tr("رفّ", "Raff")}</span><span className="text-[13px]">{tr("بطاقة العميل", "Customer card")}</span></div>
                <div><p className="text-[13px] opacity-85">{tr("الرصيد", "Balance")}</p><p className="display num text-[38px] font-semibold leading-tight"><CountUp value={balance} format={m} /></p></div>
                <p className="truncate text-[16px] font-medium">{name.trim() || tr("اكتب اسمك تحت", "Type your name below")}</p>
              </div>
            </motion.div>
          </div>
          <label className="mt-6 block text-[14px] font-medium">{tr("الاسم على البطاقة", "Name on the card")}
            <input className={cx(input, "mt-1.5")} maxLength={26} value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("مثلاً: نورة", "e.g. Noura")} />
          </label>
          <div className="mt-4 flex gap-2" role="group" aria-label={tr("شكل البطاقة", "Card style")}>
            {SKINS.map((s) => (
              <button key={s.id} aria-pressed={s === skin} onClick={() => setSkin(s)} className={cx("flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border text-[14px]", s === skin ? "border-black font-medium" : "border-black/20")}>
                <span className="h-5 w-5 rounded-full" style={{ background: s.bg }} />{p(s.name)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-[17px] font-semibold">{tr("اشحن الرصيد", "Top up")}</h3>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[50, 100, 300].map((n) => (
              <button key={n} onClick={() => push("top", { ar: "شحن رصيد", en: "Top-up" }, n)} dir="ltr" className="num h-12 rounded-xl bg-[#16382d] text-[15px] font-semibold text-white active:scale-95">+{n}</button>
            ))}
          </div>
          <h3 className="mt-7 text-[17px] font-semibold">{tr("اشترِ من المحفظة", "Buy with the wallet")}</h3>
          <div className="mt-3 flex flex-col gap-2">
            {PRODUCTS.slice(1, 4).map((x) => (
              <button key={x.id} onClick={() => buy(x)} className="flex h-12 items-center justify-between rounded-xl border border-black/20 px-4 text-[14.5px] hover:border-black"><span>{p(x.name)}</span><span className="num font-semibold">{m(x.price)}</span></button>
            ))}
            <button disabled={!lastBuy} onClick={() => lastBuy && push("back", { ar: `استرجاع: ${lastBuy.label.ar}`, en: `Refund: ${lastBuy.label.en}` }, -lastBuy.amount)} className="h-11 rounded-xl text-[14px] underline underline-offset-4 disabled:opacity-40">{tr("رجّع آخر شراء للمحفظة", "Refund the last purchase")}</button>
          </div>
          <h3 className="mt-6 text-[17px] font-semibold">{tr("سجل العمليات", "History")}</h3>
          <ul className="mt-2 max-h-[230px] divide-y divide-black/10 overflow-y-auto">
            <AnimatePresence initial={false}>
              {txs.map((t) => {
                const I = ICON[t.kind];
                return (
                  <motion.li key={t.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
                    <div className="flex items-center gap-3 py-3 text-[14.5px]">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/6"><I size={16} /></span>
                      <span className="flex-1">{p(t.label)}</span>
                      <span className={cx("num inline-flex items-center gap-1 font-semibold", t.amount > 0 && "text-[#0b6b4b]")}>{t.amount > 0 ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}{m(Math.abs(t.amount))}</span>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        </div>
      </div>
    </Page>
  );
}
