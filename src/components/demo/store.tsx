"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check, Minus, Plus, Search, ShoppingBag, Timer, Trash2, X } from "lucide-react";
import { cx } from "@/lib/format";
import { GoodArt, INK, input, Page, useGoods, useToast, useTr, VIOLET, Word, type Good } from "./kit";

type View = "shop" | "product" | "checkout" | "done";

/** The NOVIX shop: real services at their live prices, bought up to a pretend payment. A cart line is one package of a service. */
export default function StoreDemo() {
  const { tr, p, m, rtl, locale } = useTr();
  const [view, setView] = useState<View>("shop");
  const goods = useGoods();
  const [cat, setCat] = useState<"all" | "stores" | "intelligence" | "brand">("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"pick" | "low" | "high">("pick");
  const [openId, setOpenId] = useState("");
  const [pack, setPack] = useState(0);
  const [qty, setQty] = useState(1);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [bag, setBag] = useState(false);
  const [code, setCode] = useState("");
  const [off, setOff] = useState<boolean | null>(null);
  const [form, setForm] = useState({ name: "", project: "" });
  const [bad, setBad] = useState(false);
  const [pay, setPay] = useState<"card" | "wallet">("card");
  const [paid, setPaid] = useState(0);
  const [toast, toastNode] = useToast();

  const open = goods.find((x) => x.id === openId) ?? goods[0];
  const chosen = open.packages[pack] ?? open.packages[0];
  const show = (x: Good) => { setOpenId(x.id); setPack(0); setQty(1); setView("product"); };
  const from = (x: Good) => `${tr("من", "From")} ${m(x.price)}${x.monthly ? tr(" شهرياً", " a month") : ""}`;
  const first = (x: Good) => x.packages.find((k) => k.price === x.price)!.id;
  const lines = goods.flatMap((x) => x.packages.map((k) => ({ id: k.id, good: x, pack: k, price: k.price }))).filter((x) => cart[x.id]);
  const count = lines.reduce((n, x) => n + cart[x.id], 0);
  const sub = lines.reduce((n, x) => n + cart[x.id] * x.price, 0);
  const less = off ? Math.round(sub * 0.1) : 0;
  const total = sub - less;
  const group = (x: Good) => (x.category === "build" || x.category === "commerce" ? "stores" : x.category);
  const list = goods.filter((x) => (cat === "all" || group(x) === cat) && (!q.trim() || (x.name.ar + x.name.en).toLowerCase().includes(q.trim().toLowerCase()))).sort((a, b) =>
    sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : 0,
  );

  const add = (id: string, n: number) => setCart((c) => ({ ...c, [id]: (c[id] ?? 0) + n }));
  const change = (id: string, n: number) => setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? 0) + n) }));
  const buy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.project.trim()) return setBad(true);
    setPaid(total);
    setCart({});
    setOff(null);
    setCode("");
    setView("done");
  };

  const summary = (
    <dl className="flex flex-col gap-2 text-[14px]">
      <div className="flex justify-between"><dt>{tr("المجموع", "Subtotal")}</dt><dd className="num">{m(sub)}</dd></div>
      {less > 0 && <div className="flex justify-between font-medium text-[#0b6b4b]"><dt>{tr("الخصم", "Discount")}</dt><dd className="num">−{m(less)}</dd></div>}
      <div className="flex justify-between"><dt>{tr("التسليم", "Delivery")}</dt><dd>{tr("أونلاين", "Online")}</dd></div>
      <div className="flex justify-between border-t border-black/15 pt-2 text-[17px] font-semibold"><dt>{tr("الإجمالي", "Total")}</dt><dd className="num">{m(total)}</dd></div>
    </dl>
  );

  return (
    <Page
      overlay={
        <>
          <AnimatePresence>
            {bag && (
              <motion.div key="bag" className="absolute inset-0 z-40 flex justify-end bg-black/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setBag(false)}>
                <motion.section
                  aria-label={tr("السلة", "Cart")}
                  onClick={(e) => e.stopPropagation()}
                  initial={{ x: rtl ? "-100%" : "100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: rtl ? "-100%" : "100%" }}
                  transition={{ type: "spring", stiffness: 320, damping: 36 }}
                  className="flex h-full w-[88%] max-w-[400px] flex-col bg-white"
                >
                  <div className="flex items-center justify-between p-5">
                    <h2 className="text-[19px] font-semibold">{tr("سلتك", "Your cart")} <span className="num text-black/60">({count})</span></h2>
                    <button onClick={() => setBag(false)} aria-label={tr("إغلاق", "Close")} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/5"><X size={18} /></button>
                  </div>
                  {!count ? (
                    <p className="flex-1 px-5 text-[15px] text-black/65">{tr("السلة فاضية. أضف منتجاً وارجع هنا.", "Nothing here yet. Add a product to start.")}</p>
                  ) : (
                    <>
                      <ul className="flex-1 divide-y divide-black/10 overflow-y-auto px-5">
                        {lines.map((x) => (
                          <li key={x.id} className="flex gap-3 py-4">
                            <span className="relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-2xl"><GoodArt good={x.good} sizes="76px" /></span>
                            <div className="flex-1">
                              <p className="text-[14.5px] font-medium">{p(x.good.name)}</p>
                              <p className="text-[13px] text-black/65">{p(x.pack.name)}</p>
                              <p className="num text-[14px] text-black/65">{m(x.price * cart[x.id])}</p>
                              <div className="mt-1.5 flex items-center gap-1">
                                <button onClick={() => change(x.id, -1)} aria-label={tr("أقل", "Less")} className="flex h-8 w-8 items-center justify-center rounded-full bg-black/6">{cart[x.id] === 1 ? <Trash2 size={14} /> : <Minus size={14} />}</button>
                                <span className="num w-7 text-center text-[14px]">{cart[x.id]}</span>
                                <button onClick={() => change(x.id, 1)} aria-label={tr("أكثر", "More")} className="flex h-8 w-8 items-center justify-center rounded-full bg-black/6"><Plus size={14} /></button>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                      <div className="flex flex-col gap-4 border-t border-black/10 p-5">
                        <div>
                          <div className="flex gap-2">
                            <input className={input} dir="ltr" aria-label={tr("كود الخصم", "Discount code")} placeholder="DEMO10" value={code} onChange={(e) => { setCode(e.target.value); setOff(null); }} />
                            <button onClick={() => setOff(code.trim().toUpperCase() === "DEMO10")} className="rounded-xl border border-black/25 px-4 text-[14px] font-medium">{tr("طبّق", "Apply")}</button>
                          </div>
                          <p className={cx("mt-1.5 text-[12.5px]", off === false ? "text-bad" : "text-black/65")}>
                            {off ? tr("تم خصم 10%", "10% off applied") : off === false ? tr("الكود غير صحيح، جرّب DEMO10", "That code isn't valid. Try DEMO10") : tr("جرّب الكود DEMO10", "Try the code DEMO10")}
                          </p>
                        </div>
                        {summary}
                        <button onClick={() => { setBag(false); setView("checkout"); }} className="h-12 rounded-2xl text-[15px] font-semibold text-white" style={{ background: VIOLET }}>{tr("إتمام الشراء", "Check out")}</button>
                      </div>
                    </>
                  )}
                </motion.section>
              </motion.div>
            )}
          </AnimatePresence>
          {toastNode}
        </>
      }
    >
      <div style={{ color: INK }} className="min-h-full bg-white">
        <header className="sticky top-0 z-20 flex items-center gap-3 bg-white/95 px-5 py-4 backdrop-blur @3xl:px-9">
          <button onClick={() => setView("shop")} aria-label={tr("متجر نوفكس", "NOVIX store")} className="flex h-11 items-center"><Word className="text-[23px]" /></button>
          <label className="relative ms-auto hidden w-64 @3xl:block">
            <Search size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2" />
            <input className={cx(input, "ps-10")} placeholder={tr("ابحث عن خدمة", "Search services")} aria-label={tr("بحث", "Search")} value={q} onChange={(e) => { setQ(e.target.value); setView("shop"); }} />
          </label>
          <button onClick={() => setBag(true)} aria-label={`${tr("السلة", "Cart")} ${count}`} className="relative ms-auto flex h-11 w-11 items-center justify-center rounded-full text-white @3xl:ms-0" style={{ background: INK }}>
            <ShoppingBag size={18} />
            {count > 0 && <motion.span key={count} initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="num absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-violet px-1 text-[11.5px] font-bold text-white">{count}</motion.span>}
          </button>
        </header>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={view + (view === "product" ? open.id : "")} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="px-5 pb-20 @3xl:px-9">
            {view === "shop" && (
              <>
                {cat === "all" && !q && (
                  <button onClick={() => show(goods.find((x) => x.slug === "ecommerce-development") ?? goods[0])} className="group relative mb-7 block h-[300px] w-full overflow-hidden rounded-[28px] text-start @3xl:h-[360px]">
                    <Image src="/3d/v3/ecommerce-development/08.webp" alt="" fill sizes="1100px" className="object-cover object-[50%_52%] transition-transform duration-700 group-hover:scale-105" />
                    <span className="absolute inset-0 bg-gradient-to-t from-[#1b0a4a] via-[#1b0a4a]/60 via-40% to-transparent to-80%" />
                    <span className="absolute inset-x-6 bottom-6 text-white">
                      <span className="display block text-[30px] font-semibold @3xl:text-[44px]">{tr("متجرك يبدأ من نوفكس", "Your store starts with NOVIX")}</span>
                      <span className="mt-2 block text-[15px]">{tr("نصمّم. نطوّر. نؤتمت.", "Design. Develop. Automate.")}</span>
                    </span>
                  </button>
                )}
                <label className="relative mb-4 block @3xl:hidden">
                  <Search size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2" />
                  <input className={cx(input, "ps-10")} placeholder={tr("ابحث عن خدمة", "Search services")} aria-label={tr("بحث", "Search")} value={q} onChange={(e) => setQ(e.target.value)} />
                </label>
                <div className="mb-5 flex flex-wrap items-center gap-2">
                  {([["all", "الكل", "All"], ["stores", "مواقع ومتاجر", "Sites and stores"], ["intelligence", "ذكاء اصطناعي", "AI"], ["brand", "تصميم وهوية", "Design and brand"]] as const).map(([k, ar, en]) => (
                    <button key={k} aria-pressed={cat === k} onClick={() => setCat(k)} className={cx("h-10 rounded-full px-4 text-[14px] font-medium", cat === k ? "text-white" : "bg-black/5")} style={cat === k ? { background: INK } : undefined}>{tr(ar, en)}</button>
                  ))}
                  <select aria-label={tr("الترتيب", "Sort")} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="ms-auto h-10 rounded-full bg-black/5 px-3 text-[13.5px]">
                    <option value="pick">{tr("المقترح", "Featured")}</option>
                    <option value="low">{tr("الأقل سعراً", "Lowest price")}</option>
                    <option value="high">{tr("الأعلى سعراً", "Highest price")}</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-x-3.5 gap-y-6 @3xl:grid-cols-4 @3xl:gap-x-5">
                  {list.map((x) => (
                    <motion.article layout key={x.id} className="group">
                      <div className="relative overflow-hidden rounded-[22px]">
                        <button onClick={() => show(x)} className="relative block aspect-square w-full overflow-hidden" aria-label={p(x.name)}>
                          <GoodArt good={x} className="transition-transform duration-500 group-hover:scale-105" />
                        </button>
                        <button onClick={() => { add(first(x), 1); toast(tr("انضاف للسلة", "Added to your cart")); }} aria-label={`${tr("أضف للسلة", "Add to cart")}: ${p(x.name)}`} className="absolute bottom-2.5 end-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-lg transition-transform active:scale-90"><Plus size={18} /></button>
                      </div>
                      <h3 className="mt-2.5 text-[14.5px] font-medium">{p(x.name)}</h3>
                      <p className="num text-[14px] text-black/65">{from(x)}</p>
                    </motion.article>
                  ))}
                </div>
                {!list.length && <p className="py-10 text-[15px] text-black/65">{tr("ما لقينا خدمة بهذا الاسم.", "No service matches that name.")}</p>}
              </>
            )}

            {view === "product" && (
              <div className="grid gap-6 @3xl:grid-cols-2 @3xl:gap-12">
                <div className="relative aspect-square w-full overflow-hidden rounded-[28px]"><GoodArt good={open} sizes="720px" /></div>
                <div className="@3xl:py-6">
                  <button onClick={() => setView("shop")} className="inline-flex items-center gap-1.5 text-[14px] text-black/65"><ArrowLeft size={16} className="flip-rtl" /> {tr("كل الخدمات", "All services")}</button>
                  <h2 className="display mt-4 text-[32px] font-semibold @3xl:text-[40px]">{p(open.name)}</h2>
                  <p className="num mt-2 text-[22px] font-medium">{m(chosen.price)}{open.monthly && <span className="text-[15px] font-normal"> {tr("شهرياً", "a month")}</span>}</p>
                  <p className="mt-4 max-w-md text-[16px] leading-relaxed text-black/75">{p(open.tagline)}</p>
                  <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={tr("الباقة", "Package")}>
                    {open.packages.map((k, i) => <button key={k.id} aria-pressed={k === chosen} onClick={() => setPack(i)} className={cx("h-11 rounded-xl border-2 px-4 text-[14.5px] font-medium", k === chosen ? "border-violet bg-lav" : "border-black/12")}>{p(k.name)}</button>)}
                  </div>
                  <ul className="mt-5 flex flex-col gap-2 text-[14.5px]">{chosen.features[locale].slice(0, 4).map((x) => <li key={x} className="flex gap-2"><Check size={17} className="mt-0.5 shrink-0 text-violet" /> {x}</li>)}</ul>
                  <div className="mt-7 flex gap-3">
                    <div className="flex items-center rounded-2xl bg-black/5 px-1">
                      <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label={tr("أقل", "Less")} className="flex h-12 w-10 items-center justify-center"><Minus size={16} /></button>
                      <span className="num w-7 text-center font-medium">{qty}</span>
                      <button onClick={() => setQty(qty + 1)} aria-label={tr("أكثر", "More")} className="flex h-12 w-10 items-center justify-center"><Plus size={16} /></button>
                    </div>
                    <button onClick={() => { add(chosen.id, qty); setBag(true); }} className="h-12 flex-1 rounded-2xl text-[15px] font-semibold text-white" style={{ background: VIOLET }}>{tr("أضف للسلة", "Add to cart")}</button>
                  </div>
                  {!open.monthly && <p className="mt-5 flex items-center gap-2 text-[14px] text-black/70"><Timer size={17} /> {tr(`مدة التنفيذ ${chosen.deliveryDays} ${chosen.deliveryDays > 2 && chosen.deliveryDays < 11 ? "أيام" : "يوم"}`, `Ready in ${chosen.deliveryDays} days`)}</p>}
                </div>
              </div>
            )}

            {view === "checkout" && (
              <form onSubmit={buy} noValidate className="mx-auto grid max-w-4xl gap-8 pt-3 @3xl:grid-cols-[1fr_340px]">
                <div className="flex flex-col gap-4">
                  <h2 className="display text-[30px] font-semibold">{tr("إتمام الشراء", "Checkout")}</h2>
                  {(["name", "project"] as const).map((k) => (
                    <label key={k} className="flex flex-col gap-1.5 text-[14px] font-medium">
                      {k === "name" ? tr("الاسم", "Name") : tr("اسم المشروع", "Project name")}
                      <input className={input} value={form[k]} aria-invalid={bad && !form[k].trim()} onChange={(e) => setForm({ ...form, [k]: e.target.value })} placeholder={k === "name" ? tr("أي اسم للتجربة", "Any name will do") : tr("مثلاً: متجري الجديد", "e.g. My new store")} />
                      {bad && !form[k].trim() && <span role="alert" className="text-[12.5px] font-normal text-bad">{tr("املأ هذا الحقل للمتابعة", "Fill this in to continue")}</span>}
                    </label>
                  ))}
                  <fieldset className="flex flex-col gap-2">
                    <legend className="mb-2 text-[14px] font-medium">{tr("طريقة الدفع", "Payment")}</legend>
                    {([["card", "مدى أو بطاقة (تجريبي)", "mada or card (pretend)"], ["wallet", "محفظة نوفكس (تجريبي)", "NOVIX wallet (pretend)"]] as const).map(([k, ar, en]) => (
                      <label key={k} className={cx("flex h-13 cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3.5 text-[14.5px]", pay === k ? "border-current font-medium" : "border-black/20")}>
                        <input type="radio" name="demo-pay" checked={pay === k} onChange={() => setPay(k)} style={{ accentColor: INK }} /> {tr(ar, en)}
                      </label>
                    ))}
                  </fieldset>
                </div>
                <div className="h-fit rounded-[24px] bg-black/4 p-6">
                  {count ? summary : <p className="text-[14.5px]">{tr("السلة فاضية.", "Your cart is empty.")}</p>}
                  <button disabled={!count} className="mt-5 h-12 w-full rounded-2xl text-[15px] font-semibold text-white disabled:opacity-40" style={{ background: VIOLET }}>{tr("أكّد الطلب", "Place order")}</button>
                  <button type="button" onClick={() => setView("shop")} className="mt-3 w-full text-[14px] underline underline-offset-4">{tr("ارجع للمتجر", "Back to the shop")}</button>
                </div>
              </form>
            )}

            {view === "done" && (
              <div className="mx-auto max-w-md py-10 text-center">
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 16 }} className="mx-auto flex h-20 w-20 items-center justify-center rounded-full text-white" style={{ background: VIOLET }}><Check size={36} /></motion.span>
                <h2 className="display mt-6 text-[32px] font-semibold">{tr("وصلنا طلبك", "Order received")}</h2>
                <p className="mt-3 text-[15.5px] leading-relaxed text-black/75">{tr(`شكراً ${form.name}، استلمت نوفكس طلب «${form.project}» بقيمة ${m(paid)}.`, `Thanks ${form.name}. NOVIX has your ${m(paid)} order for ${form.project}.`)}</p>
                <ol className="mt-8 flex justify-between text-[12.5px]">
                  {[tr("استلمنا", "Received"), tr("التصميم", "Design"), tr("التطوير", "Build"), tr("التسليم", "Delivered")].map((x, i) => (
                    <li key={x} className="flex flex-1 flex-col items-center gap-2">
                      <motion.span initial={{ backgroundColor: "rgba(0,0,0,.12)" }} animate={{ backgroundColor: VIOLET }} transition={{ delay: 0.5 + i * 0.7 }} className="h-2.5 w-[86%] rounded-full" />
                      {x}
                    </li>
                  ))}
                </ol>
                <button onClick={() => setView("shop")} className="mt-9 h-12 rounded-2xl px-7 text-[15px] font-semibold text-white" style={{ background: INK }}>{tr("تسوّق مرة ثانية", "Shop again")}</button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </Page>
  );
}
