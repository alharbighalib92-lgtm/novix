"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { Menu, X, UserRound, Languages } from "lucide-react";
import { Logo } from "./logo";
import { ArrowIcon } from "./arrow";
import { CartButton } from "./cart";
import { StoreIcons } from "../three";
import { minPrice } from "./service-card";
import { ButtonLink } from "../ui/button";
import { useStore, useSessionUser } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import type { DictKey } from "@/lib/i18n";

const NAV: { href: string; key: DictKey }[] = [
  { href: "/services", key: "nav.services" },
  { href: "/pricing", key: "nav.pricing" },
  { href: "/work", key: "nav.work" },
  { href: "/shorts", key: "nav.shorts" },
  { href: "/about", key: "nav.about" },
  { href: "/contact", key: "nav.contact" },
];
const MOBILE_NAV = [{ href: "/", key: "nav.home" as DictKey }, ...NAV];
const EASE = [0.16, 1, 0.3, 1] as const;
const PLATFORM_NAME = { salla: { en: "Salla", ar: "سلة" }, zid: { en: "Zid", ar: "زد" }, shopify: { en: "Shopify", ar: "شوبيفاي" } } as const;

export function Header() {
  const { t, m, locale } = useT();
  const stores = useStore((s) => s.services).filter((x) => x.active && x.platform).sort((a, b) => a.sort - b.sort);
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
  const accountHref = user ? "/account" : "/account/login";

  return (
    <>
      <motion.header
        animate={{ y: hidden && !open ? "-100%" : "0%" }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        onFocusCapture={() => setHidden(false)}
        className={cx(
          "sticky top-0 z-50 transition-[background-color,border-color] duration-300",
          open ? "bg-paper border-b border-line" : scrolled ? "bg-paper/85 backdrop-blur-xl border-b border-line" : "bg-paper border-b border-transparent",
        )}
      >
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
          {t("nav.skip")}
        </a>
        <div className="wrap flex h-[72px] items-center gap-3 sm:gap-6">
          <Link href="/" aria-label="NOVIX home" className="text-[22px]">
            <Logo />
          </Link>

          <nav className="hidden lg:flex items-center gap-1 xl:ms-6" aria-label="Main">
            {NAV.map((n) => {
              const active = path === n.href || path.startsWith(n.href + "/");
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "relative rounded-full px-1.5 py-2 text-[14.5px] whitespace-nowrap transition-colors xl:px-3.5",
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

          <div className="ms-auto flex items-center sm:gap-2 lg:max-xl:gap-1">
            <button
              onClick={toggleLang}
              className={cx("inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 sm:px-3 text-sm text-graphite hover:text-ink hover:bg-ink/5 transition-colors")}
              aria-label={locale === "en" ? "التبديل إلى العربية" : "Switch to English"}
            >
              <Languages size={16} strokeWidth={1.8} />
              <span className={cx("max-[359px]:hidden", locale === "en" && "font-[family-name:var(--font-plex-ar)]")}>{t("nav.lang")}</span>
            </button>
            <CartButton />
            <Link
              href={accountHref}
              aria-label={user ? t("nav.account") : t("nav.signIn")}
              className={cx(open && "max-lg:!hidden", "inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-full text-sm whitespace-nowrap text-ink hover:bg-ink/5 transition-colors sm:px-3 sm:text-graphite sm:hover:text-ink")}
            >
              <UserRound strokeWidth={1.8} className="h-5 w-5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">{user ? t("nav.account") : t("nav.signIn")}</span>
            </Link>
            <span className={cx("hidden sm:block", open && "max-lg:!hidden")}>
              <ButtonLink href="/checkout" size="sm">
                {t("nav.start")}
              </ButtonLink>
            </span>
            <button
              className={cx(
                "lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors",
                open ? "bg-ink text-paper" : "hover:bg-ink/5",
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
            className="fixed inset-x-0 top-[72px] bottom-0 z-40 overflow-y-auto overscroll-contain bg-paper lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ duration: 0.2 }}
          >
            <div className="wrap flex min-h-full flex-col pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <nav aria-label="Mobile">
                <ul>
                  {MOBILE_NAV.map((n, i) => {
                    const active = n.href === "/" ? path === "/" : path === n.href || path.startsWith(n.href + "/");
                    return (
                      <motion.li
                        key={n.href}
                        initial={{ opacity: 0, x: locale === "ar" ? 16 : -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.03 * i, duration: 0.4, ease: EASE }}
                      >
                        <Link
                          href={n.href}
                          aria-current={active ? "page" : undefined}
                          className={cx(
                            "display flex items-center gap-3 py-[8px] text-[24px] leading-none tracking-[-0.02em] transition-colors",
                            active ? "text-violet" : "text-ink active:text-violet",
                          )}
                        >
                          {active && (
                            <svg viewBox="0 0 24 24" className="h-[0.55em] w-[0.55em] shrink-0" aria-hidden="true">
                              <path d="M21 3 L3 21" stroke="currentColor" strokeWidth="5" strokeLinecap="square" />
                            </svg>
                          )}
                          {t(n.key)}
                        </Link>
                      </motion.li>
                    );
                  })}
                </ul>
              </nav>

              {stores.length > 0 && (
                <section className="mt-5 border-t border-line pt-4" aria-labelledby="mnav-stores">
                  <h2 id="mnav-stores" className="text-[13px] text-graphite">{t("nav.stores")}</h2>
                  <div className="relative mt-3">
                    <div className="grid grid-cols-3 gap-2">
                      {stores.map((s) => (
                        <Link
                          key={s.id}
                          href={`/services/${s.slug}`}
                          className="rounded-2xl border border-line p-1.5 transition-colors active:border-ink hover:border-ink"
                        >
                          <span aria-hidden="true" className="block h-[74px] rounded-xl bg-[radial-gradient(120%_90%_at_50%_100%,#ece5ff,#f8f7fb_70%)]" />
                          <span className="block px-1.5 pt-2 text-[14px] font-medium leading-tight">{PLATFORM_NAME[s.platform!][locale]}</span>
                          <span className="num block px-1.5 pb-1 pt-0.5 text-[12px] text-graphite">{t("prod.from").replace("{p}", m(minPrice(s)))}</span>
                        </Link>
                      ))}
                    </div>
                    <StoreIcons
                      platforms={(locale === "ar" ? [...stores].reverse() : stores).map((s) => s.platform!)}
                      className="pointer-events-none !absolute inset-x-0 top-[7px] h-[74px]"
                    />
                  </div>
                </section>
              )}

              <div className="mt-auto pt-5">
                <ButtonLink href="/checkout" size="lg" className="w-full">
                  {t("nav.start")}
                  <ArrowIcon size={18} />
                </ButtonLink>
                <div className="mt-3 flex items-center justify-between px-1 text-[14px]">
                  <Link href={accountHref} className="inline-flex items-center gap-2 text-ink">
                    <UserRound size={16} strokeWidth={1.8} />
                    {user ? t("nav.account") : t("nav.signIn")}
                  </Link>
                  <a href="tel:+966535119090" className="num text-graphite" dir="ltr">053 511 9090</a>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
