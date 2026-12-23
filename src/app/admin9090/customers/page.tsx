"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Loader2, Trash2, WalletCards } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { AdminHead, Panel } from "@/components/admin/shell";
import { OrderStatusBadge, OrderTotal } from "@/components/account/status";
import { stageKey } from "@/lib/i18n";
import { cx } from "@/lib/format";
import { Button } from "@/components/ui/button";
import type { DictKey } from "@/lib/i18n";
import type { Wallet, WalletTxKind } from "@/lib/types";

const KINDS: WalletTxKind[] = ["topup", "refund", "bonus", "adjust"];

function WalletBox({ userId, wallet }: { userId: string; wallet?: Wallet }) {
  const { a, t, m, d } = useT();
  const adjust = useStore((s) => s.adjustWallet);
  const [amount, setAmount] = useState("");
  const [kind, setKind] = useState<WalletTxKind>("topup");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const balance = wallet?.balance ?? 0;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(amount.replace(",", "."));
    if (!Number.isFinite(n) || n === 0) return setMsg({ ok: false, text: a("walletErr") });
    setBusy(true);
    setMsg(null);
    try {
      await adjust({ userId, amount: n, kind, note: note.trim() || undefined });
      const next = useStore.getState().wallets.find((w) => w.userId === userId)?.balance ?? 0;
      setMsg({ ok: true, text: a("walletDone").replace("{x}", m(next)) });
      setAmount("");
      setNote("");
    } catch {
      setMsg({ ok: false, text: a("walletErr") });
    }
    setBusy(false);
  };

  return (
    <div className="mt-4 rounded-xl bg-paper p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-medium"><WalletCards size={17} className="text-violet" /> {a("wallet")}</p>
        <p className="display num text-[22px] font-medium">{m(balance)}</p>
      </div>
      <p className="mt-1 text-[13px] text-graphite">{a("walletLead")}</p>
      <form onSubmit={save} className="mt-4 grid gap-3 sm:grid-cols-[140px_170px_1fr_auto] sm:items-end">
        <label className="text-[13px]">
          <span className="mb-1 block text-graphite">{a("walletAmount")}</span>
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="num h-11 w-full rounded-xl border border-line bg-paper px-3" dir="ltr" required />
        </label>
        <label className="text-[13px]">
          <span className="mb-1 block text-graphite">{a("walletKind")}</span>
          <select value={kind} onChange={(e) => setKind(e.target.value as WalletTxKind)} className="h-11 w-full rounded-xl border border-line bg-paper px-3">
            {KINDS.map((k) => <option key={k} value={k}>{t(`wal.k.${k}` as DictKey)}</option>)}
          </select>
        </label>
        <label className="text-[13px]">
          <span className="mb-1 block text-graphite">{a("walletNote")}</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} required className="h-11 w-full rounded-xl border border-line bg-paper px-3" />
        </label>
        <Button type="submit" variant="accent" disabled={busy} aria-busy={busy}>
          {busy && <Loader2 size={16} className="animate-spin" />} {a("walletSave")}
        </Button>
      </form>
      <p className="mt-2 text-[12px] text-graphite">{a("walletDeduct")}</p>
      {msg && <p role="status" className={cx("mt-3 rounded-lg px-3 py-2 text-[13px]", msg.ok ? "bg-lav text-violet" : "bg-bad/8 text-bad")}>{msg.text}</p>}
      {!!wallet?.txs.length && (
        <ul className="mt-4 flex flex-col gap-1.5 text-[13px]">
          {wallet.txs.slice(0, 6).map((x) => (
            <li key={x.id} className="flex flex-wrap items-center gap-3 text-graphite">
              <span className="text-ink">{t(`wal.k.${x.kind}` as DictKey)}</span>
              <span className="flex-1 truncate">{x.orderId ?? x.note ?? ""}</span>
              <span className="num">{d(x.at)}</span>
              <span className={cx("num font-medium", x.amount > 0 ? "text-violet" : "text-ink")} dir="ltr">{x.amount > 0 ? "+" : "−"}{m(Math.abs(x.amount))}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Customers() {
  const { a, t, m, d } = useT();
  const users = useStore((s) => s.users);
  const orders = useStore((s) => s.orders);
  const payments = useStore((s) => s.payments);
  const wallets = useStore((s) => s.wallets);
  const [open, setOpen] = useState<string | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const del = useStore((s) => s.deleteCustomers);
  const clients = users.filter((u) => u.role === "client");
  const toggle = (id: string) => setSel((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const remove = async (ids: string[]) => {
    if (!ids.length || !window.confirm(a("delAccQ").replace("{x}", String(ids.length)))) return;
    setDeleting(true);
    try {
      await del(ids);
      setSel([]);
      setOpen(null);
    } catch {}
    setDeleting(false);
  };

  return (
    <>
      <AdminHead title={a("customers")} />
      {clients.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setSel(clients.filter((u) => !orders.some((o) => o.userId === u.id) && !wallets.find((w) => w.userId === u.id)?.txs.length).map((u) => u.id))} className="h-10 rounded-full border border-line px-4 text-[13.5px] hover:border-ink">
            {a("selNoOrders")}
          </button>
          {sel.length > 0 && (
            <>
              <button type="button" onClick={() => setSel([])} className="h-10 rounded-full px-3 text-[13.5px] text-graphite hover:text-ink">{a("selClear")}</button>
              <Button variant="danger" onClick={() => remove(sel)} disabled={deleting} aria-busy={deleting} className="ms-auto">
                {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />} {a("delAccs").replace("{x}", String(sel.length))}
              </Button>
            </>
          )}
        </div>
      )}
      <Panel>
        {clients.length === 0 ? <p className="py-8 text-center text-graphite">{a("noCustomers")}</p> : (
          <ul className="-mx-6 divide-y divide-line">
            {clients.map((u) => {
              const os = orders.filter((o) => o.userId === u.id);
              const spent = payments.filter((p) => p.userId === u.id && p.status === "paid").reduce((n, p) => n + p.amount, 0);
              const isOpen = open === u.id;
              return (
                <li key={u.id} className="flex items-start">
                  <label className="flex shrink-0 cursor-pointer items-center py-[22px] ps-6">
                    <input type="checkbox" checked={sel.includes(u.id)} onChange={() => toggle(u.id)} className="h-4 w-4 accent-[#6b2cf5]" aria-label={u.name} />
                  </label>
                  <div className="min-w-0 flex-1">
                  <button onClick={() => setOpen(isOpen ? null : u.id)} aria-expanded={isOpen} className="grid w-full items-center gap-3 px-6 py-4 text-start hover:bg-mist sm:grid-cols-[1.5fr_1.5fr_90px_130px_120px_24px]">
                    <span className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lav text-[13px] font-semibold text-violet">{u.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</span>
                      <span>
                        <span className="block font-medium">{u.name}</span>
                        {u.company && <span className="block text-[12.5px] text-graphite">{u.company}</span>}
                      </span>
                    </span>
                    <span className="truncate text-[14px] text-graphite" dir="ltr">{u.email}</span>
                    <span className="num text-[14px]">{os.length} <span className="text-graphite">{a("orderCount")}</span></span>
                    <span className="num text-[14px]">{m(spent)}</span>
                    <span className="num text-[13px] text-graphite">{d(u.createdAt)}</span>
                    <ChevronDown size={17} className={cx("text-graphite transition-transform", isOpen && "rotate-180")} />
                  </button>
                  {isOpen && (
                    <div className="bg-mist px-6 py-4">
                      <WalletBox userId={u.id} wallet={wallets.find((w) => w.userId === u.id)} />
                      <div className="mt-4" />
                      {os.length === 0 ? <p className="text-[14px] text-graphite">{t("acc.empty")}</p> : (
                        <ul className="flex flex-col gap-2">
                          {os.map((o) => (
                            <li key={o.id} className="flex flex-wrap items-center gap-4 rounded-xl bg-paper px-4 py-3 text-[14px]">
                              <Link href={`/admin9090/orders/${o.id}`} className="num font-medium hover:text-violet" dir="ltr">{o.id}</Link>
                              <span className="flex-1">{o.brief.projectName}</span>
                              <span className="text-graphite">{t(stageKey(o.stage))}</span>
                              <span className="num"><OrderTotal order={o} /></span>
                              <OrderStatusBadge order={o} />
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-4 flex justify-end">
                        <button type="button" onClick={() => remove([u.id])} disabled={deleting} className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13.5px] text-bad hover:bg-bad/8">
                          <Trash2 size={15} /> {a("delAcc")}
                        </button>
                      </div>
                    </div>
                  )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}
