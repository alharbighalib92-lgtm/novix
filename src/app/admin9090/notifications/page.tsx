"use client";

import { useState } from "react";
import { Check, Trash2, Users, User } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { AdminHead, Panel } from "@/components/admin/shell";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

const empty = { userId: "", titleEn: "", titleAr: "", bodyEn: "", bodyAr: "" };

export default function AdminNotifications() {
  const { a, t, d, p } = useT();
  const users = useStore((s) => s.users);
  const notices = useStore((s) => s.notices);
  const send = useStore((s) => s.sendNotice);
  const del = useStore((s) => s.deleteNotice);
  const [f, setF] = useState(empty);
  const [err, setErr] = useState(false);
  const [ok, setOk] = useState(false);
  const clients = users.filter((u) => u.role === "client");
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => { setF({ ...f, [k]: e.target.value }); setOk(false); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.titleEn.trim() || !f.bodyEn.trim()) return setErr(true);
    send({
      userId: f.userId || null,
      title: { en: f.titleEn, ar: f.titleAr || f.titleEn },
      body: { en: f.bodyEn, ar: f.bodyAr || f.bodyEn },
    });
    setF(empty);
    setErr(false);
    setOk(true);
  };

  return (
    <>
      <AdminHead title={a("notifications")} />
      <div className="grid gap-4 xl:grid-cols-12">
        <Panel title={a("compose")} className="xl:col-span-5">
          <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
            <Field label={a("audience")}>
              {(id) => (
                <Select id={id} value={f.userId} onChange={set("userId")}>
                  <option value="">{a("everyone")}</option>
                  {clients.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                </Select>
              )}
            </Field>
            <Field label={a("titleEn")} error={err && !f.titleEn.trim() ? t("co.err.required") : undefined}>{(id, dsc) => <Input id={id} aria-describedby={dsc} value={f.titleEn} onChange={set("titleEn")} />}</Field>
            <Field label={a("titleAr")}>{(id) => <Input id={id} dir="rtl" value={f.titleAr} onChange={set("titleAr")} />}</Field>
            <Field label={a("bodyEn")} error={err && !f.bodyEn.trim() ? t("co.err.required") : undefined}>{(id, dsc) => <Textarea id={id} aria-describedby={dsc} rows={3} className="min-h-24" value={f.bodyEn} onChange={set("bodyEn")} />}</Field>
            <Field label={a("bodyAr")}>{(id) => <Textarea id={id} dir="rtl" rows={3} className="min-h-24" value={f.bodyAr} onChange={set("bodyAr")} />}</Field>
            <div className="flex items-center gap-3">
              <Button type="submit">{a("send")}</Button>
              {ok && <span role="status" className="inline-flex items-center gap-1.5 text-sm text-ok"><Check size={16} />{a("sent")}</span>}
            </div>
          </form>
        </Panel>
        <Panel title={a("history")} className="xl:col-span-7">
          <ul className="flex flex-col divide-y divide-line">
            {notices.map((n) => (
              <li key={n.id} className="flex gap-4 py-4 first:pt-0">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mist text-graphite">{n.userId ? <User size={15} /> : <Users size={15} />}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{p(n.title)}</p>
                  <p className="text-[14px] text-graphite">{p(n.body)}</p>
                  <p className="num mt-1 text-[12.5px] text-graphite">
                    {n.userId ? users.find((u) => u.id === n.userId)?.name : a("everyone")} · {d(n.createdAt, true)} · {n.readBy.length} {a("readBy")}
                  </p>
                </div>
                <button onClick={() => del(n.id)} aria-label={a("delete")} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-graphite hover:bg-mist hover:text-bad"><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
