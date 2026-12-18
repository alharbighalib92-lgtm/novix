"use client";

import { useState } from "react";
import { Field, Input } from "../ui/field";
import { Button } from "../ui/button";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import type { User } from "@/lib/types";
import { cx } from "@/lib/format";

export function AuthForm({
  onDone,
  initialMode = "in",
  showDemo = true,
  adminDemo = false,
}: {
  onDone?: (u: User) => void;
  initialMode?: "in" | "up";
  showDemo?: boolean;
  adminDemo?: boolean;
}) {
  const { t } = useT();
  const signIn = useStore((s) => s.signIn);
  const signUp = useStore((s) => s.signUp);
  const [mode, setMode] = useState(initialMode);
  const [f, setF] = useState({ name: "", email: "", password: "", company: "", phone: "" });
  const [err, setErr] = useState<string | null>(null);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (mode === "in") {
      const u = signIn(f.email, f.password);
      if (!u) return setErr(t("auth.err.invalid"));
      onDone?.(u);
    } else {
      if (!f.name.trim() || !/^\S+@\S+\.\S+$/.test(f.email)) return setErr(t("co.err.required"));
      if (f.password.length < 6) return setErr(t("auth.err.short"));
      const u = signUp(f);
      if (u === "exists") return setErr(t("auth.err.exists"));
      onDone?.(u);
    }
  };

  const demo = (admin: boolean) =>
    setF((v) => ({ ...v, email: admin ? "admin@novix.sa" : "demo@novix.sa", password: admin ? "admin123" : "demo123" }));

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {mode === "up" && (
        <Field label={t("auth.name")}>{(id) => <Input id={id} value={f.name} onChange={set("name")} autoComplete="name" required />}</Field>
      )}
      <Field label={t("auth.email")}>
        {(id) => <Input id={id} type="email" dir="ltr" value={f.email} onChange={set("email")} autoComplete="email" required />}
      </Field>
      <Field label={t("auth.password")}>
        {(id) => (
          <Input id={id} type="password" dir="ltr" value={f.password} onChange={set("password")} autoComplete={mode === "in" ? "current-password" : "new-password"} required />
        )}
      </Field>
      {mode === "up" && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t("auth.company")}>{(id) => <Input id={id} value={f.company} onChange={set("company")} />}</Field>
          <Field label={t("auth.phone")}>{(id) => <Input id={id} type="tel" dir="ltr" value={f.phone} onChange={set("phone")} />}</Field>
        </div>
      )}
      {err && (
        <p role="alert" className="rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad">
          {err}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full">
        {mode === "in" ? t("auth.signIn") : t("auth.signUp")}
      </Button>
      <p className="text-center text-sm text-graphite">
        {mode === "in" ? t("auth.noAccount") : t("auth.haveAccount")}{" "}
        <button type="button" className="font-medium text-ink underline underline-offset-4 hover:text-violet" onClick={() => { setMode(mode === "in" ? "up" : "in"); setErr(null); }}>
          {mode === "in" ? t("auth.signUp") : t("auth.signIn")}
        </button>
      </p>
      {showDemo && mode === "in" && (
        <div className="flex flex-wrap justify-center gap-2 border-t border-line pt-5">
          <DemoChip onClick={() => demo(false)}>{t("auth.demo")}: demo@novix.sa</DemoChip>
          {adminDemo && <DemoChip onClick={() => demo(true)}>{t("auth.demoAdmin")}: admin@novix.sa</DemoChip>}
        </div>
      )}
    </form>
  );
}

function DemoChip({ children, onClick, className }: { children: React.ReactNode; onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} className={cx("rounded-lg border border-dashed border-line px-3 py-1.5 text-[12.5px] text-graphite hover:border-violet hover:text-violet", className)}>
      {children}
    </button>
  );
}
