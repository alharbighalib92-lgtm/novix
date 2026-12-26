"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Bell, Blocks, LayoutGrid, Package, UserRound, LogOut, WalletCards } from "lucide-react";
import { useStore, useSessionUser } from "@/lib/store";
import { useLiveRefresh } from "@/lib/use-live";
import { useHydrated, useT } from "@/lib/use-t";
import { cx } from "@/lib/format";

export function Portal({ children }: { children: React.ReactNode }) {
  const { t } = useT();
  const hydrated = useHydrated();
  const user = useSessionUser();
  const notices = useStore((s) => s.notices);
  const signOut = useStore((s) => s.signOut);
  const router = useRouter();
  const path = usePathname();
  useLiveRefresh(30000, !!user);

  useEffect(() => {
    if (hydrated && !user) router.replace(`/account/login?next=${encodeURIComponent(path)}`);
  }, [hydrated, user, router, path]);

  if (!hydrated || !user) return <div className="wrap py-32 text-graphite">{t("common.loading")}</div>;

  const unread = notices.filter((n) => (n.userId === user.id || n.userId === null) && !n.readBy.includes(user.id)).length;
  const items = [
    { href: "/account", label: t("acc.overview"), icon: LayoutGrid, exact: true },
    { href: "/account/widgets", label: t("acc.widgets"), icon: Blocks },
    { href: "/account/orders", label: t("acc.orders"), icon: Package },
    { href: "/account/wallet", label: t("acc.wallet"), icon: WalletCards },
    { href: "/account/notifications", label: t("acc.notifications"), icon: Bell, count: unread },
    { href: "/account/profile", label: t("acc.profile"), icon: UserRound },
  ];

  return (
    <div className="wrap grid gap-10 pt-10 pb-24 max-md:overflow-x-clip md:pt-14 lg:grid-cols-12">
      <aside className="min-w-0 lg:col-span-3">
        <div className="lg:sticky lg:top-24">
          <p className="text-sm text-graphite">{t("acc.hello")},</p>
          <p className="mt-1 text-[20px] font-semibold">{user.name.split(" ")[0]}</p>
          <nav className="mt-6 -mx-5 flex gap-1 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:px-0" aria-label={t("nav.account")}>
            {items.map((it) => {
              const active = it.exact ? path === it.href : path.startsWith(it.href);
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-[15px] transition-colors",
                    active ? "bg-ink text-paper" : "text-graphite hover:bg-mist hover:text-ink",
                  )}
                >
                  <it.icon size={18} strokeWidth={1.7} />
                  {it.label}
                  {!!it.count && <span className="num ms-auto rounded-full bg-violet px-2 text-[12px] leading-5 text-paper">{it.count}</span>}
                </Link>
              );
            })}
            <button
              onClick={() => { signOut(); router.push("/"); }}
              className="flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-[15px] text-graphite hover:bg-mist hover:text-ink lg:mt-4"
            >
              <LogOut size={18} strokeWidth={1.7} className="flip-rtl" />
              {t("auth.signOut")}
            </button>
          </nav>
        </div>
      </aside>
      <div className="min-w-0 lg:col-span-9">{children}</div>
    </div>
  );
}
