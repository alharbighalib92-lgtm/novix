"use client";

import { useState } from "react";
import { Field, Input } from "../ui/field";
import { Button } from "../ui/button";
import { ForgotPassword } from "./forgot-password";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { minuteCount } from "@/lib/format";
import { emailError, showFirstError } from "@/lib/form";
import type { User } from "@/lib/types";
import { Loader2 } from "lucide-react";

export function AuthForm({
  onDone,
  initialMode = "in",
  signInOnly = false,
}: {
  onDone?: (u: User) => void;
  initialMode?: "in" | "up";
  /** Hides the switch to creating an account (the admin sign-in). */
  signInOnly?: boolean;
}) {
  const { t, locale } = useT();
  const signIn = useStore((s) => s.signIn);
  const signUp = useStore((s) => s.signUp);
  const [mode, setMode] = useState<"in" | "up" | "forgot">(initialMode);
  const [f, setF] = useState({ name: "", email: "", password: "", company: "", phone: "" });
  const [err, setErr] = useState<string | null>(null);
  /** Messages under the fields they are about. */
  const [bad, setBad] = useState<{ name?: string; email?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setErr(null);
    const mail = emailError(f.email), b: typeof bad = {};
    if (mode === "up" && !f.name.trim()) b.name = t("co.err.required");
    if (mail) b.email = t(mail);
    if (!f.password) b.password = t("co.err.required");
    else if (mode === "up" && f.password.length < 6) b.password = t("auth.err.short");
    setBad(b);
    if (Object.keys(b).length) return showFirstError(e.currentTarget as HTMLFormElement);
    setBusy(true);
    try {
      if (mode === "in") {
        const u = await signIn(f.email.trim(), f.password);
        if (!u) return setErr(t("auth.err.invalid"));
        if ("wait" in u) return setErr(t("auth.err.slow").replace("{n}", minuteCount(u.wait, locale)));
        onDone?.(u);
      } else {
        const u = await signUp({ ...f, email: f.email.trim() });
        if (u === "exists") return setErr(t("auth.err.exists"));
        if (u === "invalid") return setErr(t("co.err.required"));
        onDone?.(u);
      }
    } catch {
      setErr(t("auth.err.network"));
    } finally {
      setBusy(false);
    }
  };

  if (mode === "forgot")
    return <ForgotPassword email={f.email} onBack={(email) => { setF((v) => ({ ...v, email, password: "" })); setErr(null); setMode("in"); }} onDone={onDone} />;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {mode === "up" && (
        <Field label={t("auth.name")} error={bad.name}>{(id, d) => <Input id={id} name="name" aria-describedby={d} aria-invalid={!!bad.name} value={f.name} onChange={set("name")} autoComplete="name" required />}</Field>
      )}
      <Field label={t("auth.email")} error={bad.email}>
        {(id, d) => <Input id={id} name="email" aria-describedby={d} aria-invalid={!!bad.email} type="email" dir="ltr" value={f.email} onChange={set("email")} autoComplete="email" required />}
      </Field>
      <Field label={t("auth.password")} error={bad.password}>
        {(id, d) => (
          <Input id={id} name="password" aria-describedby={d} aria-invalid={!!bad.password} type="password" dir="ltr" value={f.password} onChange={set("password")} autoComplete={mode === "in" ? "current-password" : "new-password"} required />
        )}
      </Field>
      {mode === "in" && (
        <button type="button" className="-mt-2 min-h-8 self-start text-sm font-medium text-graphite underline underline-offset-4 hover:text-violet" onClick={() => setMode("forgot")}>
          {t("forgot.link")}
        </button>
      )}
      {mode === "up" && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("auth.company")}>{(id) => <Input id={id} name="company" autoComplete="organization" value={f.company} onChange={set("company")} />}</Field>
          <Field label={t("auth.phone")}>{(id) => <Input id={id} name="phone" autoComplete="tel" type="tel" dir="ltr" value={f.phone} onChange={set("phone")} />}</Field>
        </div>
      )}
      {err && (
        <p role="alert" className="rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad">
          {err}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy}>
        {busy && <Loader2 size={18} className="animate-spin" />}
        {mode === "in" ? t("auth.signIn") : t("auth.signUp")}
      </Button>
      {!signInOnly && <p className="text-center text-sm text-graphite">
        {mode === "in" ? t("auth.noAccount") : t("auth.haveAccount")}{" "}
        <button type="button" className="font-medium text-ink underline underline-offset-4 hover:text-violet" onClick={() => { setMode(mode === "in" ? "up" : "in"); setErr(null); setBad({}); }}>
          {mode === "in" ? t("auth.signUp") : t("auth.signIn")}
        </button>
      </p>}
    </form>
  );
}
