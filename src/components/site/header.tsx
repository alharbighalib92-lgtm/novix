"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { Menu, X, UserRound, Languages, House, Layers, BadgePercent, LayoutGrid, Sparkles, MessageCircle, Phone, Mail, ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import { Logo } from "./logo";
import { ArrowIcon } from "./arrow";
import { ButtonLink } from "../ui/button";
import { useStore, useSessionUser } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import type { DictKey } from "@/lib/i18n";

const NAV: { href: string; key: DictKey; icon: LucideIcon; d: DictKey }[] = [
  { href: "/services", key: "nav.services", icon: Layers, d: "nav.d.services" },
  { href: "/pricing", key: "nav.pricing", icon: BadgePercent, d: "nav.d.pricing" },
  { href: "/work", key: "nav.work", icon: LayoutGrid, d: "nav.d.work" },
  { href: "/about", key: "nav.about", icon: Sparkles, d: "nav.d.about" },
  { href: "/contact", key: "nav.contact", icon: MessageCircle, d: "nav.d.contact" },
];
const MOBILE_NAV = [{ href: "/", key: "nav.home" as DictKey, icon: House, d: "nav.d.home" as DictKey }, ...NAV];
const EASE = [0.16, 1, 0.3, 1] as const;

export function Header() {
  const { t, locale } = useT();
  const setLocale = useStore((s) => s.setLocale);
  const user = useSessionUser();
  const path = usePathname();
  // The menu belongs to the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const setOpen = (fn: (v: boolean) => boolean) => setOpenOn(fn(open) ? path : null);
  const [scrolled, setScrolled] = useState(false);

  const [hidden, setHidden] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 8);
    setHidden(y > 240 && y > prev + 2);
    if (y < prev - 2) setHidden(false);
  });
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const toggleLang = () => setLocale(locale === "en" ? "ar" : "en");
  const accountHref = user ? (user.role === "admin" ? "/admin" : "/account") : "/account/login";

  return (
    <>
      <motion.header
        animate={{ y: hidden && !open ? "-100%" : "0%" }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        onFocusCapture={() => setHidden(false)}
        className={cx(
          "sticky top-0 z-50 transition-[background-color,border-color] duration-300",
          open
            ? "bg-ink border-b border-paper/10 text-paper lg:bg-paper/85 lg:text-ink lg:border-line lg:backdrop-blur-xl"
            : scrolled
              ? "bg-paper/85 backdrop-blur-xl border-b border-line"
              : "bg-paper border-b border-transparent",
        )}
      >
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
          {t("nav.skip")}
        </a>
        <div className="wrap flex h-[72px] items-center gap-6">
          <Link href="/" aria-label="NOVIX home" className="text-[22px]">
            <span className="lg:hidden"><Logo inverse={open} /></span>
            <span className="hidden lg:inline"><Logo /></span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1 ms-6" aria-label="Main">
            {NAV.map((n) => {
              const active = path === n.href || path.startsWith(n.href + "/");
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "relative rounded-full px-3.5 py-2 text-[14.5px] transition-colors",
                    active ? "text-ink" : "text-graphite hover:text-ink",
                  )}
                >
                  {t(n.key)}
                  {active && (
                    <motion.span layoutId="nav-dot" className="absolute left-1/2 -bottom-0.5 h-1 w-1 -translate-x-1/2 rounded-full bg-violet" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="ms-auto flex items-center gap-2">
            <button
              onClick={toggleLang}
              className={cx(open && "max-lg:hidden", "inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm text-graphite hover:text-ink hover:bg-ink/5 transition-colors")}
              aria-label={locale === "en" ? "التبديل إلى العربية" : "Switch to English"}
            >
              <Languages size={16} strokeWidth={1.8} />
              <span className={locale === "en" ? "font-[family-name:var(--font-plex-ar)]" : ""}>{t("nav.lang")}</span>
            </button>
            <Link
              href={accountHref}
              className={cx(open && "max-lg:!hidden", "hidden sm:inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm text-graphite hover:text-ink hover:bg-ink/5 transition-colors")}
            >
              <UserRound size={16} strokeWidth={1.8} />
              {user ? (user.role === "admin" ? t("footer.admin") : t("nav.account")) : t("nav.signIn")}
            </Link>
            <span className={cx("hidden sm:block", open && "max-lg:!hidden")}>
              <ButtonLink href="/checkout" size="sm">
                {t("nav.start")}
              </ButtonLink>
            </span>
            <button
              className={cx(
                "lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors",
                open ? "bg-paper/10 text-paper hover:bg-paper/20" : "hover:bg-ink/5",
              )}
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? t("nav.close") : t("nav.menu")}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-nav"
            className="fixed inset-x-0 top-[72px] bottom-0 z-40 overflow-y-auto overscroll-contain bg-ink text-paper lg:hidden"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)", transition: { duration: 0.3, ease: EASE } }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            {/* violet glow + fine grid, purely decorative */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute -top-40 end-[-30%] h-[420px] w-[420px] rounded-full bg-violet/35 blur-[110px]" />
              <div className="absolute bottom-[-180px] start-[-20%] h-[360px] w-[360px] rounded-full bg-violet-deep/30 blur-[120px]" />
              <div className="absolute inset-0 opacity-[0.035] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_65%)]" />
            </div>

            <div className="wrap relative flex min-h-full flex-col pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <nav aria-label="Mobile" className="flex flex-col gap-1">
                {MOBILE_NAV.map((n, i) => {
                  const active = n.href === "/" ? path === "/" : path === n.href || path.startsWith(n.href + "/");
                  const Icon = n.icon;
                  return (
                    <motion.div
                      key={n.href}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.12 + 0.04 * i, duration: 0.45, ease: EASE }}
                    >
                      <Link
                        href={n.href}
                        aria-current={active ? "page" : undefined}
                        className={cx(
                          "group flex items-center gap-3.5 rounded-2xl px-2.5 py-2 transition-colors",
                          active ? "bg-paper/[0.08] ring-1 ring-paper/10" : "active:bg-paper/[0.06] hover:bg-paper/[0.04]",
                        )}
                      >
                        <span
                          className={cx(
                            "grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-colors",
                            active ? "bg-violet text-paper shadow-[0_8px_24px_-8px_rgba(107,44,245,.9)]" : "bg-paper/[0.07] text-paper/80 ring-1 ring-inset ring-paper/10",
                          )}
                        >
                          <Icon size={18} strokeWidth={1.7} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[16.5px] font-medium leading-tight">{t(n.key)}</span>
                          <span className="mt-0.5 block truncate text-[12.5px] text-paper/45">{t(n.d)}</span>
                        </span>
                        {locale === "ar" ? (
                          <ChevronLeft size={18} className="shrink-0 text-paper/30 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
                        ) : (
                          <ChevronRight size={18} className="shrink-0 text-paper/30 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        )}
                      </Link>
                    </motion.div>
                  );
                })}
              </nav>

              <motion.div
                className="mt-auto pt-5"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.45, ease: EASE }}
              >
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href={accountHref}
                    className="flex items-center gap-2.5 rounded-2xl bg-paper/[0.07] px-3 py-2.5 ring-1 ring-inset ring-paper/10 transition-colors hover:bg-paper/[0.1]"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-paper text-[13px] font-semibold text-ink">
                      {user ? user.name.trim().charAt(0).toUpperCase() : <UserRound size={15} strokeWidth={2} />}
                    </span>
                    <span className="min-w-0 text-[14px] leading-tight">
                      <span className="block truncate font-medium">{user ? user.name.split(" ")[0] : t("nav.signIn")}</span>
                      <span className="block truncate text-[12px] text-paper/50">
                        {user ? (user.role === "admin" ? t("footer.admin") : t("nav.account")) : t("nav.d.account")}
                      </span>
                    </span>
                  </Link>
                  <div role="group" aria-label="Language" className="flex rounded-2xl bg-paper/[0.07] p-1 ring-1 ring-inset ring-paper/10">
                    {(["ar", "en"] as const).map((l) => (
                      <button
                        key={l}
                        onClick={() => setLocale(l)}
                        aria-pressed={locale === l}
                        className={cx(
                          "flex-1 rounded-xl text-[14px] font-medium transition-colors",
                          locale === l ? "bg-paper text-ink" : "text-paper/60 hover:text-paper",
                          l === "ar" && "font-[family-name:var(--font-plex-ar)]",
                        )}
                      >
                        {l === "ar" ? "عربي" : "EN"}
                      </button>
                    ))}
                  </div>
                </div>

                <ButtonLink href="/checkout" variant="accent" size="lg" className="mt-2.5 h-[52px] w-full shadow-[0_16px_40px_-12px_rgba(107,44,245,.8)]">
                  {t("nav.start")}
                  <ArrowIcon size={18} />
                </ButtonLink>

                <div className="mt-4 flex items-center justify-center gap-4 text-[12.5px] text-paper/50">
                  <a href="tel:+966535119090" className="inline-flex items-center gap-1.5 hover:text-paper" dir="ltr">
                    <Phone size={14} strokeWidth={1.8} /> 053 511 9090
                  </a>
                  <span className="h-3 w-px bg-paper/20" aria-hidden="true" />
                  <a href="mailto:novix.sa@gmail.com" className="inline-flex items-center gap-1.5 hover:text-paper" dir="ltr">
                    <Mail size={14} strokeWidth={1.8} /> novix.sa@gmail.com
                  </a>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
