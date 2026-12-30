"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, FileCheck2, Mail, MapPin, Clock, Phone } from "lucide-react";
import { FREELANCE_DOC } from "@/lib/business";
import { PageHead } from "@/components/site/page-head";
import { Art } from "@/components/three";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { bringIntoView, emailError, showFirstError } from "@/lib/form";
import { useT } from "@/lib/use-t";

const BUDGETS = ["contact.b1", "contact.b2", "contact.b3", "contact.b4", "contact.b5"] as const;
const empty = { name: "", email: "", company: "", topic: "", budget: "", message: "" };

export function Contact() {
  const { t, p } = useT();
  const all = useStore((s) => s.services);
  const submit = useStore((s) => s.submitInquiry);
  const services = all.filter((s) => s.active).sort((a, b) => a.sort - b.sort);
  const [f, setF] = useState(empty);
  const [err, setErr] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((v) => ({ ...v, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const er: Record<string, string> = {};
    if (!f.name.trim()) er.name = t("co.err.required");
    const mail = emailError(f.email);
    if (mail) er.email = t(mail);
    if (!f.message.trim()) er.message = t("co.err.required");
    setErr(er);
    if (Object.keys(er).length) return showFirstError(form);
    setBusy(true);
    setFailed(false);
    try {
      await submit({ ...f, email: f.email.trim(), topic: f.topic || t("contact.other") });
      setSent(true);
      setF(empty);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title={t("contact.title")} lead={t("contact.lead")} art={<Art kind="bubbles" className="h-full" />} />
      <section className="wrap grid gap-12 pb-28 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {sent ? (
              <Sent key="ok" onAgain={() => setSent(false)} />
            ) : (
              <motion.form key="form" onSubmit={onSubmit} noValidate className="grid gap-6 sm:grid-cols-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Field label={t("contact.name")} error={err.name}>
                  {(id, d) => <Input id={id} name="name" required aria-describedby={d} aria-invalid={!!err.name} value={f.name} onChange={set("name")} autoComplete="name" />}
                </Field>
                <Field label={t("contact.email")} error={err.email}>
                  {(id, d) => <Input id={id} name="email" required type="email" aria-describedby={d} aria-invalid={!!err.email} value={f.email} onChange={set("email")} autoComplete="email" dir="ltr" />}
                </Field>
                <Field label={t("contact.company")}>
                  {(id) => <Input id={id} name="company" value={f.company} onChange={set("company")} autoComplete="organization" />}
                </Field>
                <Field label={t("contact.topic")}>
                  {(id) => (
                    <Select id={id} name="topic" value={f.topic} onChange={set("topic")}>
                      <option value="">—</option>
                      {services.map((s) => (
                        <option key={s.id} value={s.name.en}>{p(s.name)}</option>
                      ))}
                      <option value={t("contact.other")}>{t("contact.other")}</option>
                    </Select>
                  )}
                </Field>
                <Field label={t("contact.budget")} className="sm:col-span-2">
                  {(id) => (
                    <Select id={id} name="budget" value={f.budget} onChange={set("budget")}>
                      <option value="">—</option>
                      {BUDGETS.map((b) => <option key={b}>{t(b)}</option>)}
                    </Select>
                  )}
                </Field>
                <Field label={t("contact.message")} error={err.message} className="sm:col-span-2">
                  {(id, d) => <Textarea id={id} name="message" required aria-describedby={d} aria-invalid={!!err.message} value={f.message} onChange={set("message")} placeholder={t("contact.messagePh")} rows={6} />}
                </Field>
                <div className="sm:col-span-2">
                  {failed && <p role="alert" className="mb-4 rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad">{t("auth.err.network")}</p>}
                  <Button type="submit" size="lg" disabled={busy} aria-busy={busy}>{t("contact.send")}</Button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
        <aside className="lg:col-span-4 lg:col-start-9">
          <div className="rounded-[var(--radius-card)] bg-ink p-8 text-paper">
            <h2 className="text-sm text-paper/50">{t("contact.direct")}</h2>
            <ul className="mt-6 flex flex-col gap-5 text-[15.5px]">
              <li className="flex gap-3"><Mail size={19} className="mt-0.5 text-violet" /><a href="mailto:novix.ksa@gmail.com" className="hover:underline" dir="ltr">novix.ksa@gmail.com</a></li>
              <li className="flex gap-3"><Phone size={19} className="mt-0.5 text-violet" /><a href="tel:+966535119090" className="num hover:underline" dir="ltr">053 511 9090</a></li>
              <li className="flex gap-3"><Clock size={19} className="mt-0.5 text-violet" />{t("contact.hours")}</li>
              <li className="flex gap-3"><MapPin size={19} className="mt-0.5 text-violet" />{t("contact.location")}</li>
              <li className="flex gap-3"><FileCheck2 size={19} className="mt-0.5 shrink-0 text-violet" /><span>{t("footer.freelance")}: <span className="num" dir="ltr">{FREELANCE_DOC}</span></span></li>
            </ul>
          </div>
        </aside>
      </section>
    </>
  );
}

/** The form is long and this isn't: without it the visitor would be left looking at the footer. */
function Sent({ onAgain }: { onAgain: () => void }) {
  const { t } = useT();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    bringIntoView(ref.current);
  }, []);
  return (
    <motion.div
      ref={ref}
      tabIndex={-1}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="rounded-[var(--radius-card)] bg-lav p-10 outline-none"
      role="status"
    >
      <CheckCircle2 className="text-violet" size={36} strokeWidth={1.6} />
      <h2 className="mt-6 text-[26px] font-semibold">{t("contact.sent")}</h2>
      <p className="mt-2 text-ink/70">{t("contact.sentD")}</p>
      <Button variant="outline" className="mt-8" onClick={onAgain}>
        {t("contact.another")}
      </Button>
    </motion.div>
  );
}
