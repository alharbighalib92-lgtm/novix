"use client";

import { useMemo, useState } from "react";
import { HeartHandshake, ArrowDownLeft, ArrowUpRight, ChevronDown, Gift, Loader2, Minus, Plus, RotateCcw, Search, SlidersHorizontal, Sparkles, WalletCards } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { AdminHead, Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { cx } from "@/lib/format";
import type { DictKey } from "@/lib/i18n";
import type { User, Wallet, WalletTxKind } from "@/lib/types";

const KIND_ICON: Record<WalletTxKind, typeof Plus> = {
  topup: ArrowDownLeft,
  refund: RotateCcw,
  bonus: Gift,
  cashback: Sparkles,
  compensation: HeartHandshake,
  payment: ArrowUpRight,
  adjust: SlidersHorizontal,
};

type Mode = "add" | "deduct";
/** Why money is added; "adjust" is "other" and needs a written reason. */
const REASONS: WalletTxKind[] = ["refund", "cashback", "bonus", "compensation", "topup", "adjust"];
const PERCENTS = [5, 10, 15, 20];
const input = "h-11 w-full rounded-xl border border-line bg-paper px-3";

function Actions({ user, wallet }: { user: User; wallet?: Wallet }) {
  const { a, t, m, d } = useT();
  const adjust = useStore((s) => s.adjustWallet);
  const orders = useStore((s) => s.orders).filter((o) => o.userId === user.id && o.status !== "cancelled");
  const [mode, setMode] = useState<Mode>("add");
  const [reason, setReason] = useState<WalletTxKind | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [orderId, setOrderId] = useState("");
  const [pct, setPct] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const balance = wallet?.balance ?? 0;

  const order = orders.find((o) => o.id === orderId);
  const byPct = reason === "cashback" && pct !== null && order ? Math.round(order.total * pct) / 100 : null;
  const value = byPct ?? Number(amount.replace(",", "."));
  const needsNote = mode === "deduct" || reason === "adjust";
  const showOrder = mode === "add" && (reason === "cashback" || reason === "refund" || reason === "compensation");

  const pick = (next: Mode) => {
    setMode(next);
    setMsg(null);
    setAmount("");
    setNote("");
    setReason(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "add" && !reason) return setMsg({ ok: false, text: a("wPickReason") });
    if (!Number.isFinite(value) || value <= 0) return setMsg({ ok: false, text: a("walletErr") });
    if (needsNote && !note.trim()) return setMsg({ ok: false, text: a("wReasonReq") });
    setBusy(true);
    setMsg(null);
    try {
      await adjust({
        userId: user.id,
        amount: mode === "deduct" ? -value : value,
        kind: mode === "deduct" ? "adjust" : reason!,
        note: note.trim() || undefined,
        orderId: showOrder && orderId ? orderId : undefined,
      });
      const next = useStore.getState().wallets.find((w) => w.userId === user.id)?.balance ?? 0;
      setMsg({ ok: true, text: a("walletDone").replace("{x}", m(next)) });
      setAmount("");
      setNote("");
      setReason(null);
      setOrderId("");
      setPct(null);
    } catch {
      setMsg({ ok: false, text: a("walletErr") });
    }
    setBusy(false);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
      <form onSubmit={save} className="rounded-2xl bg-paper p-5">
        <div role="tablist" className="grid grid-cols-2 gap-1 rounded-xl bg-mist p-1">
          {([["add", a("wAdd"), Plus], ["deduct", a("wDeduct"), Minus]] as const).map(([k, label, I]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={mode === k}
              onClick={() => pick(k)}
              className={cx("flex h-10 items-center justify-center gap-1.5 rounded-lg text-[14px] font-medium transition-colors", mode === k ? (k === "deduct" ? "bg-ink text-paper" : "bg-violet text-white") : "text-graphite hover:text-ink")}
            >
              <I size={15} /> {label}
            </button>
          ))}
        </div>

        {mode === "add" ? (
          <fieldset className="mt-5">
            <legend className="mb-2 text-[13px] text-graphite">{a("wReasonPick")} <span className="text-bad">*</span></legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {REASONS.map((k) => {
                const I = KIND_ICON[k];
                const on = reason === k;
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={on}
                    onClick={() => { setReason(k); setMsg(null); if (k !== "cashback") setPct(null); else if (orders.length) setPct(10); }}
                    className={cx("flex h-12 items-center gap-2 rounded-xl border px-3 text-[14px] transition-colors", on ? "border-violet bg-lav text-violet" : "border-line hover:border-ink/40")}
                  >
                    <I size={16} className="shrink-0" />
                    <span className="truncate">{k === "adjust" ? a("wOther") : t(`wal.k.${k}` as DictKey)}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : (
          <p className="mt-3 text-[13px] text-graphite">{a("wDeductLead")}</p>
        )}

        {(mode === "deduct" || reason) && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {showOrder && (
              <label className="text-[13px] sm:col-span-2">
                <span className="mb-1 block text-graphite">{a("wOrder")}</span>
                <select value={orderId} onChange={(e) => { setOrderId(e.target.value); if (!e.target.value) setPct(null); else if (reason === "cashback" && pct === null) setPct(10); }} className={input}>
                  <option value="">{a("wNoOrder")}</option>
                  {orders.map((o) => <option key={o.id} value={o.id}>{o.id} · {o.brief.projectName} · {m(o.total)}</option>)}
                </select>
              </label>
            )}
            {reason === "cashback" && order && (
              <div className="sm:col-span-2">
                <span className="mb-1 block text-[13px] text-graphite">{a("wPercent")}</span>
                <div className="flex flex-wrap gap-2">
                  {PERCENTS.map((n) => (
                    <button key={n} type="button" onClick={() => setPct(n)} aria-pressed={pct === n} className={cx("num h-10 rounded-full border px-4 text-[14px]", pct === n ? "border-violet bg-lav text-violet" : "border-line")}>{n}%</button>
                  ))}
                  <button type="button" onClick={() => setPct(null)} aria-pressed={pct === null} className={cx("h-10 rounded-full border px-4 text-[14px]", pct === null ? "border-violet bg-lav text-violet" : "border-line")}>{a("wFixed")}</button>
                </div>
              </div>
            )}
            {byPct === null && (
              <label className="text-[13px]">
                <span className="mb-1 block text-graphite">{a("walletAmount")}</span>
                <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={cx(input, "num")} dir="ltr" required />
              </label>
            )}
            <label className={cx("text-[13px]", byPct !== null && "sm:col-span-2")}>
              <span className="mb-1 block text-graphite">
                {needsNote ? a("wReason") : a("wDetails")} {needsNote && <span className="text-bad">*</span>}
              </span>
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} className={input} required={needsNote} placeholder={needsNote ? a("wReasonPh") : ""} />
            </label>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[14px] text-graphite">
            {Number.isFinite(value) && value > 0 && (
              <span className={cx("num font-medium", mode === "deduct" ? "text-ink" : "text-violet")} dir="ltr">
                {mode === "deduct" ? "−" : "+"}
                {m(value)}
              </span>
            )}
          </p>
          <Button type="submit" variant={mode === "deduct" ? "primary" : "accent"} disabled={busy || (mode === "add" && !reason)} aria-busy={busy}>
            {busy && <Loader2 size={16} className="animate-spin" />} {mode === "deduct" ? a("wDeduct") : a("wAdd")}
          </Button>
        </div>
        {msg && <p role="status" className={cx("mt-3 rounded-lg px-3 py-2 text-[13px]", msg.ok ? "bg-lav text-violet" : "bg-bad/8 text-bad")}>{msg.text}</p>}
      </form>

      <div className="rounded-2xl bg-paper p-5">
        <div className="flex items-center justify-between">
          <p className="font-medium">{a("wHistory")}</p>
          <p className="display num text-[20px] font-semibold">{m(balance)}</p>
        </div>
        {!wallet?.txs.length ? (
          <p className="py-8 text-center text-[14px] text-graphite">{a("wNone")}</p>
        ) : (
          <ul className="mt-3 flex max-h-[360px] flex-col divide-y divide-line overflow-y-auto">
            {wallet.txs.map((x) => {
              const I = KIND_ICON[x.kind] ?? SlidersHorizontal;
              return (
                <li key={x.id} className="flex items-center gap-3 py-2.5 text-[13.5px]">
                  <span className={cx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", x.amount > 0 ? "bg-lav text-violet" : "bg-mist text-ink")}>
                    <I size={15} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      {t(`wal.k.${x.kind}` as DictKey)}
                      {x.demo && <span className="rounded-full bg-[#fff4d6] px-1.5 py-px text-[10.5px] font-medium text-[#8a5a00]">{a("wDemoTag")}</span>}
                    </span>
                    <span className="block truncate text-[12px] text-graphite">{[x.orderId, x.note, d(x.at)].filter(Boolean).join(" · ")}</span>
                  </span>
                  <span className={cx("num font-medium", x.amount > 0 ? "text-violet" : "text-ink")} dir="ltr">
                    {x.amount > 0 ? "+" : "−"}
                    {m(Math.abs(x.amount))}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function DemoSwitch() {
  const { a } = useT();
  const pay = useStore((s) => s.pay);
  const set = useStore((s) => s.setWalletDemo);
  const [busy, setBusy] = useState(false);
  if (pay.online) return null;
  const on = pay.walletDemo;
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-[#f1d58a] bg-[#fffaf0] p-5">
      <div className="max-w-2xl">
        <p className="font-medium">{a("wDemo")}</p>
        <p className="mt-1 text-[13.5px] leading-relaxed text-graphite">{a("wDemoLead")}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        disabled={busy}
        onClick={async () => { setBusy(true); await set(!on).catch(() => {}); setBusy(false); }}
        className={cx("relative h-8 w-14 shrink-0 rounded-full transition-colors", on ? "bg-violet" : "bg-line")}
      >
        <span className="sr-only">{a("wDemo")}</span>
        <span className={cx("absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all", on ? "start-7" : "start-1")} />
      </button>
    </div>
  );
}

export default function Wallets() {
  const { a, m } = useT();
  const users = useStore((s) => s.users);
  const wallets = useStore((s) => s.wallets);
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const byUser = useMemo(() => new Map(wallets.map((w) => [w.userId, w])), [wallets]);
  const clients = users
    .filter((u) => u.role === "client")
    .filter((u) => !q.trim() || `${u.name} ${u.email} ${u.phone ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((x, y) => (byUser.get(y.id)?.balance ?? 0) - (byUser.get(x.id)?.balance ?? 0));

  const total = wallets.reduce((n, w) => n + w.balance, 0);
  const cashback = wallets.reduce((n, w) => n + w.txs.filter((x) => x.kind === "cashback").reduce((k, x) => k + x.amount, 0), 0);
  const active = wallets.filter((w) => w.balance > 0).length;

  return (
    <>
      <AdminHead title={a("wallets")} sub={a("walletsLead")} />
      <DemoSwitch />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="relative overflow-hidden rounded-[22px] bg-black p-6 text-white">
          <div aria-hidden="true" className="absolute -end-10 -top-16 h-48 w-48 rounded-full bg-violet/60 blur-3xl" />
          <p className="relative flex items-center gap-2 text-[13px] text-white/70"><WalletCards size={16} /> {a("wTotal")}</p>
          <p className="display num relative mt-3 text-[30px] font-semibold">{m(total)}</p>
        </div>
        <Panel className="!p-6">
          <p className="flex items-center gap-2 text-[13px] text-graphite"><Sparkles size={16} className="text-violet" /> {a("wCashback")}</p>
          <p className="display num mt-3 text-[30px] font-semibold">{m(cashback)}</p>
        </Panel>
        <Panel className="!p-6">
          <p className="text-[13px] text-graphite">{a("wActive")}</p>
          <p className="display num mt-3 text-[30px] font-semibold">{active}</p>
        </Panel>
      </div>

      <Panel>
        <label className="relative mb-4 block">
          <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-graphite" />
          <span className="sr-only">{a("wSearch")}</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={a("wSearch")} className="h-11 w-full rounded-xl border border-line bg-paper ps-9 pe-3 text-[14px]" />
        </label>
        {clients.length === 0 ? (
          <p className="py-8 text-center text-graphite">{a("wNoClients")}</p>
        ) : (
          <ul className="-mx-6 divide-y divide-line">
            {clients.map((u) => {
              const w = byUser.get(u.id);
              const isOpen = open === u.id;
              return (
                <li key={u.id}>
                  <button onClick={() => setOpen(isOpen ? null : u.id)} aria-expanded={isOpen} className="flex w-full items-center gap-4 px-6 py-4 text-start hover:bg-mist">
                    <span aria-hidden="true" className="relative flex h-10 w-16 shrink-0 items-end overflow-hidden rounded-lg bg-black p-1.5">
                      <span className="absolute -end-3 -top-4 h-10 w-10 rounded-full bg-violet/80 blur-md" />
                      <span className="relative text-[7px] font-bold tracking-wide text-white">NOVIX</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{u.name}</span>
                      <span className="block truncate text-[12.5px] text-graphite" dir="ltr">{u.email}</span>
                    </span>
                    <span className={cx("display num text-[18px] font-semibold", (w?.balance ?? 0) > 0 ? "text-violet" : "text-graphite")}>{m(w?.balance ?? 0)}</span>
                    <ChevronDown size={17} className={cx("shrink-0 text-graphite transition-transform", isOpen && "rotate-180")} />
                  </button>
                  {isOpen && (
                    <div className="bg-mist px-6 py-5">
                      <Actions user={u} wallet={w} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}
