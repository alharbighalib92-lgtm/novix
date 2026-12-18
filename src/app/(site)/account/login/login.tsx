"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { AuthForm } from "@/components/account/auth-form";
import { Mark } from "@/components/site/logo";
import { useT } from "@/lib/use-t";

export function Login() {
  const { t } = useT();
  const router = useRouter();
  const q = useSearchParams();
  const next = q.get("next");
  return (
    <section className="wrap grid gap-12 py-16 md:py-24 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <Mark className="h-14 w-14 text-ink" />
        <h1 className="display mt-8 text-[clamp(36px,4.6vw,60px)] font-semibold">{t("auth.welcome")}</h1>
        <p className="mt-4 max-w-sm text-lg text-graphite">{t("auth.welcomeD")}</p>
      </div>
      <div className="lg:col-span-6 lg:col-start-7">
        <div className="rounded-[var(--radius-card)] border border-line p-8 md:p-10">
          <AuthForm
            adminDemo
            onDone={(u) => router.push(next && next.startsWith("/") ? next : u.role === "admin" ? "/admin" : "/account")}
          />
        </div>
      </div>
    </section>
  );
}
