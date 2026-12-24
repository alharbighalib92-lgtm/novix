"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BarChart3, Bell, Blocks, Clapperboard, WalletCards, CreditCard, Inbox, Languages, LayoutGrid, LogOut, MessagesSquare, Package, Settings, Tag, Users, ExternalLink } from "lucide-react";
import { Logo, Mark } from "../site/logo";
import { AuthForm } from "../account/auth-form";
import { PinForm } from "./pin-form";
import { unreadCount } from "@/lib/chat";
import { needsTeam, newRating } from "@/lib/site-bot";
import { useLiveRefresh } from "@/lib/use-live";
import { Glass } from "./glass";
import { useStore, useSessionUser } from "@/lib/store";
import { useHydrated, useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import type { AdminKey } from "@/lib/i18n-admin";

type Icon = React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;

const NAV: { href: string; key: AdminKey; icon: Icon; exact?: boolean }[] = [
  { href: "/admin9090", key: "overview", icon: BarChart3, exact: true },
  { href: "/admin9090/widgets", key: "widgets", icon: Blocks },
  { href: "/admin9090/orders", key: "orders", icon: Package },
  { href: "/admin9090/chats", key: "chats", icon: MessagesSquare },
  { href: "/admin9090/services", key: "services", icon: LayoutGrid },
  { href: "/admin9090/customers", key: "customers", icon: Users },
  { href: "/admin9090/payments", key: "payments", icon: CreditCard },
  { href: "/admin9090/wallets", key: "wallets", icon: WalletCards },
  { href: "/admin9090/shorts", key: "shorts", icon: Clapperboard },
  { href: "/admin9090/notifications", key: "notifications", icon: Bell },
  { href: "/admin9090/offers", key: "offers", icon: Tag },
  { href: "/admin9090/inquiries", key: "inquiries", icon: Inbox },
  { href: "/admin9090/settings", key: "settings", icon: Settings },
];

const INTRO_KEY = "novix-admin-intro";
type Phase = "center" | "corner" | "reveal" | "done";

function wantsIntro() {
  try {
    return !sessionStorage.getItem(INTRO_KEY) && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { a, t } = useT();
  const hydrated = useHydrated();
  const user = useSessionUser();

  if (!hydrated) return <div className="admin-bg min-h-screen p-10 text-graphite">{t("common.loading")}</div>;

  if (!user || user.role !== "admin") {
    const pin = !!user?.pinPending;
    return (
      <div className="admin-bg flex min-h-screen items-center justify-center p-5">
        <div className="glass w-full max-w-md rounded-[28px] p-8 md:p-10">
          <Logo className="text-[24px]" />
          <h1 className="mt-8 text-[24px] font-semibold">{pin ? a("pinTitle") : a("noAccess")}</h1>
          <p className="mt-1 mb-7 text-graphite">{pin ? a("pinLead") : a("noAccessD")}</p>
          {pin ? <PinForm /> : <AuthForm signInOnly />}
        </div>
      </div>
    );
  }

  return <Workspace>{children}</Workspace>;
}

/** Signed-in admin workspace: intro reveal, floating rail (desktop) / dock (mobile), content. */
function Workspace({ children }: { children: React.ReactNode }) {
  const { a, t, locale, dir } = useT();
  const path = usePathname();
  const signOut = useStore((s) => s.signOut);
  const setLocale = useStore((s) => s.setLocale);
  const inquiries = useStore((s) => s.inquiries);
  const orders = useStore((s) => s.orders);
  const chats = useStore((s) => s.chats);
  useLiveRefresh(20000);
  const [phase, setPhase] = useState<Phase>(() => (wantsIntro() ? "center" : "done"));
  const [geo] = useState(() => ({ w: window.innerWidth, h: window.innerHeight, lg: window.innerWidth >= 1024 }));

  useEffect(() => {
    if (phase === "done") return;
    const next: Record<Exclude<Phase, "done">, [Phase, number]> = { center: ["corner", 950], corner: ["reveal", 650], reveal: ["done", 1150] };
    const [to, ms] = next[phase];
    const id = window.setTimeout(() => {
      if (to === "done") sessionStorage.setItem(INTRO_KEY, "1");
      setPhase(to);
    }, ms);
    return () => window.clearTimeout(id);
  }, [phase]);

  const counts: Partial<Record<AdminKey, number>> = {
    orders: orders.filter((o) => (o.stage === "received" && o.status === "active") || unreadCount(o, "team") > 0).length,
    inquiries: inquiries.filter((i) => !i.handled).length,
    chats: chats.filter((c) => needsTeam(c) || newRating(c)).length,
  };

  // Reveal grows from where the logo sits: the rail on desktop, the top bar on mobile.
  const ox0 = geo.lg ? 54 : 33;
  const ox = dir === "rtl" ? geo.w - ox0 : ox0;
  const oy = geo.lg ? 54 : 33;
  const R = Math.hypot(geo.w, geo.h) + 40;

  const utilities: { key: string; label: string; icon: Icon; onClick?: () => void; href?: string }[] = [
    { key: "lang", label: t("nav.lang"), icon: Languages, onClick: () => setLocale(locale === "en" ? "ar" : "en") },
    { key: "site", label: a("viewSite"), icon: ExternalLink, href: "/" },
    { key: "out", label: t("auth.signOut"), icon: LogOut, onClick: signOut },
  ];

  const shell = (
    <>
      {/* Desktop: floating rail */}
      <aside className="fixed inset-y-4 start-4 z-40 hidden w-[76px] flex-col items-center rounded-[30px] bg-ink py-[25px] text-paper shadow-[0_30px_60px_-30px_rgba(40,16,110,.6)] lg:flex">
        <Link href="/admin9090" className="grid h-[26px] w-[26px] place-items-center rounded-md text-paper">
          <Mark className="h-[26px] w-[26px]" />
          <span className="sr-only">NOVIX {a("title")}</span>
        </Link>
        <nav aria-label={a("title")} className="mt-9 flex flex-col items-center gap-2 [@media(max-height:940px)]:mt-5 [@media(max-height:940px)]:gap-1 [@media(max-height:850px)]:!mt-4">
          {NAV.map((n) => (
            <RailItem key={n.href} href={n.href} label={a(n.key)} icon={n.icon} count={counts[n.key]} on={n.exact ? path === n.href : path.startsWith(n.href)} group="rail" />
          ))}
        </nav>
        <div className="mt-auto flex flex-col items-center gap-1.5 border-t border-paper/10 pt-4">
          {utilities.map((u) => (
            <RailItem key={u.key} label={u.label} icon={u.icon} href={u.href} onClick={u.onClick} small group="rail" />
          ))}
        </div>
      </aside>

      {/* Mobile: top bar + bottom dock */}
      <div className="flex items-center justify-between px-5 pt-5 lg:hidden">
        <Link href="/admin9090" className="flex items-center gap-2.5 text-ink">
          <Mark className="h-[26px] w-[26px]" />
          <span className="rounded-full bg-paper/80 px-2.5 py-0.5 text-[12px] text-graphite ring-1 ring-line">{a("title")}</span>
        </Link>
        <button onClick={() => setLocale(locale === "en" ? "ar" : "en")} className="flex h-10 items-center gap-2 rounded-full bg-paper/80 px-3.5 text-[13px] ring-1 ring-line">
          <Languages size={15} /> {t("nav.lang")}
        </button>
      </div>
      <nav aria-label={a("title")} className="fixed inset-x-3 bottom-3 z-40 flex gap-1 overflow-x-auto rounded-full bg-ink p-1.5 text-paper shadow-[0_20px_40px_-20px_rgba(40,16,110,.7)] lg:hidden">
        {NAV.map((n) => (
          <RailItem key={n.href} href={n.href} label={a(n.key)} icon={n.icon} count={counts[n.key]} on={n.exact ? path === n.href : path.startsWith(n.href)} group="dock" />
        ))}
        <span className="mx-1 w-px shrink-0 self-stretch bg-paper/15" aria-hidden="true" />
        {utilities.slice(1).map((u) => (
          <RailItem key={u.key} label={u.label} icon={u.icon} href={u.href} onClick={u.onClick} small group="dock" />
        ))}
      </nav>

      <main id="main" className="min-w-0 px-4 pt-5 pb-28 md:px-8 lg:ps-[124px] lg:pe-8 lg:pt-8 lg:pb-12">{children}</main>
    </>
  );

  return (
    <div className="admin-bg min-h-screen">
      {phase !== "done" && <Intro phase={phase} label={a("intro")} />}
      <motion.div
        className={cx("min-h-screen", phase !== "done" && "admin-bg relative z-[71]")}
        initial={phase === "done" ? false : { clipPath: `circle(0px at ${ox}px ${oy}px)` }}
        animate={
          phase === "done"
            ? undefined
            : phase === "reveal"
              ? { clipPath: `circle(${R}px at ${ox}px ${oy}px)`, transitionEnd: { clipPath: "none" } }
              : { clipPath: `circle(0px at ${ox}px ${oy}px)` }
        }
        transition={{ duration: 1.1, ease: [0.7, 0, 0.2, 1] }}
      >
        {(phase === "reveal" || phase === "done") && shell}
      </motion.div>
    </div>
  );
}

function Intro({ phase, label }: { phase: Phase; label: string }) {
  return (
    <div className="fixed inset-0 z-[70] overflow-hidden bg-ink text-paper" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(45%_45%_at_50%_50%,rgba(107,44,245,.28),transparent_70%)]" />
      {phase === "center" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-5">
          <motion.div layoutId="intro-mark" initial={{ opacity: 0, scale: 0.6, rotate: -45 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} className="h-16 w-16">
            <Mark className="h-full w-full" />
          </motion.div>
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.5 }} className="text-[13px] tracking-wide text-paper/70">
            NOVIX · {label}
          </motion.p>
        </div>
      ) : (
        <div className="absolute top-5 start-5 h-[26px] w-[26px] lg:top-[41px] lg:start-[41px]">
          <motion.div layoutId="intro-mark" transition={{ duration: 0.6, ease: [0.7, 0, 0.2, 1] }} className="h-full w-full">
            <Mark className="h-full w-full" />
          </motion.div>
          {phase === "reveal" && <span className="absolute inset-0 animate-ping rounded-full bg-violet/40" />}
        </div>
      )}
    </div>
  );
}

function RailItem({ href, onClick, label, icon: I, count, on = false, small = false, group }: { href?: string; onClick?: () => void; label: string; icon: Icon; count?: number; on?: boolean; small?: boolean; group: "rail" | "dock" }) {
  const rail = group === "rail";
  const body = (
    <>
      <AnimatePresence>
        {on && (
          <motion.span
            layoutId={`${group}-active`}
            className="absolute inset-0 rounded-full bg-[#dcceff] shadow-[0_0_0_4px_rgba(107,44,245,.28),0_0_26px_rgba(139,92,246,.75)]"
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          />
        )}
      </AnimatePresence>
      {on && rail && <motion.span layoutId="rail-nub" className="absolute -end-[19px] h-5 w-1.5 rounded-full bg-[#dcceff]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
      <I size={small ? 17 : 19} strokeWidth={1.7} className={cx("relative z-10 transition-colors", on ? "text-ink" : "", I === LogOut ? "flip-rtl" : "")} />
      {!!count && (
        <span className="num absolute -top-1 -end-1 z-20 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-violet px-1 text-[10.5px] font-medium text-paper ring-2 ring-ink">{count}</span>
      )}
      {rail ? (
        <span className="pointer-events-none absolute start-full z-30 ms-5 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[12.5px] text-paper opacity-0 shadow-lg ring-1 ring-paper/10 transition duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
          {label}
        </span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </>
  );
  const cls = cx(
    "group relative grid shrink-0 place-items-center rounded-full transition-colors",
    small ? "h-10 w-10" : "h-11 w-11",
    // More items than a laptop screen has room for at full size
    rail && (small ? "[@media(max-height:940px)]:h-8" : "[@media(max-height:940px)]:h-10 [@media(max-height:850px)]:!h-8"),
    on ? "text-ink" : "text-paper/60 hover:bg-paper/8 hover:text-paper",
  );
  if (href) {
    return (
      <Link href={href} aria-current={on ? "page" : undefined} className={cls}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

export function AdminHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display text-[clamp(28px,3.4vw,40px)] font-semibold">{title}</h1>
        {sub && <p className="mt-1.5 text-[14.5px] text-graphite">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <Glass standalone lift={false} className={cx("p-6", className)}>
      {(title || action) && (
        <div className="mb-5 flex items-center justify-between gap-4">
          {title && <h2 className="text-[16px] font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </Glass>
  );
}
