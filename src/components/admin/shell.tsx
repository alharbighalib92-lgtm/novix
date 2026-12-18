"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarChart3, Bell, CreditCard, Inbox, Languages, LayoutGrid, LogOut, Package, RotateCcw, Tag, Users, ExternalLink } from "lucide-react";
import { Logo } from "../site/logo";
import { AuthForm } from "../account/auth-form";
import { Confirm } from "../ui/drawer";
import { useStore, useSessionUser } from "@/lib/store";
import { useHydrated, useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import type { AdminKey } from "@/lib/i18n-admin";

const NAV: { href: string; key: AdminKey; icon: React.ComponentType<{ size?: number; strokeWidth?: number }>; exact?: boolean }[] = [
  { href: "/admin", key: "overview", icon: BarChart3, exact: true },
  { href: "/admin/orders", key: "orders", icon: Package },
  { href: "/admin/services", key: "services", icon: LayoutGrid },
  { href: "/admin/customers", key: "customers", icon: Users },
  { href: "/admin/payments", key: "payments", icon: CreditCard },
  { href: "/admin/notifications", key: "notifications", icon: Bell },
  { href: "/admin/offers", key: "offers", icon: Tag },
  { href: "/admin/inquiries", key: "inquiries", icon: Inbox },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { a, t, locale } = useT();
  const hydrated = useHydrated();
  const user = useSessionUser();
  const path = usePathname();
  const signOut = useStore((s) => s.signOut);
  const setLocale = useStore((s) => s.setLocale);
  const reset = useStore((s) => s.resetDemo);
  const inquiries = useStore((s) => s.inquiries);
  const orders = useStore((s) => s.orders);
  const [confirm, setConfirm] = useState(false);

  if (!hydrated) return <div className="p-10 text-graphite">{t("common.loading")}</div>;

  if (!user || user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist p-5">
        <div className="w-full max-w-md rounded-[var(--radius-card)] bg-paper p-8 md:p-10">
          <Logo className="text-[24px]" />
          <h1 className="mt-8 text-[24px] font-semibold">{a("noAccess")}</h1>
          <p className="mt-1 mb-7 text-graphite">{a("noAccessD")}</p>
          <AuthForm adminDemo />
        </div>
      </div>
    );
  }

  const counts: Partial<Record<AdminKey, number>> = {
    orders: orders.filter((o) => o.stage === "received" && o.status === "active").length,
    inquiries: inquiries.filter((i) => !i.handled).length,
  };

  return (
    <div className="min-h-screen bg-mist lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="bg-ink text-paper lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 lg:py-7">
          <Link href="/admin" className="text-[21px]"><Logo inverse /></Link>
          <span className="rounded-md bg-paper/10 px-2 py-0.5 text-[11.5px] text-paper/70">{a("title")}</span>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3" aria-label={a("title")}>
          {NAV.map((n) => {
            const on = n.exact ? path === n.href : path.startsWith(n.href);
            const c = counts[n.key];
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={on ? "page" : undefined}
                className={cx("flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14.5px] transition-colors", on ? "bg-paper text-ink" : "text-paper/65 hover:bg-paper/8 hover:text-paper")}
              >
                <n.icon size={18} strokeWidth={1.7} />
                {a(n.key)}
                {!!c && <span className={cx("num ms-auto rounded-full px-2 text-[12px] leading-5", on ? "bg-violet text-paper" : "bg-violet text-paper")}>{c}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="hidden flex-col gap-1 border-t border-paper/10 px-3 py-4 lg:flex">
          <button onClick={() => setLocale(locale === "en" ? "ar" : "en")} className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] text-paper/65 hover:bg-paper/8 hover:text-paper">
            <Languages size={17} /> {t("nav.lang")}
          </button>
          <Link href="/" className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] text-paper/65 hover:bg-paper/8 hover:text-paper">
            <ExternalLink size={17} /> {a("viewSite")}
          </Link>
          <button onClick={() => setConfirm(true)} className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] text-paper/65 hover:bg-paper/8 hover:text-paper">
            <RotateCcw size={17} /> {a("reset")}
          </button>
          <button onClick={signOut} className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] text-paper/65 hover:bg-paper/8 hover:text-paper">
            <LogOut size={17} className="flip-rtl" /> {t("auth.signOut")}
          </button>
        </div>
      </aside>
      <main className="min-w-0 px-5 py-8 md:px-10 md:py-10">{children}</main>
      <Confirm open={confirm} title={a("reset")} body={a("resetConfirm")} confirm={a("resetBtn")} cancel={a("keep")} onConfirm={reset} onClose={() => setConfirm(false)} />
    </div>
  );
}

export function AdminHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <h1 className="display text-[clamp(28px,3.4vw,40px)] font-semibold">{title}</h1>
      {children}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cx("rounded-[22px] bg-paper p-6", className)}>
      {(title || action) && (
        <div className="mb-5 flex items-center justify-between gap-4">
          {title && <h2 className="text-[16px] font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
