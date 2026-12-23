"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { DEMOS } from "@/lib/demos";
import type { DesignRow } from "@/lib/uiux";
import type { DictKey } from "@/lib/i18n";
import { useT } from "@/lib/use-t";

/** Everything we design, with a working model beside the ones that have it. */
export function DesignServices({ slug, title, rows }: { slug: string; title: DictKey; rows: DesignRow[] }) {
  const { t, p } = useT();
  return (
    <section className="wrap pb-24" aria-labelledby="ux-s">
      <h2 id="ux-s" className="display text-[clamp(30px,3.6vw,48px)] font-semibold">{t(title)}</h2>
      <ul className="mt-8 grid border-t-2 border-ink sm:grid-cols-2 sm:gap-x-12">
        {rows.map((s) => {
          const demo = DEMOS.find((d) => d.id === s.demo);
          return (
            <li key={s.name} className="flex items-center gap-4 border-b border-line py-5">
              <div className="min-w-0 flex-1">
                <h3 className="text-[19px] font-semibold"><bdi>{s.name}</bdi></h3>
                <p className="mt-1 text-[16px] leading-relaxed text-graphite">{p(s.text)}</p>
              </div>
              {demo && (
                <Link href={`/demo/${slug}?m=${demo.id}`} aria-label={`${t("ux.try")}: ${p(demo.name)}`} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-lav px-5 text-[14.5px] font-medium text-violet transition-colors hover:bg-violet hover:text-paper">
                  <Play size={13} fill="currentColor" /> {t("ux.try")}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** What the prices cover, and why NOVIX. */
export function DesignWhy({ why, notes }: { why: DictKey; notes: DictKey[] }) {
  const { t } = useT();
  return (
    <section className="wrap pb-24" aria-labelledby="ux-w">
      <div className="grid gap-8 rounded-[36px] bg-lav p-7 md:p-12 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
        <div>
          <h2 id="ux-w" className="display text-[clamp(28px,3.2vw,44px)] font-semibold">{t("ux.why")}</h2>
          <p className="mt-4 max-w-xl whitespace-pre-line text-[18px] leading-relaxed">{t(why)}</p>
        </div>
        <div className="border-t border-violet/25 pt-6 lg:border-s lg:border-t-0 lg:ps-10 lg:pt-0">
          <h3 className="text-[18px] font-semibold">{t(notes.length > 1 ? "ux.notes" : "ux.note")}</h3>
          {notes.map((k) => <p key={k} className="mt-2 text-[16px] leading-relaxed">{t(k)}</p>)}
        </div>
      </div>
    </section>
  );
}
