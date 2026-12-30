"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { requestPasswordCode } from "@/server/actions";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import type { User } from "@/lib/types";
import { Field, Input } from "../ui/field";
import { Button } from "../ui/button";

const WAIT = 60;
const link = "min-h-8 font-medium text-ink underline underline-offset-4 hover:text-violet disabled:text-graphite disabled:no-underline";
/** Keeps up to six digits, also when they are typed in Arabic numerals or pasted with spaces. */
const sixDigits = (v: string) => v.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/\D/g, "").slice(0, 6);

/** Forgotten password: ask for a code by email, then type it with a new password. */
export function ForgotPassword({ email: first, onBack, onDone }: { email: string; onBack: (email: string) => void; onDone?: (u: User) => void }) {
  const { t } = useT();
  const reset = useStore((s) => s.resetPassword);
  const [email, setEmail] = useState(first);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  /** Runs one request with the button busy, and shows its error, if any. */
  const run = async (job: () => Promise<string | null>) => {
    if (busy) return;
    setErr(null);
    setBusy(true);
    try {
      setErr(await job());
    } catch {
      setErr(t("auth.err.network"));
    }
    setBusy(false);
  };

  const send = () =>
    run(async () => {
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) return t("forgot.err.email");
      const r = await requestPasswordCode(email);
      if ("error" in r) return t(r.error === "off" ? "forgot.err.off" : r.error === "slow" ? "forgot.err.slow" : "forgot.err.email");
      setSent(true);
      setCode("");
      setWait(WAIT);
      return null;
    });

  const save = () =>
    run(async () => {
      if (code.length < 6) return t("forgot.err.digits");
      if (password.length < 6) return t("auth.err.short");
      const u = await reset({ email, code, password });
      if (typeof u !== "string") {
        onDone?.(u);
        return null;
      }
      return t(u === "short" ? "auth.err.short" : u === "slow" ? "forgot.err.slow" : "forgot.err.invalid");
    });

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void (sent ? save() : send());
      }}
    >
      <div>
        <h2 className="text-[22px] font-semibold">{t("forgot.title")}</h2>
        <p className="mt-1 text-graphite [overflow-wrap:anywhere]" role={sent ? "status" : undefined}>
          {sent ? t("forgot.sent").replace("{email}", `\u2068${email.trim()}\u2069`) : t("forgot.lead")}
        </p>
      </div>
      {sent ? (
        <>
          <Field label={t("forgot.code")}>
            {(id) => (
              <Input
                key="code"
                id={id}
                name="code"
                dir="ltr"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                value={code}
                onChange={(e) => setCode(sixDigits(e.target.value))}
                className="h-16 text-center font-semibold text-[28px]! tracking-[0.35em]"
                required
              />
            )}
          </Field>
          <Field label={t("forgot.new")}>
            {(id) => <Input id={id} name="new-password" type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />}
          </Field>
        </>
      ) : (
        <Field label={t("auth.email")}>
          {(id) => <Input key="email" id={id} name="email" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus required />}
        </Field>
      )}
      {err && (
        <p role="alert" className="rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad">
          {err}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy}>
        {busy && <Loader2 size={18} className="animate-spin" />}
        {t(sent ? "forgot.save" : "forgot.send")}
      </Button>
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
        {sent && (
          <>
            <button type="button" className={link} disabled={busy || wait > 0} onClick={() => void send()}>
              {wait > 0 ? t("forgot.wait").replace("{n}", String(wait)) : t("forgot.again")}
            </button>
            <button type="button" className={link} onClick={() => { setSent(false); setErr(null); }}>
              {t("forgot.change")}
            </button>
          </>
        )}
        <button type="button" className={link} onClick={() => onBack(email.trim())}>
          {t("forgot.back")}
        </button>
      </div>
    </form>
  );
}
