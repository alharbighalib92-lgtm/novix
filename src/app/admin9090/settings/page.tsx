"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { changeAdminPin } from "@/server/actions";
import { useT } from "@/lib/use-t";
import { AdminHead, Panel } from "@/components/admin/shell";
import { Field, Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

const digits = (v: string) => v.replace(/\D/g, "").slice(0, 8);

function PinInput(props: { id: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; autoComplete: string }) {
  return <Input {...props} type="password" inputMode="numeric" pattern="[0-9]*" maxLength={8} dir="ltr" className="num tracking-[0.3em]" required />;
}

export default function Settings() {
  const { a, t } = useT();
  const [f, setF] = useState({ current: "", next: "", again: "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [k]: digits(e.target.value) }));
  const fail = (text: string) => setMsg({ ok: false, text });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setMsg(null);
    if (!/^\d{4,8}$/.test(f.next)) return fail(a("pinFormat"));
    if (f.next !== f.again) return fail(a("pinMismatch"));
    setBusy(true);
    try {
      const r = await changeAdminPin(f.current, f.next);
      if ("ok" in r) {
        setF({ current: "", next: "", again: "" });
        setMsg({ ok: true, text: a("pinSaved") });
      } else if (r.error === "format") fail(a("pinFormat"));
      else if (r.error === "locked") fail(a("pinLocked").replace("{n}", String(r.minutes)));
      else fail(a("pinCurrentWrong").replace("{n}", String(r.left)));
    } catch {
      fail(t("auth.err.network"));
    } finally {
      setBusy(false);
    }
  };


  return (
    <>
      <AdminHead title={a("settings")} />
      <Panel title={a("secTitle")} className="max-w-xl">
        <p className="-mt-2 mb-6 text-[14.5px] text-graphite">{a("secLead")}</p>
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <Field label={a("pinCurrent")}>{(id) => <PinInput id={id} value={f.current} onChange={set("current")} autoComplete="off" />}</Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={a("pinNew")} hint={a("pinFormat")}>{(id) => <PinInput id={id} value={f.next} onChange={set("next")} autoComplete="new-password" />}</Field>
            <Field label={a("pinConfirm")}>{(id) => <PinInput id={id} value={f.again} onChange={set("again")} autoComplete="new-password" />}</Field>
          </div>
          {msg && (
            <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "flex items-center gap-2 rounded-xl bg-ok/10 px-4 py-3 text-sm text-ok" : "rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad"}>
              {msg.ok && <Check size={16} />} {msg.text}
            </p>
          )}
          <Button type="submit" size="lg" className="self-start" disabled={busy} aria-busy={busy}>
            {busy && <Loader2 size={18} className="animate-spin" />} {a("pinSave")}
          </Button>
        </form>
      </Panel>
    </>
  );
}
