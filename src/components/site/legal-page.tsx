"use client";

import Link from "next/link";
import { useT } from "@/lib/use-t";
import { ButtonLink } from "@/components/ui/button";
import { LEGAL_ORDER, LEGAL_UPDATED, legal, type LegalSlug } from "@/lib/legal";
import { cx } from "@/lib/format";

export function LegalPage({ slug }: { slug: LegalSlug }) {
  const { t, d, locale } = useT();
  const doc = legal[slug][locale];

  return (
    <>
      <section className="wrap pt-16 pb-12 md:pt-24">
        <nav aria-label={t("legal.nav")} className="flex flex-wrap gap-2">
          {LEGAL_ORDER.map((s) => (
            <Link
              key={s}
              href={`/${s}`}
              aria-current={s === slug ? "page" : undefined}
              className={cx(
                "rounded-full border px-4 py-2 text-sm transition-colors",
                s === slug ? "border-ink bg-ink text-paper" : "border-line text-graphite hover:border-ink/40 hover:text-ink",
              )}
            >
              {legal[s][locale].title}
            </Link>
          ))}
        </nav>
        <h1 className="display mt-10 text-[clamp(40px,5.6vw,80px)] font-semibold">{doc.title}</h1>
        <p className="mt-6 max-w-2xl text-xl leading-snug font-medium">{doc.lead}</p>
        <p className="mt-6 text-sm text-graphite">
          {t("legal.updated")} <time dateTime={LEGAL_UPDATED} className="num">{d(LEGAL_UPDATED)}</time>
        </p>
      </section>

      <section className="border-t border-line">
        <div className="wrap grid gap-12 py-16 lg:grid-cols-12">
          <aside className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-28">
              <h2 className="text-sm text-graphite">{t("legal.contents")}</h2>
              <ol className="mt-4 space-y-2.5 text-[15px]">
                {doc.sections.map((s, i) => (
                  <li key={s.h}>
                    <a href={`#s${i + 1}`} className="flex gap-3 text-ink/70 hover:text-violet">
                      <span className="num w-5 shrink-0 text-graphite">{i + 1}</span>
                      {s.h}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </aside>

          <article className="lg:col-span-8">
            {doc.sections.map((s, i) => (
              <section key={s.h} id={`s${i + 1}`} className="scroll-mt-28 border-b border-line py-10 first:pt-0 last:border-0">
                <h2 className="flex gap-4 text-[24px] font-semibold">
                  <span className="num text-violet">{i + 1}</span>
                  {s.h}
                </h2>
                <div className="mt-4 max-w-[68ch] space-y-4 text-[17px] leading-[1.8] text-ink/80">
                  {s.p.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              </section>
            ))}

            <div className="mt-12 rounded-[var(--radius-card)] bg-mist p-8">
              <p className="text-[19px] font-semibold">{t("legal.q")}</p>
              <p className="mt-2 text-graphite">{t("legal.qd")}</p>
              <ButtonLink href="/contact" className="mt-6" variant="outline">{t("nav.contact")}</ButtonLink>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
