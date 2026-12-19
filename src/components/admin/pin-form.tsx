"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Field, Input } from "../ui/field";
import { Button } from "../ui/button";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";

/** Second admin sign-in step: the dashboard PIN. */
export function PinForm() {
  const { a, t } = useT();
  const enterPin = useStore((s) => s.enterPin);
  const signOut = useStore((s) => s.signOut);
  const [pin, setPin] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setErr(null);
    if (!/^\d{4,8}$/.test(pin)) return setErr(a("pinFormat"));
    setBusy(true);
    try {
      const r = await enterPin(pin);
      if (r) {
        setPin("");
        setErr(r.error === "locked" ? a("pinLocked").replace("{n}", String(r.minutes)) : a("pinWrong").replace("{n}", String(r.left)));
      }
    } catch {
      setErr(t("auth.err.network"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Field label={a("pinLabel")}>
        {(id) => (
          <Input
            id={id}
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={8}
            dir="ltr"
            autoComplete="off"
            autoFocus
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            className="num text-center text-[22px] tracking-[0.5em]"
            required
          />
        )}
      </Field>
      {err && (
        <p role="alert" className="rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad">
          {err}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy}>
        {busy && <Loader2 size={18} className="animate-spin" />} {a("pinOpen")}
      </Button>
      <button type="button" onClick={() => void signOut()} className="text-center text-sm text-graphite underline underline-offset-4 hover:text-ink">
        {a("pinOther")}
      </button>
    </form>
  );
}
