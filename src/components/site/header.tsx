"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { Menu, X, UserRound, Languages } from "lucide-react";
import { Logo } from "./logo";
import { ButtonLink } from "../ui/button";
import { useStore, useSessionUser } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import type { DictKey } from "@/lib/i18n";

const NAV: { href: string; key: DictKey }[] = [
  { href: "/services", key: "nav.services" },
  { href: "/pricing", key: "nav.pricing" },
  { href: "/work", key: "nav.work" },
  { href: "/about", key: "nav.about" },
  { href: "/contact", key: "nav.contact" },
];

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
          scrolled || open ? "bg-paper/85 backdrop-blur-xl border-b border-line" : "bg-paper border-b border-transparent",
        )}
      >
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
          {t("nav.skip")}
        </a>
        <div className="wrap flex h-[72px] items-center gap-6">
          <Link href="/" aria-label="NOVIX home" className="text-[22px]">
            <Logo />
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
              className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm text-graphite hover:text-ink hover:bg-ink/5 transition-colors"
              aria-label={locale === "en" ? "التبديل إلى العربية" : "Switch to English"}
            >
              <Languages size={16} strokeWidth={1.8} />
              <span className={locale === "en" ? "font-[family-name:var(--font-plex-ar)]" : ""}>{t("nav.lang")}</span>
            </button>
            <Link
              href={accountHref}
              className="hidden sm:inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm text-graphite hover:text-ink hover:bg-ink/5 transition-colors"
            >
              <UserRound size={16} strokeWidth={1.8} />
              {user ? (user.role === "admin" ? t("footer.admin") : t("nav.account")) : t("nav.signIn")}
            </Link>
            <span className="hidden sm:block">
              <ButtonLink href="/checkout" size="sm">
                {t("nav.start")}
              </ButtonLink>
            </span>
            <button
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-ink/5"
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
            className="fixed inset-x-0 top-[72px] bottom-0 z-40 bg-paper lg:hidden overflow-y-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <nav className="wrap flex flex-col pt-6 pb-10" aria-label="Mobile">
              {[{ href: "/", key: "nav.home" as DictKey }, ...NAV, { href: accountHref, key: (user ? "nav.account" : "nav.signIn") as DictKey }].map((n, i) => (
                <motion.div
                  key={n.href}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.03 * i, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Link href={n.href} className="display block border-b border-line py-5 text-[28px]">
                    {t(n.key)}
                  </Link>
                </motion.div>
              ))}
              <ButtonLink href="/checkout" size="lg" className="mt-8">
                {t("nav.start")}
              </ButtonLink>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
