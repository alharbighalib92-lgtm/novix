"use client";

import { useState } from "react";
import { Crown, Eye, EyeOff, Flame, Pencil, Plus, ShoppingBag, Sparkles, Star, Trash2, X, Zap } from "lucide-react";
import { useStore, uid } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { regularPrice } from "@/lib/pricing";
import { AdminHead, Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Drawer, Confirm } from "@/components/ui/drawer";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { ServiceIcon, ICON_NAMES } from "@/components/ui/icon";
import type { Addon, BadgeIcon, BadgeLook, Package, ProductBadge as PBadge, Service, ServiceCategory } from "@/lib/types";
import { ProductBadge } from "@/components/site/product-badge";
import { ProductShot, productFor } from "@/components/site/object";
import { StoreArt } from "@/components/site/store-art";
import type { DictKey } from "@/lib/i18n";
import { PAY_ADDON } from "@/lib/requirements";

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

const blankService = (sort: number): Service => ({
  id: uid("svc-"),
  slug: "",
  category: "build",
  icon: "globe",
  name: { en: "", ar: "" },
  tagline: { en: "", ar: "" },
  description: { en: "", ar: "" },
  highlights: { en: [], ar: [] },
  packages: [],
  active: true,
  sort,
});

const blankPackage = (): Package => ({
  id: uid("pkg-"),
  name: { en: "", ar: "" },
  price: 0,
  deliveryDays: 7,
  revisions: 2,
  features: { en: [], ar: [] },
});

export default function AdminServices() {
  const { a, t, p, m } = useT();
  const services = useStore((s) => s.services);
  const addons = useStore((s) => s.addons);
  const upsert = useStore((s) => s.upsertService);
  const del = useStore((s) => s.deleteService);
  const upsertAddon = useStore((s) => s.upsertAddon);
  const delAddon = useStore((s) => s.deleteAddon);
  const [edit, setEdit] = useState<Service | null>(null);
  const [toDelete, setToDelete] = useState<Service | null>(null);
  const sorted = [...services].sort((x, y) => x.sort - y.sort);

  return (
    <>
      <AdminHead title={a("services")}>
        <Button onClick={() => setEdit(blankService(services.length + 1))}><Plus size={17} />{a("newService")}</Button>
      </AdminHead>
      <p className="mb-4 max-w-2xl text-[14px] text-graphite">{a("soldLead")} {a("offLead")}</p>
      <div className="grid gap-3">
        {sorted.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center gap-4 rounded-[26px] glass p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lav text-violet"><ServiceIcon name={s.icon} size={20} /></span>
            <div className="min-w-[200px] flex-1">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-2 font-semibold">{p(s.name)}{s.badge && <ProductBadge badge={s.badge} still className="!h-7 !text-[12px]" />}</p>
              <p className="text-[13px] text-graphite">{t(`cat.${s.category}` as DictKey)} · /services/{s.slug}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {s.packages.map((k) => (
                <span key={k.id} className="num inline-flex items-center gap-1 rounded-lg bg-mist px-2.5 py-1 text-[12.5px]">
                  {k.popular && <Star size={11} className="fill-violet text-violet" />}{p(k.name)} · {m(k.price)}
                </span>
              ))}
            </div>
            <Badge tone={s.active ? "ok" : "neutral"}>{s.active ? a("active") : a("hidden")}</Badge>
            <div className="flex gap-1">
              <IconBtn label={s.active ? a("hide") : a("show")} onClick={() => upsert({ ...s, active: !s.active })}>{s.active ? <EyeOff size={17} /> : <Eye size={17} />}</IconBtn>
              <IconBtn label={a("edit")} onClick={() => setEdit(structuredClone(s))}><Pencil size={17} /></IconBtn>
              <IconBtn label={a("delete")} onClick={() => setToDelete(s)} danger><Trash2 size={17} /></IconBtn>
            </div>
            <SoldRow key={`${s.soldBefore ?? 0}-${s.off ?? 0}`} service={s} onSave={upsert} />
          </div>
        ))}
      </div>

      <Panel title={a("addons")} className="mt-8" action={<Button size="sm" variant="outline" onClick={() => upsertAddon({ id: uid("add-"), name: { en: "New extra", ar: "إضافة جديدة" }, price: 500, days: 1 })}><Plus size={15} />{a("addAddon")}</Button>}>
        <div className="flex flex-col divide-y divide-line">
          {addons.filter((ad) => ad.id !== PAY_ADDON).map((ad) => <AddonRow key={ad.id} addon={ad} onSave={upsertAddon} onDelete={() => delAddon(ad.id)} />)}
        </div>
      </Panel>

      {edit && <ServiceEditor key={edit.id} initial={edit} onClose={() => setEdit(null)} onSave={(s) => { upsert(s); setEdit(null); }} />}
      <Confirm open={!!toDelete} title={a("deleteService")} body={a("deleteServiceQ")} confirm={a("deleteService")} cancel={a("cancel")} onConfirm={() => toDelete && del(toDelete.id)} onClose={() => setToDelete(null)} />
    </>
  );
}

/** The number of orders customers see (paid on the site, plus delivered before it), and the discount shown beside the prices. */
function SoldRow({ service, onSave }: { service: Service; onSave: (s: Service) => Promise<void> }) {
  const { a, m } = useT();
  const saved = service.soldBefore ?? 0;
  const site = (service.sold ?? 0) - saved;
  const [v, setV] = useState(String(saved));
  const [o, setO] = useState(String(service.off ?? 0));
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  const off = Math.min(90, Math.max(0, Math.floor(Number(o) || 0)));
  const n = Math.min(1_000_000, Math.max(0, Math.floor(Number(v) || 0)));
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("busy");
    try {
      await onSave({ ...service, soldBefore: n, off });
      setState("idle");
    } catch {
      setState("error");
    }
  };
  return (
    <form onSubmit={save} className="flex basis-full flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-4 text-[13.5px]">
      <span className="inline-flex items-center gap-1.5 text-graphite"><ShoppingBag size={15} className="text-violet" />{a("soldSite").replace("{n}", String(site))}</span>
      <label className="inline-flex items-center gap-2.5">
        {a("soldBefore")}
        <Input className="num !h-10 !w-24 text-center" type="number" inputMode="numeric" min={0} max={1000000} value={v} onChange={(e) => setV(e.target.value)} />
      </label>
      <label className="inline-flex items-center gap-2.5">
        {a("off")}
        <Input className="num !h-10 !w-20 text-center" type="number" inputMode="numeric" min={0} max={90} value={o} onChange={(e) => setO(e.target.value)} />
      </label>
      <Button size="sm" type="submit" disabled={(n === saved && off === (service.off ?? 0)) || state === "busy"}>{a("save")}</Button>
      <span className="font-medium">{a("soldTotal").replace("{n}", String(site + n))}</span>
      {off > 0 && <span className="num text-graphite">{a("offThen").replace("{x}", service.packages.map((k) => m(regularPrice(k.price, off))).join(" / "))}</span>}
      {state === "error" && <span role="alert" className="text-bad">{a("soldErr")}</span>}
    </form>
  );
}

function IconBtn({ label, onClick, children, danger }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className={`flex h-9 w-9 items-center justify-center rounded-full text-graphite transition-colors hover:bg-mist ${danger ? "hover:text-bad" : "hover:text-ink"}`}>
      {children}
    </button>
  );
}

function AddonRow({ addon, onSave, onDelete }: { addon: Addon; onSave: (a: Addon) => void; onDelete: () => void }) {
  const { a } = useT();
  const [f, setF] = useState(addon);
  const dirty = JSON.stringify(f) !== JSON.stringify(addon);
  return (
    <div className="grid items-end gap-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[1fr_1fr_120px_100px_auto]">
      <Field label={a("nameEn")}>{(id) => <Input id={id} className="h-10" value={f.name.en} onChange={(e) => setF({ ...f, name: { ...f.name, en: e.target.value } })} />}</Field>
      <Field label={a("nameAr")}>{(id) => <Input id={id} className="h-10" dir="rtl" value={f.name.ar} onChange={(e) => setF({ ...f, name: { ...f.name, ar: e.target.value } })} />}</Field>
      <Field label={a("price")}>{(id) => <Input id={id} className="h-10 num" type="number" min={0} value={f.price} onChange={(e) => setF({ ...f, price: +e.target.value })} />}</Field>
      <Field label={a("extraDays")}>{(id) => <Input id={id} className="h-10 num" type="number" min={0} value={f.days} onChange={(e) => setF({ ...f, days: +e.target.value })} />}</Field>
      <div className="flex gap-2">
        <Button size="sm" disabled={!dirty} onClick={() => onSave(f)}>{a("save")}</Button>
        <IconBtn label={a("delete")} onClick={onDelete} danger><Trash2 size={16} /></IconBtn>
      </div>
    </div>
  );
}

function ServiceEditor({ initial, onClose, onSave }: { initial: Service; onClose: () => void; onSave: (s: Service) => void }) {
  const { a, t } = useT();
  const [s, setS] = useState(initial);
  const [hl, setHl] = useState({ en: initial.highlights.en.join("\n"), ar: initial.highlights.ar.join("\n") });
  const [err, setErr] = useState<string | null>(null);
  const isNew = !initial.name.en;

  const setPkg = (i: number, patch: Partial<Package>) => setS({ ...s, packages: s.packages.map((k, j) => (j === i ? { ...k, ...patch } : k)) });

  const save = () => {
    if (!s.name.en.trim()) return setErr(`${a("nameEn")}: ${t("co.err.required")}`);
    const slug = (s.slug || s.name.en).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    onSave({ ...s, slug, highlights: { en: lines(hl.en), ar: lines(hl.ar) }, name: { en: s.name.en, ar: s.name.ar || s.name.en } });
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title={isNew ? a("newService") : a("editService")}
      footer={<><Button variant="outline" onClick={onClose}>{a("cancel")}</Button><Button onClick={save}>{a("save")}</Button></>}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={a("nameEn")}>{(id) => <Input id={id} value={s.name.en} onChange={(e) => setS({ ...s, name: { ...s.name, en: e.target.value } })} />}</Field>
        <Field label={a("nameAr")}>{(id) => <Input id={id} dir="rtl" value={s.name.ar} onChange={(e) => setS({ ...s, name: { ...s.name, ar: e.target.value } })} />}</Field>
        <Field label={a("taglineEn")}>{(id) => <Input id={id} value={s.tagline.en} onChange={(e) => setS({ ...s, tagline: { ...s.tagline, en: e.target.value } })} />}</Field>
        <Field label={a("taglineAr")}>{(id) => <Input id={id} dir="rtl" value={s.tagline.ar} onChange={(e) => setS({ ...s, tagline: { ...s.tagline, ar: e.target.value } })} />}</Field>
        <Field label={a("descEn")}>{(id) => <Textarea id={id} rows={4} value={s.description.en} onChange={(e) => setS({ ...s, description: { ...s.description, en: e.target.value } })} />}</Field>
        <Field label={a("descAr")}>{(id) => <Textarea id={id} rows={4} dir="rtl" value={s.description.ar} onChange={(e) => setS({ ...s, description: { ...s.description, ar: e.target.value } })} />}</Field>
        <Field label={a("highlightsEn")}>{(id) => <Textarea id={id} rows={4} value={hl.en} onChange={(e) => setHl({ ...hl, en: e.target.value })} />}</Field>
        <Field label={a("highlightsAr")}>{(id) => <Textarea id={id} rows={4} dir="rtl" value={hl.ar} onChange={(e) => setHl({ ...hl, ar: e.target.value })} />}</Field>
        <Field label={a("category")}>
          {(id) => (
            <Select id={id} value={s.category} onChange={(e) => setS({ ...s, category: e.target.value as ServiceCategory })}>
              {(["build", "commerce", "intelligence", "brand"] as const).map((c) => <option key={c} value={c}>{t(`cat.${c}` as DictKey)}</option>)}
            </Select>
          )}
        </Field>
        <Field label={a("slug")}>{(id) => <Input id={id} dir="ltr" placeholder="auto" value={s.slug} onChange={(e) => setS({ ...s, slug: e.target.value })} />}</Field>
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-sm font-medium">{a("icon")}</legend>
          <div className="flex flex-wrap gap-2">
            {ICON_NAMES.map((n) => (
              <button key={n} type="button" onClick={() => setS({ ...s, icon: n })} aria-pressed={s.icon === n} aria-label={n}
                className={`flex h-11 w-11 items-center justify-center rounded-xl border ${s.icon === n ? "border-violet bg-violet text-paper" : "border-line hover:border-ink"}`}>
                <ServiceIcon name={n} size={19} />
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <BadgeEditor service={s} onChange={(badge) => setS({ ...s, badge })} />

      <div className="mt-10 flex items-center justify-between">
        <h3 className="text-[17px] font-semibold">{a("packages")}</h3>
        <Button size="sm" variant="outline" onClick={() => setS({ ...s, packages: [...s.packages, blankPackage()] })}><Plus size={15} />{a("addPackage")}</Button>
      </div>
      <div className="mt-4 flex flex-col gap-4">
        {s.packages.map((k, i) => (
          <PackageEditor key={k.id} pkg={k} onChange={(patch) => setPkg(i, patch)} onDelete={() => setS({ ...s, packages: s.packages.filter((_, j) => j !== i) })}
            onPopular={() => setS({ ...s, packages: s.packages.map((x, j) => ({ ...x, popular: j === i ? !x.popular : false })) })} />
        ))}
      </div>
      {err && <p role="alert" className="mt-5 rounded-xl bg-bad/8 px-4 py-3 text-sm text-bad">{err}</p>}
    </Drawer>
  );
}

function PackageEditor({ pkg, onChange, onDelete, onPopular }: { pkg: Package; onChange: (p: Partial<Package>) => void; onDelete: () => void; onPopular: () => void }) {
  const { a } = useT();
  const [fe, setFe] = useState({ en: pkg.features.en.join("\n"), ar: pkg.features.ar.join("\n") });
  const setBadge = (patch: Partial<PBadge["text"]>) => {
    const text = { ...(pkg.badge?.text ?? { ar: "", en: "" }), ...patch };
    onChange({ badge: text.ar || text.en ? { look: pkg.badge?.look ?? "violet", icon: pkg.badge?.icon ?? "crown", text } : undefined });
  };
  return (
    <div className="rounded-2xl border border-line p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={a("nameEn")}>{(id) => <Input id={id} className="h-10" value={pkg.name.en} onChange={(e) => onChange({ name: { ...pkg.name, en: e.target.value } })} />}</Field>
        <Field label={a("nameAr")}>{(id) => <Input id={id} className="h-10" dir="rtl" value={pkg.name.ar} onChange={(e) => onChange({ name: { ...pkg.name, ar: e.target.value } })} />}</Field>
        <div className="grid grid-cols-3 gap-3 sm:col-span-2">
          <Field label={a("price")}>{(id) => <Input id={id} className="h-10 num" type="number" min={0} value={pkg.price} onChange={(e) => onChange({ price: +e.target.value })} />}</Field>
          <Field label={a("days")}>{(id) => <Input id={id} className="h-10 num" type="number" min={1} value={pkg.deliveryDays} onChange={(e) => onChange({ deliveryDays: +e.target.value })} />}</Field>
          <Field label={a("revisions")}>{(id) => <Input id={id} className="h-10 num" type="number" min={0} value={pkg.revisions} onChange={(e) => onChange({ revisions: +e.target.value })} />}</Field>
        </div>
        <Field label={a("aboutEn")}>{(id) => <Textarea id={id} rows={3} className="min-h-20" value={pkg.about?.en ?? ""} onChange={(e) => onChange({ about: { en: e.target.value, ar: pkg.about?.ar ?? "" } })} />}</Field>
        <Field label={a("aboutAr")}>{(id) => <Textarea id={id} rows={3} className="min-h-20" dir="rtl" value={pkg.about?.ar ?? ""} onChange={(e) => onChange({ about: { en: pkg.about?.en ?? "", ar: e.target.value } })} />}</Field>
        <Field label={a("featuresEn")}>{(id) => <Textarea id={id} rows={4} className="min-h-24" value={fe.en} onChange={(e) => { setFe({ ...fe, en: e.target.value }); onChange({ features: { en: lines(e.target.value), ar: lines(fe.ar) } }); }} />}</Field>
        <Field label={a("featuresAr")}>{(id) => <Textarea id={id} rows={4} className="min-h-24" dir="rtl" value={fe.ar} onChange={(e) => { setFe({ ...fe, ar: e.target.value }); onChange({ features: { en: lines(fe.en), ar: lines(e.target.value) } }); }} />}</Field>
        <Field label={a("pkgBadgeEn")}>{(id) => <Input id={id} className="h-10" maxLength={28} value={pkg.badge?.text.en ?? ""} onChange={(e) => setBadge({ en: e.target.value })} />}</Field>
        <Field label={a("pkgBadgeAr")}>{(id) => <Input id={id} className="h-10" maxLength={28} dir="rtl" value={pkg.badge?.text.ar ?? ""} onChange={(e) => setBadge({ ar: e.target.value })} />}</Field>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <label className="flex cursor-pointer items-center gap-2 text-[14px]">
          <input type="checkbox" checked={!!pkg.popular} onChange={onPopular} className="h-4 w-4 accent-[#6B2CF5]" />
          {a("popular")}
        </label>
        <button type="button" onClick={onDelete} className="inline-flex items-center gap-1.5 text-[13.5px] text-graphite hover:text-bad"><Trash2 size={15} />{a("delete")}</button>
      </div>
    </div>
  );
}

const IDEAS: PBadge["text"][] = [
  { ar: "الأكثر مبيعاً", en: "Best seller" },
  { ar: "جديد", en: "New" },
  { ar: "عرض خاص", en: "Special offer" },
  { ar: "الأفضل قيمة", en: "Best value" },
  { ar: "الأسرع تسليماً", en: "Fastest delivery" },
];
const LOOKS: { id: BadgeLook; key: "lookViolet" | "lookInk" | "lookLight"; swatch: string }[] = [
  { id: "violet", key: "lookViolet", swatch: "linear-gradient(135deg,#8c55ff,#4c14d0)" },
  { id: "ink", key: "lookInk", swatch: "linear-gradient(135deg,#2a2633,#000)" },
  { id: "light", key: "lookLight", swatch: "linear-gradient(135deg,#fff,#e3d8ff)" },
];
const ICONS: { id: BadgeIcon; Icon: typeof Flame | null; name: PBadge["text"] }[] = [
  { id: "flame", Icon: Flame, name: { ar: "شعلة", en: "Flame" } },
  { id: "star", Icon: Star, name: { ar: "نجمة", en: "Star" } },
  { id: "crown", Icon: Crown, name: { ar: "تاج", en: "Crown" } },
  { id: "bolt", Icon: Zap, name: { ar: "برق", en: "Bolt" } },
  { id: "sparkle", Icon: Sparkles, name: { ar: "لمعة", en: "Sparkle" } },
  { id: "none", Icon: null, name: { ar: "بدون أيقونة", en: "No icon" } },
];

/** Dashboard: the owner writes the product's badge and sees it on a small copy of the card. */
function BadgeEditor({ service, onChange }: { service: Service; onChange: (b: PBadge | undefined) => void }) {
  const { a, p, locale } = useT();
  const b: PBadge = service.badge ?? { text: { ar: "", en: "" }, look: "violet", icon: "flame" };
  const set = (patch: Partial<PBadge>) => {
    const next = { ...b, ...patch };
    onChange(next.text.ar.trim() || next.text.en.trim() ? next : { ...next, text: { ar: "", en: "" } });
  };
  const has = !!(b.text.ar.trim() || b.text.en.trim());
  const pick = "flex h-10 items-center gap-2 rounded-full border px-3.5 text-[13.5px] transition-colors";
  return (
    <section className="mt-10 rounded-[26px] border border-line p-5 sm:p-6" aria-labelledby="badge-h">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="badge-h" className="text-[17px] font-semibold">{a("badge")}</h3>
          <p className="mt-1 max-w-md text-[14px] leading-relaxed text-graphite">{a("badgeLead")}</p>
        </div>
        {has && <button type="button" onClick={() => onChange(undefined)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13.5px] text-graphite hover:bg-mist hover:text-bad"><X size={15} />{a("badgeRemove")}</button>}
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_250px]">
        <div className="flex min-w-0 flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={a("badgeAr")}>{(id) => <Input id={id} dir="rtl" maxLength={28} placeholder="الأكثر مبيعاً" value={b.text.ar} onChange={(e) => set({ text: { ...b.text, ar: e.target.value } })} />}</Field>
            <Field label={a("badgeEn")}>{(id) => <Input id={id} maxLength={28} placeholder="Best seller" value={b.text.en} onChange={(e) => set({ text: { ...b.text, en: e.target.value } })} />}</Field>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">{a("badgeIdeas")}</p>
            <div className="flex flex-wrap gap-2">
              {IDEAS.map((x) => {
                const on = b.text.ar === x.ar && b.text.en === x.en;
                return <button key={x.en} type="button" aria-pressed={on} onClick={() => set({ text: x })} className={`${pick} ${on ? "border-violet bg-lav text-violet-deep" : "border-line hover:border-ink"}`}>{p(x)}</button>;
              })}
            </div>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">{a("badgeLook")}</legend>
            <div className="flex flex-wrap gap-2">
              {LOOKS.map((l) => (
                <button key={l.id} type="button" aria-pressed={b.look === l.id} onClick={() => set({ look: l.id })} className={`${pick} ${b.look === l.id ? "border-violet bg-lav text-violet-deep" : "border-line hover:border-ink"}`}>
                  <span className="h-5 w-5 rounded-full ring-1 ring-ink/10" style={{ background: l.swatch }} />{a(l.key)}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">{a("badgeIcon")}</legend>
            <div className="flex flex-wrap gap-2">
              {ICONS.map(({ id, Icon, name }) => (
                <button key={id} type="button" aria-pressed={b.icon === id} aria-label={p(name)} title={p(name)} onClick={() => set({ icon: id })}
                  className={`flex h-10 min-w-10 items-center justify-center rounded-full border px-2.5 text-[13px] ${b.icon === id ? "border-violet bg-violet text-paper" : "border-line hover:border-ink"}`}>
                  {Icon ? <Icon size={17} /> : a("iconNone")}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        {/* a small copy of the product card */}
        <div>
          <p className="mb-2 text-sm font-medium">{a("badgePreview")}</p>
          <div className="rounded-[24px] border border-line bg-paper p-1.5" aria-hidden="true">
            <div className="relative h-[130px] overflow-hidden rounded-[19px] bg-mist">
              {service.platform ? <StoreArt platform={service.platform} /> : <ProductShot name={productFor(service)} still sizes="250px" />}
            </div>
            <div className="relative z-10 -mt-[17px] flex min-h-[34px] justify-end px-3">
              {has ? <ProductBadge badge={b} /> : null}
            </div>
            <div className="px-3 pb-3 pt-1.5">
              <p className="truncate text-[15px] font-semibold">{p(service.name) || (locale === "ar" ? "اسم المنتج" : "Product name")}</p>
              <p className="mt-0.5 truncate text-[12.5px] text-graphite">{p(service.tagline)}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
