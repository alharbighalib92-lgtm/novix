"use client";

import Link from "next/link";
import { Logo } from "./logo";
import { FreelanceMark } from "./freelance-mark";
import { AuthenticationMark } from "./authentication-mark";
import { Sequence } from "./object";
import { useT } from "@/lib/use-t";
import { useStore } from "@/lib/store";
import { AUTHENTICATION, FREELANCE_DOC } from "@/lib/business";

export function Footer() {
  const { t, p } = useT();
  const all = useStore((s) => s.services);
  const services = all.filter((x) => x.active).sort((a, b) => a.sort - b.sort);
  const year = 2026;
  return (
    <footer className="bg-ink text-paper mt-auto">
      <div className="wrap pt-14 pb-10 md:pt-20">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5 md:-mt-3">
            <Logo inverse className="text-[34px]" />
            <div className="mt-8 flex items-center gap-4">
              <FreelanceMark className="h-auto w-[92px] shrink-0" />
              <p className="border-s border-paper/15 ps-4 text-[13px] leading-snug text-paper/55">
                {t("footer.freelance")}
                <span className="num mt-0.5 block text-[16px] font-medium text-paper" dir="ltr">{FREELANCE_DOC}</span>
              </p>
            </div>
            <div className="mt-6 flex items-center gap-4">
              <span className="flex w-[92px] shrink-0 justify-center"><AuthenticationMark className="h-auto w-[50px]" /></span>
              <p className="border-s border-paper/15 ps-4 text-[13px] leading-snug text-paper/55">
                {t("footer.authentication")}
                <span className="num mt-0.5 block text-[16px] font-medium text-paper"><bdi dir="ltr">{AUTHENTICATION.number}</bdi></span>
                <a href={AUTHENTICATION.href} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block py-1 text-paper/80 underline underline-offset-4 transition-colors hover:text-paper">{t("footer.verify")}</a>
              </p>
            </div>
            <p className="mt-8 max-w-sm text-paper/60 leading-relaxed">{t("hero.lead")}</p>
            <p className="display mt-10 text-[clamp(28px,4vw,44px)] text-paper/90">{t("footer.tagline")}</p>
          </div>
          <FooterCol title={t("footer.services")} className="md:col-span-3">
            {services.map((s) => (
              <FooterLink key={s.id} href={`/services/${s.slug}`}>{p(s.name)}</FooterLink>
            ))}
          </FooterCol>
          <FooterCol title={t("footer.company")} className="md:col-span-2">
            <FooterLink href="/about">{t("nav.about")}</FooterLink>
            <FooterLink href="/work">{t("nav.work")}</FooterLink>
            <FooterLink href="/pricing">{t("nav.pricing")}</FooterLink>
            <FooterLink href="/contact">{t("nav.contact")}</FooterLink>
          </FooterCol>
          <FooterCol title={t("footer.account")} className="md:col-span-2">
            <FooterLink href="/account">{t("nav.account")}</FooterLink>
            <FooterLink href="/account/orders">{t("acc.orders")}</FooterLink>
            <FooterLink href="/checkout">{t("nav.start")}</FooterLink>
          </FooterCol>
        </div>
        <div data-turn className="mt-16 md:mt-24">
          <Sequence name="word" frames={24} size={[1600, 420]} mode="follow" span={[0, 0.66]} className="h-auto w-full" />
        </div>
        <div className="mt-10 flex flex-col gap-4 border-t border-paper/10 pt-8 text-sm text-paper/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} NOVIX Digital Solutions. {t("footer.rights")}</p>
          <div className="flex gap-6">
            <Link href="/terms" className="hover:text-paper">{t("footer.terms")}</Link>
            <Link href="/refund" className="hover:text-paper">{t("footer.refund")}</Link>
            <Link href="/privacy" className="hover:text-paper">{t("footer.privacy")}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h2 className="text-sm text-paper/55">{title}</h2>
      <ul className="mt-5 flex flex-col gap-3">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="text-[15px] text-paper/80 hover:text-paper transition-colors">
        {children}
      </Link>
    </li>
  );
}
