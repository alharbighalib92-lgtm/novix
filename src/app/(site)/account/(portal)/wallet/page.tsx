"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Gift, Landmark, MessageCircle, RotateCcw, SlidersHorizontal, Sparkles, WalletCards } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useStore, useSessionUser } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { WalletCard } from "@/components/account/wallet-card";
import { Empty } from "@/components/account/empty";
import { ButtonLink } from "@/components/ui/button";
import { cx } from "@/lib/format";
import type { DictKey } from "@/lib/i18n";
import type { WalletTxKind } from "@/lib/types";

const KIND_ICON: Record<WalletTxKind, typeof ArrowDownLeft> = {
  topup: ArrowDownLeft,
  refund: RotateCcw,
  bonus: Gift,
  cashback: Sparkles,
  payment: ArrowUpRight,
  adjust: SlidersHorizontal,
};

const WHATSAPP = "https://wa.me/966535119090";

export default function WalletPage() {
  const { t, m, d, locale } = useT();
  const reduce = useReducedMotion();
  const user = useSessionUser()!;
  const wallet = useStore((s) => s.wallets.find((w) => w.userId === user.id));
  const balance = wallet?.balance ?? 0;
  const txs = wallet?.txs ?? [];
  const since = new Date(user.createdAt || wallet?.createdAt || "2026-01-01");
  const sinceStr = `${String(since.getMonth() + 1).padStart(2, "0")}/${String(since.getFullYear()).slice(-2)}`;
  const topupMsg = encodeURIComponent(locale === "ar" ? `مرحباً NOVIX، أبغى أشحن محفظتي. الإيميل: ${user.email}` : `Hi NOVIX, I'd like to top up my wallet. Email: ${user.email}`);

  const rise = (i: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: 0.25 + i * 0.08, ease: [0.16, 1, 0.3, 1] as const } };

  return (
    <div>
      <h1 className="display text-[clamp(32px,4vw,48px)] font-semibold">{t("wal.title")}</h1>
      <p className="mt-2 max-w-xl text-graphite">{t("wal.lead")}</p>

      <div className="mt-10 grid items-center gap-10 xl:grid-cols-[minmax(0,480px)_1fr]">
        <WalletCard
          balance={balance}
          number={wallet?.number ?? "5260 •••• •••• ••••"}
          holder={user.name}
          since={sinceStr}
          format={m}
          labels={{ balance: t("wal.balance"), holder: t("wal.holder"), since: t("wal.since"), flip: t("wal.flip"), back: t("wal.back") }}
          className="mx-auto xl:mx-0"
        />
        <div className="flex flex-col gap-3">
          <motion.div {...rise(0)} className="rounded-[var(--radius-card)] bg-ink p-6 text-paper">
            <p className="flex items-center gap-2 text-[17px] font-semibold"><Landmark size={19} className="text-[#b69cff]" /> {t("wal.topup")}</p>
            <p className="mt-2 text-[14.5px] leading-relaxed text-paper/70">{t("wal.topupD")}</p>
            <a href={`${WHATSAPP}?text=${topupMsg}`} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-paper px-5 text-[15px] font-medium text-ink transition-colors hover:bg-lav">
              <MessageCircle size={17} /> {t("wal.topupCta")}
            </a>
          </motion.div>
          <motion.div {...rise(1)} className="rounded-[var(--radius-card)] border border-line p-6">
            <p className="flex items-center gap-2 text-[17px] font-semibold"><Sparkles size={19} className="text-violet" /> {t("wal.use")}</p>
            <p className="mt-2 text-[14.5px] leading-relaxed text-graphite">{t("wal.useD")}</p>
            <ButtonLink href="/checkout" variant="outline" className="mt-5">{t("wal.useCta")}</ButtonLink>
          </motion.div>
        </div>
      </div>

      <h2 className="mt-14 text-[20px] font-semibold">{t("wal.history")}</h2>
      <div className="mt-5">
        {txs.length === 0 ? (
          <Empty title={t("wal.empty")} body={t("wal.emptyD")} icon={<WalletCards size={28} />} />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line">
            {txs.map((x) => {
              const Icon = KIND_ICON[x.kind] ?? SlidersHorizontal;
              const credit = x.amount > 0;
              return (
                <li key={x.id} className="flex items-center gap-4 px-5 py-4">
                  <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", credit ? "bg-lav text-violet" : "bg-mist text-ink")}>
                    <Icon size={18} strokeWidth={1.8} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{t(`wal.k.${x.kind}` as DictKey)}</span>
                    <span className="block truncate text-[13px] text-graphite">
                      {x.orderId ? (
                        <Link href={`/account/orders/${encodeURIComponent(x.orderId)}`} className="hover:text-violet">{t("wal.order").replace("{x}", x.orderId)}</Link>
                      ) : (
                        x.note || d(x.at)
                      )}
                      {(x.orderId || x.note) && <> · {d(x.at)}</>}
                    </span>
                  </span>
                  <span className={cx("num shrink-0 font-semibold", credit ? "text-violet" : "text-ink")} dir="ltr">
                    {credit ? "+" : "−"}{m(Math.abs(x.amount))}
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
