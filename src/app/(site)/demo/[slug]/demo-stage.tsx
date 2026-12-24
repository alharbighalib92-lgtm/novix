"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Info, Monitor, RotateCcw, Smartphone } from "lucide-react";
import { ArrowIcon } from "@/components/site/arrow";
import { ButtonLink } from "@/components/ui/button";
import { Frame, type Device } from "@/components/demo/frame";
import { demosFor, type Demo } from "@/lib/demos";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";
import { Shot } from "../shot";

function Opening() {
  const { t } = useT();
  return <p role="status" className="flex h-full items-center justify-center text-[15px] text-graphite">{t("demo.loading")}</p>;
}
const Company = dynamic(() => import("@/components/demo/company"), { ssr: false, loading: Opening });
const Booking = dynamic(() => import("@/components/demo/booking"), { ssr: false, loading: Opening });
const Shorts = dynamic(() => import("@/components/demo/shorts"), { ssr: false, loading: Opening });
const Assistant = dynamic(() => import("@/components/demo/assistant"), { ssr: false, loading: Opening });
const Store = dynamic(() => import("@/components/demo/store"), { ssr: false, loading: Opening });
const Wallet = dynamic(() => import("@/components/demo/wallet"), { ssr: false, loading: Opening });
const Docs = dynamic(() => import("@/components/demo/docs"), { ssr: false, loading: Opening });
const Chatbot = dynamic(() => import("@/components/demo/chatbot"), { ssr: false, loading: Opening });
const Extract = dynamic(() => import("@/components/demo/extract"), { ssr: false, loading: Opening });
const Agent = dynamic(() => import("@/components/demo/agent"), { ssr: false, loading: Opening });
const Flow = dynamic(() => import("@/components/demo/flow"), { ssr: false, loading: Opening });
const App = dynamic(() => import("@/components/demo/app"), { ssr: false, loading: Opening });
const System = dynamic(() => import("@/components/demo/system"), { ssr: false, loading: Opening });
const Brand = dynamic(() => import("@/components/demo/brand"), { ssr: false, loading: Opening });
const BrandMotion = dynamic(() => import("@/components/demo/brand-motion"), { ssr: false, loading: Opening });
const Landing = dynamic(() => import("@/components/demo/landing"), { ssr: false, loading: Opening });
const MotionAd = dynamic(() => import("@/components/demo/motion-ad"), { ssr: false, loading: Opening });
const Fix = dynamic(() => import("@/components/demo/fix"), { ssr: false, loading: Opening });
const Care = dynamic(() => import("@/components/demo/care"), { ssr: false, loading: Opening });

function Model({ id }: { id: string }) {
  switch (id) {
    case "company": return <Company />;
    case "booking": return <Booking />;
    case "shorts": return <Shorts />;
    case "assistant": return <Assistant />;
    case "store": return <Store />;
    case "wallet": return <Wallet />;
    case "docs": return <Docs />;
    case "chatbot": return <Chatbot />;
    case "extract": return <Extract />;
    case "agent": return <Agent />;
    case "flow-order": return <Flow scenario="order" />;
    case "flow-lead": return <Flow scenario="lead" />;
    case "flow-bill": return <Flow scenario="bill" />;
    case "app": return <App />;
    case "system": return <System />;
    case "brand-coffee": return <Brand look={0} />;
    case "brand-scent": return <Brand look={2} />;
    case "brand-tech": return <Brand look={1} />;
    case "brand-motion": return <BrandMotion />;
    case "landing-a": return <Landing variant="a" />;
    case "landing-b": return <Landing variant="b" />;
    case "motion-ad": return <MotionAd />;
    case "fix": return <Fix />;
    case "care": return <Care />;
    default: return null;
  }
}

const PLATFORM = { salla: { ar: "سلة", en: "Salla" }, zid: { ar: "زد", en: "Zid" }, shopify: { ar: "شوبيفاي", en: "Shopify" } };

/** Steps two to five: the models of one service, then the chosen one running. */
export function DemoStage({ slug }: { slug: string }) {
  const { t, p } = useT();
  const svc = useStore((s) => s.services).find((s) => s.slug === slug && s.active);
  const demos = demosFor(slug);
  const m = useSearchParams().get("m");
  const demo = demos.find((d) => d.id === m) ?? (demos.length === 1 ? demos[0] : undefined);

  if (!svc || !demos.length) {
    return (
      <section className="wrap py-28">
        <h1 className="display text-[40px] font-semibold">{t("demo.none")}</h1>
        <ButtonLink href="/demo" className="mt-8">{t("demo.all")}</ButtonLink>
      </section>
    );
  }

  const back = demo && demos.length > 1 ? `/demo/${slug}` : "/demo";
  return (
    <>
      <section className="wrap pt-8 pb-8 md:pt-12">
        <Link href={back} className="inline-flex h-11 items-center gap-2 text-sm text-graphite hover:text-ink">
          <span className="inline-flex rotate-180"><ArrowIcon size={16} /></span> {back === "/demo" ? t("demo.all") : p(svc.name)}
        </Link>
        <h1 className="display mt-3 text-[clamp(34px,4.6vw,64px)] font-semibold">{demo ? p(demo.name) : p(svc.name)}</h1>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-graphite">{demo ? p(demo.text) : t("demo.pick")}</p>
      </section>
      {demo ? <Running key={demo.id} demo={demo} slug={slug} demos={demos} platform={svc.platform ? p(PLATFORM[svc.platform]) : null} /> : (
        <section className="wrap pb-20">
          <ul className={cx("grid gap-x-6 gap-y-10 sm:grid-cols-2", demos.length !== 2 && demos.length !== 4 && "lg:grid-cols-3")}>
            {demos.map((d) => (
              <li key={d.id}>
                <Link href={`/demo/${slug}?m=${d.id}`} className="group block">
                  <Shot id={d.id} />
                  <span className="mt-4 block text-[20px] font-semibold">{p(d.name)}</span>
                  <span className="mt-1 block text-[15.5px] leading-relaxed text-graphite">{p(d.text)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="wrap flex flex-wrap items-center gap-3 pb-24">
        <ButtonLink href={`/checkout?service=${slug}`} size="lg" variant="accent">{t("demo.order")} <ArrowIcon /></ButtonLink>
        <ButtonLink href={`/services/${slug}`} size="lg" variant="outline">{t("demo.details")}</ButtonLink>
        {slug === "website-development" && <ButtonLink href="/work" size="lg" variant="ghost">{t("demo.real")}</ButtonLink>}
      </section>
    </>
  );
}

function Running({ demo, demos, slug, platform }: { demo: Demo; demos: Demo[]; slug: string; platform: string | null }) {
  const { t, p, locale } = useT();
  const [picked, setPicked] = useState<Device | null>(null);
  const [run, setRun] = useState(0);
  // This only renders in the browser (the page reads the address), so the first screen can match the device.
  const [small] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);
  const device = picked ?? (small || demo.phone ? "phone" : "desktop");
  return (
    <section className="wrap pb-12">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-mist p-1" role="group">
          {(["phone", "desktop"] as const).map((k) => (
            <button key={k} onClick={() => setPicked(k)} aria-pressed={device === k} className={cx("flex h-10 items-center gap-2 rounded-full px-4 text-[14.5px] font-medium transition-colors", device === k ? "bg-ink text-paper" : "text-graphite hover:text-ink")}>
              {k === "phone" ? <Smartphone size={17} /> : <Monitor size={17} />} {t(k === "phone" ? "demo.phone" : "demo.desktop")}
            </button>
          ))}
        </div>
        <button onClick={() => setRun(run + 1)} className="flex h-12 items-center gap-2 rounded-full px-4 text-[14.5px] font-medium text-graphite hover:text-ink"><RotateCcw size={16} /> {t("demo.reset")}</button>
      </div>
      <p className="mb-5 flex max-w-3xl items-start gap-2.5 text-[14.5px] leading-relaxed text-ink/80"><Info size={18} className="mt-0.5 shrink-0 text-violet" /> <span>{t("demo.note")}{platform && ` ${t("demo.platform").replace("{name}", platform)}`}</span></p>
      <Frame device={device}><Model key={`${run}-${locale}`} id={demo.id} /></Frame>
      {demos.length > 1 && (
        <nav aria-label={t("demo.others")} className="mt-9">
          <h2 className="text-[17px] font-semibold">{t("demo.others")}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {demos.filter((d) => d.id !== demo.id).map((d) => (
              <Link key={d.id} href={`/demo/${slug}?m=${d.id}`} className="flex h-12 items-center rounded-full bg-lav px-5 text-[15px] font-medium transition-colors hover:bg-lav-2">{p(d.name)}</Link>
            ))}
          </div>
        </nav>
      )}
    </section>
  );
}
