"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { useStore, useSessionUser } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { Field, Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export default function Profile() {
  const { t } = useT();
  const user = useSessionUser()!;
  const update = useStore((s) => s.updateUser);
  const [f, setF] = useState({ name: user.name, email: user.email, company: user.company ?? "", phone: user.phone ?? "" });
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => { setF({ ...f, [k]: e.target.value }); setSaved(false); };
  return (
    <div>
      <h1 className="display text-[clamp(32px,4vw,48px)] font-semibold">{t("acc.profile")}</h1>
      <form
        className="mt-8 grid max-w-2xl gap-6 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await update({ name: f.name, company: f.company, phone: f.phone });
            setSaved(true);
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label={t("auth.name")}>{(id) => <Input id={id} name="name" required value={f.name} onChange={set("name")} />}</Field>
        <Field label={t("auth.email")}>{(id) => <Input id={id} name="email" type="email" dir="ltr" value={f.email} readOnly aria-readonly className="bg-mist text-graphite" />}</Field>
        <Field label={t("auth.company")}>{(id) => <Input id={id} name="company" value={f.company} onChange={set("company")} />}</Field>
        <Field label={t("auth.phone")}>{(id) => <Input id={id} name="phone" type="tel" dir="ltr" value={f.phone} onChange={set("phone")} />}</Field>
        <div className="flex items-center gap-4 sm:col-span-2">
          <Button type="submit" disabled={busy}>{t("acc.save")}</Button>
          {saved && <span role="status" className="inline-flex items-center gap-1.5 text-sm text-ok"><Check size={16} />{t("acc.saved")}</span>}
        </div>
      </form>
    </div>
  );
}
