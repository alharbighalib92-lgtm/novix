"use client";

import { useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { ArrowDownLeft, ArrowUpRight, Gift, Plus, RotateCcw, ShoppingBag } from "lucide-react";
import { cx } from "@/lib/format";
import { CountUp } from "./count";
import { input, Page, useGoods, useToast, useTr, Word, type Good } from "./kit";

/** The three NOVIX cards: `x` is the violet stroke of the wordmark, which has to show on each ground. */
const SKINS = [
  { id: "night", bg: "radial-gradient(90% 120% at 100% 0%,#6b2cf5 0%,rgba(107,44,245,.35) 35%,transparent 62%),radial-gradient(70% 90% at 0% 100%,#2a0f86 0%,transparent 60%),#07050d", dot: "linear-gradient(135deg,#07050d 50%,#6b2cf5)", ink: "#fff", x: "#8f5cff", name: { ar: "ليلي", en: "Night" } },
  { id: "violet", bg: "linear-gradient(135deg,#8c55ff,#6b2cf5 45%,#4c14d0)", dot: "#6b2cf5", ink: "#fff", x: "#d6c7ff", name: { ar: "بنفسجي", en: "Violet" } },
  { id: "light", bg: "linear-gradient(135deg,#fff,#f1ecff 55%,#d6c7ff)", dot: "linear-gradient(135deg,#fff,#d6c7ff)", ink: "#121017", x: "#6b2cf5", name: { ar: "فاتح", en: "Light" } },
] as const;

type Kind = "top" | "buy" | "gift" | "back";
interface Tx { id: number; kind: Kind; label: { ar: string; en: string }; amount: number }
const ICON = { top: Plus, buy: ShoppingBag, gift: Gift, back: RotateCcw };

/** The NOVIX wallet: every button changes the balance, the card and the history. */
export default function WalletDemo() {
  const { tr, p, m } = useTr();
  const goods = useGoods();
  const offers = [...goods].sort((a, b) => a.price - b.price).slice(0, 3);
  const [name, setName] = useState("");
  const [skin, setSkin] = useState<(typeof SKINS)[number]>(SKINS[0]);
  const [txs, setTxs] = useState<Tx[]>([{ id: 1, kind: "gift", label: { ar: "هدية ترحيب", en: "Welcome gift" }, amount: 50 }]);
  const [toast, toastNode] = useToast();
  const balance = txs.reduce((n, t) => n + t.amount, 0);
  const lastBuy = txs.find((t) => t.kind === "buy");

  const push = (kind: Kind, label: Tx["label"], amount: number) => setTxs((x) => [{ id: x[0].id + 1, kind, label, amount }, ...x]);
  const buy = (x: Good) => {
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
          <h2 className="display text-[28px] font-semibold">{tr("محفظة نوفكس", "NOVIX wallet")}</h2>
          <div className="mt-5" style={{ perspective: 1100 }}>
            <motion.div
              onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); mx.set((e.clientX - r.left) / r.width); my.set((e.clientY - r.top) / r.height); }}
              onPointerLeave={() => { mx.set(0.5); my.set(0.5); }}
              style={{ rotateX: rx, rotateY: ry, background: skin.bg, color: skin.ink }}
              className="relative aspect-[1.586] w-full overflow-hidden rounded-[26px] p-6 shadow-2xl"
            >
              <motion.span aria-hidden="true" style={{ background: shine }} className="absolute inset-0" />
              <svg aria-hidden="true" viewBox="0 0 24 24" className="absolute -end-[14%] -top-[30%] h-[150%] opacity-[.13]"><path d="M3 3 L21 21" stroke="currentColor" strokeWidth="3.2" strokeLinecap="square" /><path d="M21 3 L3 21" stroke={skin.x} strokeWidth="3.2" strokeLinecap="square" /></svg>
              <div className="relative flex h-full flex-col justify-between">
                <div className="flex items-center justify-between"><Word ink={skin.ink} x={skin.x} className="text-[23px]" /><span className="rounded-full border border-current/30 px-2.5 py-1 font-[family-name:var(--font-unbounded)] text-[10px] tracking-[.12em]">WALLET</span></div>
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
                <span className="h-5 w-5 rounded-full border border-black/15" style={{ background: s.dot }} />{p(s.name)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-[17px] font-semibold">{tr("اشحن الرصيد", "Top up")}</h3>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[100, 300, 500].map((n) => (
              <button key={n} onClick={() => push("top", { ar: "شحن رصيد", en: "Top-up" }, n)} dir="ltr" className="num h-12 rounded-xl bg-violet text-[15px] font-semibold text-white active:scale-95">+{n}</button>
            ))}
          </div>
          <h3 className="mt-7 text-[17px] font-semibold">{tr("اشترِ من المحفظة", "Buy with the wallet")}</h3>
          <div className="mt-3 flex flex-col gap-2">
            {offers.map((x) => (
              <button key={x.id} onClick={() => buy(x)} className="flex h-12 items-center justify-between rounded-xl border border-black/20 px-4 text-[14.5px] hover:border-black"><span className="truncate">{p(x.name)}</span><span className="num shrink-0 font-semibold">{m(x.price)}</span></button>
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
