"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useStore, uid } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { couponError } from "@/lib/pricing";
import { AdminHead, Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Drawer } from "@/components/ui/drawer";
import { Field, Input, Select } from "@/components/ui/field";
import type { Coupon } from "@/lib/types";

const blank = (): Coupon => ({ id: uid("cp-"), code: "", kind: "percent", value: 10, active: true, uses: 0, label: { en: "", ar: "" } });

export default function Offers() {
  const { a, p, m, d } = useT();
  const coupons = useStore((s) => s.coupons);
  const upsert = useStore((s) => s.upsertCoupon);
  const del = useStore((s) => s.deleteCoupon);
  const [edit, setEdit] = useState<Coupon | null>(null);

  return (
    <>
      <AdminHead title={a("offers")}>
        <Button onClick={() => setEdit(blank())}><Plus size={17} />{a("newCoupon")}</Button>
      </AdminHead>
      <Panel>
        {coupons.length === 0 ? <p className="py-8 text-center text-graphite">{a("noCoupons")}</p> : (
          <div className="-mx-6 overflow-x-auto">
            <table className="w-full min-w-[760px] text-[14px]">
              <thead>
                <tr className="border-b border-line text-graphite">
                  {[a("code"), a("value"), a("labelEn"), a("uses"), a("expires"), a("status")].map((h, i) => <th key={i} className="px-6 py-2.5 text-start font-normal">{h}</th>)}
                  <th className="px-6 py-2.5"><span className="sr-only">{a("edit")}</span></th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => {
                  const e = couponError(c, Number.MAX_SAFE_INTEGER);
                  return (
                    <tr key={c.id} className="border-b border-line last:border-0">
                      <td className="px-6 py-3.5"><code className="rounded-md bg-lav px-2 py-0.5 font-semibold text-violet-deep">{c.code}</code>{c.featured && <span className="ms-2 text-[12px] text-graphite">★</span>}</td>
                      <td className="num px-6 py-3.5">{c.kind === "percent" ? `${c.value}%` : m(c.value)}{c.minSubtotal ? <span className="block text-[12px] text-graphite">≥ {m(c.minSubtotal)}</span> : null}</td>
                      <td className="max-w-[260px] px-6 py-3.5 text-graphite">{p(c.label)}</td>
                      <td className="num px-6 py-3.5">{c.uses}{c.maxUses ? ` / ${c.maxUses}` : ""}</td>
                      <td className="num px-6 py-3.5 text-graphite">{c.expiresAt ? d(c.expiresAt) : "—"}</td>
                      <td className="px-6 py-3.5"><Badge tone={e ? "neutral" : "ok"}>{e ? a("hidden") : a("active")}</Badge></td>
                      <td className="px-6 py-3.5">
                        <div className="flex justify-end gap-1">
                          <button aria-label={a("edit")} onClick={() => setEdit({ ...c })} className="flex h-9 w-9 items-center justify-center rounded-full text-graphite hover:bg-mist hover:text-ink"><Pencil size={16} /></button>
                          <button aria-label={a("delete")} onClick={() => del(c.id)} className="flex h-9 w-9 items-center justify-center rounded-full text-graphite hover:bg-mist hover:text-bad"><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      {edit && <CouponEditor key={edit.id} initial={edit} onClose={() => setEdit(null)} onSave={(c) => { upsert(c); setEdit(null); }} />}
    </>
  );
}

function CouponEditor({ initial, onClose, onSave }: { initial: Coupon; onClose: () => void; onSave: (c: Coupon) => void }) {
  const { a, t } = useT();
  const coupons = useStore((s) => s.coupons);
  const [c, setC] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  const save = () => {
    const code = c.code.trim().toUpperCase();
    if (!code || !c.value) return setErr(t("co.err.required"));
    if (coupons.some((x) => x.code === code && x.id !== c.id)) return setErr(`${code}: already exists`);
    onSave({ ...c, code, label: { en: c.label.en, ar: c.label.ar || c.label.en } });
  };
  const num = (v: string) => (v === "" ? undefined : +v);
  return (
    <Drawer open onClose={onClose} title={initial.code ? initial.code : a("newCoupon")} footer={<><Button variant="outline" onClick={onClose}>{a("cancel")}</Button><Button onClick={save}>{a("save")}</Button></>}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={a("code")}>{(id) => <Input id={id} dir="ltr" className="uppercase" value={c.code} onChange={(e) => setC({ ...c, code: e.target.value.toUpperCase() })} />}</Field>
        <Field label={a("kind")}>
          {(id) => (
            <Select id={id} value={c.kind} onChange={(e) => setC({ ...c, kind: e.target.value as Coupon["kind"] })}>
              <option value="percent">{a("percent")}</option>
              <option value="fixed">{a("fixed")}</option>
            </Select>
          )}
        </Field>
        <Field label={a("value")}>{(id) => <Input id={id} type="number" min={0} className="num" value={c.value} onChange={(e) => setC({ ...c, value: +e.target.value })} />}</Field>
        <Field label={a("minSubtotal")}>{(id) => <Input id={id} type="number" min={0} className="num" value={c.minSubtotal ?? ""} onChange={(e) => setC({ ...c, minSubtotal: num(e.target.value) })} />}</Field>
        <Field label={a("maxUses")}>{(id) => <Input id={id} type="number" min={0} className="num" value={c.maxUses ?? ""} onChange={(e) => setC({ ...c, maxUses: num(e.target.value) })} />}</Field>
        <Field label={a("expires")}>{(id) => <Input id={id} type="date" value={c.expiresAt?.slice(0, 10) ?? ""} onChange={(e) => setC({ ...c, expiresAt: e.target.value ? new Date(e.target.value + "T23:59:59").toISOString() : undefined })} />}</Field>
        <Field label={a("labelEn")} className="sm:col-span-2">{(id) => <Input id={id} value={c.label.en} onChange={(e) => setC({ ...c, label: { ...c.label, en: e.target.value } })} />}</Field>
        <Field label={a("labelAr")} className="sm:col-span-2">{(id) => <Input id={id} dir="rtl" value={c.label.ar} onChange={(e) => setC({ ...c, label: { ...c.label, ar: e.target.value } })} />}</Field>
        <label className="flex items-center gap-2 text-[14.5px]"><input type="checkbox" className="h-4 w-4 accent-[#6B2CF5]" checked={c.active} onChange={(e) => setC({ ...c, active: e.target.checked })} />{a("active")}</label>
        <label className="flex items-center gap-2 text-[14.5px]"><input type="checkbox" className="h-4 w-4 accent-[#6B2CF5]" checked={!!c.featured} onChange={(e) => setC({ ...c, featured: e.target.checked })} />{a("featured")}</label>
      </div>
      {err && <p role="alert" className="mt-5 rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad">{err}</p>}
    </Drawer>
  );
}
