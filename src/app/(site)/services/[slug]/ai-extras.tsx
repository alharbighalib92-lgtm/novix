"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, Play } from "lucide-react";
import { AI_COST, AI_GROUPS, AI_NOTES } from "@/lib/ai";
import { demosFor } from "@/lib/demos";
import type { Service } from "@/lib/types";
import { useT } from "@/lib/use-t";

/** What an AI project can include, and the models to try before reading further. */
export function AiFeatures({ service }: { service: Service }) {
  const { t, p, locale } = useT();
  return (
    <>
      <section className="wrap pb-20" aria-labelledby="ai-f">
        <h2 id="ai-f" className="display text-[clamp(30px,3.6vw,48px)] font-semibold">{t("ai.features")}</h2>
        <div className="mt-10 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {AI_GROUPS.map((g) => (
            <div key={g.id}>
              <h3 className="border-b-2 border-ink pb-3 text-[20px] font-semibold">{p(g.name)}</h3>
              <ul className="mt-4 flex flex-col gap-3">
                {g.rows.map((r) => <li key={r.en} className="flex items-start gap-3 text-[15.5px] leading-relaxed"><Check size={18} strokeWidth={2.2} className="mt-1 shrink-0 text-violet" /> {p(r)}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <section className="wrap pb-24" aria-labelledby="ai-d">
        <h2 id="ai-d" className="display text-[clamp(30px,3.6vw,48px)] font-semibold">{t("demo.title")}</h2>
        <p className="mt-3 max-w-xl text-[17px] leading-relaxed text-graphite">{t("ai.try")}</p>
        <ul className="-mx-5 mt-8 flex snap-x gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
          {demosFor(service.slug).map((d) => (
            <li key={d.id} className="w-[230px] shrink-0 snap-center lg:w-auto">
              <Link href={`/demo/${service.slug}?m=${d.id}`} className="group block">
                <span className="relative block aspect-[4/3] overflow-hidden rounded-[22px] bg-mist ring-1 ring-line">
                  <Image src={`/demo/shots/${d.id}-${locale}.webp`} alt="" fill sizes="240px" className="object-cover object-top transition-transform duration-500 group-hover:scale-105" />
                  <span className="absolute bottom-3 end-3 flex h-10 w-10 items-center justify-center rounded-full bg-violet text-paper"><Play size={15} fill="currentColor" /></span>
                </span>
                <span className="mt-3 block text-[16.5px] font-semibold leading-snug">{p(d.name)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

/** What the price starts at, what moves it, and what it leaves out. */
export function AiCost({ service }: { service: Service }) {
  const { t, p, m } = useT();
  const from = service.packages.length ? Math.min(...service.packages.map((k) => k.price)) : null;
  return (
    <section className="wrap pb-24" aria-labelledby="ai-c">
      <div className="grid gap-10 rounded-[36px] bg-lav p-7 md:p-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div>
          <h2 id="ai-c" className="display text-[clamp(28px,3.2vw,44px)] font-semibold">{t("ai.cost")}</h2>
          {from !== null && <p className="mt-3 text-[20px] font-medium">{t("ai.from").replace("{x}", m(from))}</p>}
          <p className="mt-6 text-[16px] text-ink/75">{t("ai.moves")}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {AI_COST.map((c) => <li key={c.en} className="rounded-full bg-paper px-4 py-2 text-[14.5px]">{p(c)}</li>)}
          </ul>
          <p className="mt-6 max-w-md text-[16px] leading-relaxed">{t("ai.final")}</p>
        </div>
        <div>
          <h3 className="text-[20px] font-semibold">{t("ai.notes")}</h3>
          <ul className="mt-4 divide-y divide-violet/20">
            {AI_NOTES.map((n) => <li key={n.en} className="py-3.5 text-[16px] leading-relaxed">{p(n)}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}
