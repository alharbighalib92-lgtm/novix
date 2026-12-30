"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { resetAdminPassword } from "@/server/actions";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { Field, Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export function ResetForm({ code, email: initialEmail }: { code: string; email: string }) {
  const { t } = useT();
  const router = useRouter();
  const refresh = useStore((s) => s.refresh);
  const [email, setEmail] = useState(initialEmail);
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (pw.length < 8) return setErr(t("reset.short"));
    setBusy(true);
    try {
      const r = await resetAdminPassword({ email, code, password: pw });
      if ("ok" in r) {
        await refresh();
        router.push("/account");
        return;
      }
      setErr(t(r.error === "short" ? "reset.short" : r.error === "used" ? "reset.used" : "reset.invalid"));
    } catch {
      setErr(t("auth.err.network"));
    }
    setBusy(false);
  };

  return (
    <section className="wrap max-w-xl py-16 md:py-24">
      <h1 className="display text-[clamp(32px,4vw,48px)] font-semibold">{t("reset.title")}</h1>
      <p className="mt-3 text-graphite">{t("reset.lead")}</p>
      <form onSubmit={submit} noValidate className="mt-8 flex flex-col gap-5 rounded-[var(--radius-card)] border border-line p-8">
        <Field label={t("auth.email")}>
          {(id) => <Input id={id} name="email" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />}
        </Field>
        <Field label={t("reset.new")}>
          {(id) => <Input id={id} name="new-password" type="password" dir="ltr" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" required />}
        </Field>
        {err && <p role="alert" className="rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad">{err}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy}>
          {busy && <Loader2 size={18} className="animate-spin" />} {t("reset.save")}
        </Button>
      </form>
    </section>
  );
}
