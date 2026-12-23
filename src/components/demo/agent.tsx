"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Boxes, CalendarDays, Check, CircleStop, ListChecks, LoaderCircle, Mail, Minus, Plus, Route, SendHorizontal, Users, X } from "lucide-react";
import type { L } from "@/lib/types";
import { cx } from "@/lib/format";
import { Page, useTr, Word } from "./kit";

const l = (ar: string, en: string): L => ({ ar, en });
const DAYS = [l("الأحد", "Sunday"), l("الاثنين", "Monday"), l("الثلاثاء", "Tuesday"), l("الأربعاء", "Wednesday"), l("الخميس", "Thursday")];
const HOURS = [9, 10, 11, 13, 14, 15];
const hour = (h: number) => l(`${h > 12 ? h - 12 : h} ${h < 12 ? "ص" : "م"}`, `${h > 12 ? h - 12 : h} ${h < 12 ? "am" : "pm"}`);
const PEOPLE = [
  { id: "khaled", name: l("خالد", "Khaled"), role: l("مورد التغليف", "Packaging supplier"), re: /خالد|khal/i, busy: ["0-9", "0-10", "1-13", "2-9", "3-10"] },
  { id: "sara", name: l("سارة", "Sara"), role: l("مديرة التسويق", "Marketing manager"), re: /سار[ةه]|sara/i, busy: ["0-13", "1-9", "1-10", "3-14", "4-9"] },
  { id: "fahad", name: l("فهد", "Fahad"), role: l("المحاسب", "Accountant"), re: /فهد|fah/i, busy: ["0-11", "2-10", "2-11", "4-13"] },
];
interface Item { id: string; name: L; have: number; min: number; a: number; b: number; coming?: number }
interface World { cal: Record<string, { text: L; fresh?: boolean }>; stock: Item[]; out: { id: number; to: L; text: L }[]; todo: { id: number; text: L }[] }
const START: World = {
  cal: { "0-10": { text: l("اجتماع الفريق", "Team meeting") }, "1-9": { text: l("مراجعة", "Review") }, "1-14": { text: l("مكالمة", "Call") }, "2-13": { text: l("زيارة", "Visit") }, "3-9": { text: l("تدريب", "Training") } },
  stock: [
    { id: "cards", name: l("بطاقات نوفكس", "NOVIX cards"), have: 6, min: 20, a: 22, b: 19 },
    { id: "bags", name: l("أكياس نوفكس", "NOVIX bags"), have: 48, min: 30, a: 31, b: 33 },
    { id: "boxes", name: l("علب نوفكس", "NOVIX boxes"), have: 9, min: 15, a: 34, b: 38 },
  ],
  out: [],
  todo: [],
};
const INBOX = [
  { from: l("نورة", "Noura"), text: l("نموذج الطلب في موقعي ما يرسل وعندي إطلاق بكرة!", "The order form on my site won't send and I launch tomorrow!"), hot: true },
  { from: l("شركة جديدة", "A new company"), text: l("نبي عرض سعر لمتجر إلكتروني.", "We'd like a quote for an online store."), hot: false },
  { from: l("نشرة بريدية", "Newsletter"), text: l("خصومات نهاية الأسبوع", "Weekend deals"), hot: false },
];
type Tool = "plan" | "cal" | "mail" | "stock" | "people" | "todo";
const TOOL: Record<Tool, { icon: typeof Mail; name: L }> = {
  plan: { icon: Route, name: l("التخطيط", "Planning") },
  cal: { icon: CalendarDays, name: l("التقويم", "Calendar") },
  mail: { icon: Mail, name: l("البريد", "Mail") },
  stock: { icon: Boxes, name: l("المخزون", "Stock") },
  people: { icon: Users, name: l("جهات الاتصال", "Contacts") },
  todo: { icon: ListChecks, name: l("المهام", "Tasks") },
};
interface Step { id: number; tool: Tool; title: L; out?: L; state: "run" | "done" | "no" }
interface Ask { q: L; draft?: L; options: { label: L; value: string; main?: boolean }[]; answer: (v: string) => void }
const STOP = Symbol("stopped");

/** An agent that plans a task, works through it with a calendar, mail and stock, and asks before it acts. */
export default function AgentDemo() {
  const { tr, p, m } = useTr();
  const [world, setWorld] = useState(START);
  const [steps, setSteps] = useState<Step[]>([]);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [said, setSaid] = useState<{ task: string; end?: L } | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const now = useRef(world);
  const turn = useRef(0);
  const seq = useRef(0);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => () => void turn.current++, []);
  useEffect(() => { if (ask || said?.end) list.current?.lastElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [ask, said?.end, steps.length]);
  const change = (f: (w: World) => World) => { now.current = f(now.current); setWorld(now.current); };

  const start = async (task: string) => {
    const my = ++turn.current;
    const live = () => { if (turn.current !== my) throw STOP; };
    const pause = async (ms: number) => { await new Promise((r) => setTimeout(r, ms)); live(); };
    const step = async (tool: Tool, title: L, work: () => L, ms = 1000) => {
      const id = ++seq.current;
      setSteps((s) => [...s, { id, tool, title, state: "run" }]);
      await pause(ms);
      const out = work();
      setSteps((s) => s.map((x) => (x.id === id ? { ...x, out, state: "done" } : x)));
      await pause(280);
    };
    const choose = async (q: L, options: Ask["options"], draft?: L) => {
      const v = await new Promise<string>((answer) => setAsk({ q, options, draft, answer }));
      live();
      setAsk(null);
      return v;
    };
    const yes = (send: L) => [{ label: send, value: "yes", main: true }, { label: l("لا ترسل", "Don't send"), value: "no" }];
    const mail = async (to: L, body: L) => step("mail", l(`إرسال إلى ${to.ar}`, `Send to ${to.en}`), () => { change((w) => ({ ...w, out: [{ id: ++seq.current, to, text: body }, ...w.out] })); return l("انرسلت، وتلقاها في الصادر", "Sent. It's in the outbox"); }, 800);
    const end = (x: L) => setSaid({ task, end: x });

    setSteps([]);
    setAsk(null);
    setSaid({ task });
    setBusy(true);
    setText("");
    try {
      if (/مخزون|ناقص|اطلب|stock|restock|reorder/i.test(task) && !/اجتماع|موعد|meeting/i.test(task)) {
        await step("plan", l("أقسّم المهمة", "Break the task down"), () => l("أقرأ المخزون، أحدد الناقص، أقارن الموردين، ثم أجهز الطلب", "Read the stock, spot what's low, compare suppliers, prepare the order"));
        const low = () => now.current.stock.filter((x) => x.have + (x.coming ?? 0) < x.min);
        await step("stock", l("قراءة المخزون", "Read the stock"), () => (low().length ? l(`تحت الحد: ${low().map((x) => `${x.name.ar} (${x.have} من ${x.min})`).join("، ")}`, `Below the minimum: ${low().map((x) => `${x.name.en} (${x.have} of ${x.min})`).join(", ")}`) : l("كل المنتجات فوق الحد الأدنى", "Everything is above its minimum")));
        const need = low().map((x) => ({ ...x, qty: x.min * 2 - x.have - (x.coming ?? 0), best: Math.min(x.a, x.b), who: x.a <= x.b ? l("مورد أ", "Supplier A") : l("مورد ب", "Supplier B") }));
        if (!need.length) return end(l("ما فيه نقص، فما طلبت شي. نقّص أي منتج من القائمة وجرّب مرة ثانية.", "Nothing is low, so nothing was ordered. Lower an item in the list and try again."));
        await step("stock", l("مقارنة أسعار الموردين", "Compare supplier prices"), () => l(need.map((x) => `${x.name.ar}: ${x.who.ar} أرخص (${m(x.best)} بدل ${m(Math.max(x.a, x.b))})`).join("، "), need.map((x) => `${x.name.en}: ${x.who.en} is cheaper (${m(x.best)}, not ${m(Math.max(x.a, x.b))})`).join(", ")), 1300);
        const sum = need.reduce((n, x) => n + x.qty * x.best, 0);
        const body = l(`نرجو توريد: ${need.map((x) => `${x.name.ar} ${x.qty} حبة`).join("، ")}. الإجمالي ${m(sum)}.`, `Please supply: ${need.map((x) => `${x.qty} ${x.name.en}`).join(", ")}. Total ${m(sum)}.`);
        if ((await choose(l(`جهزت الطلب بقيمة ${m(sum)}. أرسله؟`, `The order is ready at ${m(sum)}. Send it?`), yes(l("أرسل الطلب", "Send the order")), body)) === "no") return end(l("وقفت قبل الإرسال، والمخزون ما تغيّر.", "Stopped before sending. The stock is unchanged."));
        await mail(l("الموردين", "the suppliers"), body);
        await step("stock", l("تحديث المخزون", "Update the stock"), () => { change((w) => ({ ...w, stock: w.stock.map((x) => { const n = need.find((y) => y.id === x.id); return n ? { ...x, coming: (x.coming ?? 0) + n.qty } : x; }) })); return l("سجلت الكميات القادمة", "Incoming quantities recorded"); }, 700);
        return end(l(`طلبت ${need.length === 1 ? "منتجاً واحداً" : need.length === 2 ? "منتجين" : `${need.length} منتجات`} بقيمة ${m(sum)}، والكميات في الطريق.`, `Ordered ${need.length} ${need.length > 1 ? "products" : "product"} for ${m(sum)}. They're on the way.`));
      }
      if (/رسائل|رساله|رسالة|بريد|ايميل|إيميل|inbox|messages|mail/i.test(task)) {
        await step("plan", l("أقسّم المهمة", "Break the task down"), () => l("أقرأ الوارد، أفرزه، أجهز رداً للمستعجل، وأحول الباقي لمهام", "Read the inbox, sort it, draft a reply to the urgent one, turn the rest into tasks"));
        await step("mail", l("قراءة الرسائل", "Read the messages"), () => l(INBOX.map((x) => `${x.from.ar}: ${x.text.ar}`).join("\n"), INBOX.map((x) => `${x.from.en}: ${x.text.en}`).join("\n")), 1300);
        await step("mail", l("فرزها حسب الأهمية", "Sort by importance"), () => l("مستعجلة: نورة. تحتاج متابعة: شركة جديدة. تتجاهل: النشرة البريدية", "Urgent: Noura. Follow up: a new company. Ignore: the newsletter"));
        const body = l("هلا نورة، معك نوفكس. فريقنا يشتغل على النموذج الحين، ونبلغك أول ما يرجع يرسل، قبل إطلاقك بكرة.", "Hi Noura, it's NOVIX. Our team is on the form now, and we'll tell you as soon as it sends again, before you launch tomorrow.");
        const ok = await choose(l("هذا ردي على نورة. أرسله؟", "Here's my reply to Noura. Send it?"), yes(l("أرسل الرد", "Send the reply")), body);
        if (ok === "yes") await mail(l("نورة", "Noura"), body);
        await step("todo", l("إضافة مهمة", "Add a task"), () => { change((w) => ({ ...w, todo: [{ id: ++seq.current, text: l("عرض سعر متجر إلكتروني لشركة جديدة", "Online store quote for a new company") }, ...w.todo] })); return l("أضفت عرض سعر المتجر", "Added the store quote"); }, 800);
        return end(ok === "yes" ? l("رديت على المستعجل، وسجلت عرض السعر كمهمة.", "The urgent one is answered and the quote is on your task list.") : l("ما أرسلت الرد، وسجلت عرض السعر كمهمة.", "The reply wasn't sent. The quote is on your task list."));
      }
      if (/اجتماع|موعد|احجز|رتب|رتّب|قابل|meet|book|schedule/i.test(task)) {
        const named = PEOPLE.find((x) => x.re.test(task));
        await step("plan", l("أقسّم المهمة", "Break the task down"), () => l("ألقى الشخص، أشوف الأوقات المشتركة، أحجز، ثم أجهز الدعوة", "Find the person, look for shared free time, book it, prepare the invite"));
        const id = named?.id ?? (await choose(l("مع مين الاجتماع؟", "Who is the meeting with?"), PEOPLE.map((x) => ({ label: x.name, value: x.id }))));
        const person = PEOPLE.find((x) => x.id === id)!;
        await step("people", l(`البحث عن ${person.name.ar}`, `Look up ${person.name.en}`), () => l(`${person.name.ar}، ${person.role.ar}، ${person.id}@example.com`, `${person.name.en}, ${person.role.en.toLowerCase()}, ${person.id}@example.com`), 800);
        const day = DAYS.findIndex((d) => new RegExp(`${d.ar.replace("الأ", "ال[أا]").replace("الاث", "ال[اإ]ث")}|${d.en}`, "i").test(task));
        let free: [number, number][] = [];
        await step("cal", l("مقارنة التقويمين", "Compare both calendars"), () => {
          const all = DAYS.flatMap((_, d) => HOURS.map((h) => [d, h] as [number, number])).filter(([d, h]) => !now.current.cal[`${d}-${h}`] && !person.busy.includes(`${d}-${h}`));
          const wanted = day >= 0 ? all.filter(([d]) => d === day) : all;
          free = wanted.length ? wanted : all;
          if (day < 0 || !wanted.length) free = DAYS.flatMap((_, d) => free.filter((x) => x[0] === d).slice(0, 1));
          free = free.slice(0, 3);
          if (!free.length) return l("ما فيه وقت مشترك هذا الأسبوع", "No shared time this week");
          return day >= 0 && !wanted.length ? l(`${DAYS[day].ar} مزدحم، ولقيت أوقاتاً في أيام ثانية`, `${DAYS[day].en} is full, but other days are open`) : l(`${all.length} وقتاً مشتركاً، هذي أقربها`, `${all.length} shared slots. These are the nearest`);
        }, 1300);
        if (!free.length) return end(l("تقويمك مليان هذا الأسبوع. فضّ وقتاً من التقويم وجرّب مرة ثانية.", "Your week is full. Free up a slot in the calendar and try again."));
        const [d, h] = (await choose(l("أي وقت يناسبك؟", "Which time suits you?"), free.map(([a, b]) => ({ label: l(`${DAYS[a].ar} ${hour(b).ar}`, `${DAYS[a].en} ${hour(b).en}`), value: `${a}-${b}` })))).split("-").map(Number);
        const when = l(`${DAYS[d].ar} الساعة ${hour(h).ar}`, `${DAYS[d].en} at ${hour(h).en}`);
        await step("cal", l("حجز الموعد", "Book the slot"), () => { change((w) => ({ ...w, cal: { ...w.cal, [`${d}-${h}`]: { text: l(`مع ${person.name.ar}`, `With ${person.name.en}`), fresh: true } } })); return when; }, 800);
        const body = l(`السلام عليكم ${person.name.ar}، أقترح نجتمع يوم ${when.ar} لمدة ساعة. يناسبك؟`, `Hi ${person.name.en}, could we meet on ${when.en} for an hour?`);
        if ((await choose(l(`أرسل الدعوة إلى ${person.name.ar}؟`, `Send the invite to ${person.name.en}?`), yes(l("أرسل الدعوة", "Send the invite")), body)) === "no") return end(l(`حجزت ${when.ar} في تقويمك، وما أرسلت الدعوة.`, `${when.en} is in your calendar. The invite wasn't sent.`));
        await mail(person.name, body);
        return end(l(`تم. اجتماعك مع ${person.name.ar} ${when.ar}، والدعوة وصلته.`.replace("وصلته", person.id === "sara" ? "وصلتها" : "وصلته"), `Done. You're meeting ${person.name.en} on ${when.en}, and the invite is out.`));
      }
      await step("plan", l("أفهم المهمة", "Understand the task"), () => l("المهمة خارج أدوات هذا النموذج", "This model has no tool for that"), 700);
      end(l("أدواتي هنا: تقويم وبريد ومخزون. جرّب: رتّب لي اجتماع مع سارة يوم الثلاثاء. وفي مشروعك نربط الوكيل بأدواتك أنت.", "My tools here are a calendar, mail and stock. Try: set up a meeting with Sara on Tuesday. In your project, the agent connects to your own tools."));
    } catch (e) {
      if (e !== STOP) throw e;
    } finally {
      if (turn.current === my) setBusy(false);
    }
  };
  const stop = () => {
    turn.current++;
    setBusy(false);
    setAsk(null);
    setSteps((s) => s.map((x) => (x.state === "run" ? { ...x, state: "no" } : x)));
    setSaid((x) => x && { ...x, end: l("وقفت المهمة. اللي تم قبل الإيقاف باقي مثل ما هو.", "Stopped. Anything finished before that stays as it is.") });
  };
  const ideas = [tr("رتّب لي اجتماع مع خالد", "Set up a meeting with Khaled"), tr("راجع المخزون واطلب الناقص", "Check the stock and reorder what's low"), tr("اقرأ رسائلي ورد على المستعجل", "Read my mail and answer the urgent one")];
  const card = "rounded-[22px] bg-white p-4";

  return (
    <Page className="bg-[#eceaf4]">
      <div className="grid min-h-full grid-cols-[minmax(0,1fr)] content-start gap-4 p-4 @4xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] @4xl:content-stretch @4xl:p-6">
        <section className="flex min-w-0 flex-col rounded-[26px] bg-ink p-5 text-white @4xl:p-6" aria-label={tr("الوكيل", "The agent")}>
          <Word ink="#fff" x="#8f5cff" className="mb-4 text-[19px]" />
          <h2 className="display text-[27px] font-semibold @4xl:text-[34px]">{tr("وش المهمة؟", "What's the task?")}</h2>
          <form onSubmit={(e) => { e.preventDefault(); if (text.trim() && !busy) void start(text.trim()); }} className="mt-4 flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={160} aria-label={tr("المهمة", "The task")} placeholder={tr("اكتب المهمة بكلامك", "Describe it in your own words")} className="h-12 min-w-0 flex-1 rounded-2xl bg-white/14 px-4 text-[15px] text-white placeholder:text-white/65 focus:outline-none focus:ring-2 focus:ring-violet" />
            {busy ? <button type="button" onClick={stop} className="flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-white px-4 text-[14.5px] font-medium text-black"><CircleStop size={18} /> {tr("أوقف", "Stop")}</button> : <button disabled={!text.trim()} aria-label={tr("ابدأ", "Start")} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet disabled:opacity-45"><SendHorizontal size={18} className="flip-rtl" /></button>}
          </form>
          {!busy && <div className="mt-3 flex flex-wrap gap-2">{ideas.map((x) => <button key={x} onClick={() => void start(x)} className="min-h-10 rounded-2xl bg-white/14 px-4 py-2 text-start text-[14px] hover:bg-white/25">{x}</button>)}</div>}
          <div ref={list} className="mt-6 flex flex-1 flex-col" aria-live="polite">
            {said && <p className="mb-5 w-fit max-w-full rounded-2xl bg-violet px-4 py-2.5 text-[15px]">{said.task}</p>}
            <ol>
              {steps.map((s, i) => {
                const T = TOOL[s.tool];
                return (
                  <motion.li key={s.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative flex gap-3.5 pb-5">
                    {i < steps.length - 1 && <span className="absolute bottom-0 start-[17px] top-10 w-0.5 bg-white/20" />}
                    <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", s.state === "done" ? "bg-white text-black" : "bg-white/20")}>{s.state === "run" ? <LoaderCircle size={17} className="animate-spin" /> : s.state === "no" ? <X size={17} /> : <T.icon size={17} />}</span>
                    <div className="min-w-0 pt-1"><p className="text-[15.5px] font-medium">{p(s.title)} <span className="text-[13px] font-normal text-white/65">{p(T.name)}</span></p>{s.out && <p className="mt-1 whitespace-pre-line text-[14px] leading-relaxed text-white/80">{p(s.out)}</p>}</div>
                  </motion.li>
                );
              })}
            </ol>
            {ask && (
              <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="rounded-[20px] bg-white p-4 text-black">
                <p className="text-[16px] font-semibold">{p(ask.q)}</p>
                {ask.draft && <p className="mt-2 rounded-xl bg-black/5 p-3 text-[14.5px] leading-relaxed">{p(ask.draft)}</p>}
                <div className="mt-3 flex flex-wrap gap-2">{ask.options.map((o) => <button key={o.value} onClick={() => ask.answer(o.value)} className={cx("h-11 rounded-full px-5 text-[14.5px] font-medium", o.main ? "bg-violet text-white" : "bg-black/8 hover:bg-black/15")}>{p(o.label)}</button>)}</div>
              </motion.div>
            )}
            {said?.end && <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2.5 rounded-[20px] bg-white/14 p-4 text-[15px] font-medium leading-relaxed"><Check size={19} className="mt-0.5 shrink-0" /> {p(said.end)}</motion.p>}
          </div>
        </section>

        <section className="flex min-w-0 flex-col gap-3" aria-label={tr("أدوات الوكيل", "The agent's tools")}>
          <div className={card}>
            <h3 className="flex items-center gap-2 text-[15.5px] font-semibold"><CalendarDays size={17} /> {tr("تقويمك", "Your calendar")}</h3>
            <p className="mt-0.5 text-[13px] text-black/65">{tr("اضغط أي وقت تشغله أو تفضيه", "Press any slot to block it or free it")}</p>
            <div className="mt-3 grid grid-cols-[38px_repeat(5,minmax(0,1fr))] gap-1 text-center text-[11.5px]">
              <span />{DAYS.map((d) => <span key={d.en} className="truncate pb-1 font-medium">{p(d).replace(/^ال/, "").slice(0, tr("a", "b") === "a" ? 9 : 3)}</span>)}
              {HOURS.map((h) => [<span key={h} className="num flex items-center justify-center text-black/65">{p(hour(h))}</span>, ...DAYS.map((d, i) => {
                const e = world.cal[`${i}-${h}`];
                return <button key={`${i}-${h}`} disabled={busy} aria-pressed={!!e} aria-label={`${p(d)} ${p(hour(h))}${e ? `، ${p(e.text)}` : ""}`} onClick={() => change((w) => { const cal = { ...w.cal }; if (e) delete cal[`${i}-${h}`]; else cal[`${i}-${h}`] = { text: l("مشغول", "Busy") }; return { ...w, cal }; })} className={cx("h-9 overflow-hidden rounded-lg px-1 leading-tight transition-colors", e?.fresh ? "bg-violet font-medium text-white" : e ? "bg-[#d9d3ee]" : "bg-black/4 hover:bg-black/10")}><span className="line-clamp-2">{e && p(e.text)}</span></button>;
              })])}
            </div>
          </div>
          <div className={card}>
            <h3 className="flex items-center gap-2 text-[15.5px] font-semibold"><Boxes size={17} /> {tr("مخزون نوفكس", "NOVIX stock")}</h3>
            <ul className="mt-2 divide-y divide-black/10">
              {world.stock.map((x) => {
                const set = (n: number) => change((w) => ({ ...w, stock: w.stock.map((y) => (y.id === x.id ? { ...y, have: Math.max(0, y.have + n) } : y)) }));
                return (
                  <li key={x.id} className="flex items-center gap-2 py-2 text-[14.5px]">
                    <span className="min-w-0 flex-1"><span className="block truncate font-medium">{p(x.name)}</span><span className={cx("num text-[13px]", x.have + (x.coming ?? 0) < x.min ? "font-medium text-bad" : "text-black/65")}>{tr("الحد الأدنى", "Minimum")} {x.min}{x.coming ? tr(`، ${x.coming} في الطريق`, `, ${x.coming} on the way`) : ""}</span></span>
                    <button disabled={busy || !x.have} onClick={() => set(-5)} aria-label={tr(`أنقص ${x.name.ar}`, `Fewer ${x.name.en}`)} className="flex h-9 w-9 items-center justify-center rounded-full bg-black/6 disabled:opacity-35"><Minus size={15} /></button>
                    <span className="num w-8 text-center text-[17px] font-semibold">{x.have}</span>
                    <button disabled={busy} onClick={() => set(5)} aria-label={tr(`زد ${x.name.ar}`, `More ${x.name.en}`)} className="flex h-9 w-9 items-center justify-center rounded-full bg-black/6 disabled:opacity-35"><Plus size={15} /></button>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className={cx(card, "grid gap-4 @4xl:grid-cols-2")}>
            <div><h3 className="flex items-center gap-2 text-[15.5px] font-semibold"><Mail size={17} /> {tr("الصادر", "Outbox")}</h3>{world.out.length ? <ul className="mt-2 flex flex-col gap-2">{world.out.map((x) => <motion.li key={x.id} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl bg-lav p-3 text-[13.5px] leading-relaxed"><b className="font-semibold">{p(x.to)}</b><br />{p(x.text)}</motion.li>)}</ul> : <p className="mt-2 text-[13.5px] text-black/65">{tr("ما انرسل شي للحين", "Nothing sent yet")}</p>}</div>
            <div><h3 className="flex items-center gap-2 text-[15.5px] font-semibold"><ListChecks size={17} /> {tr("مهامك", "Your tasks")}</h3>{world.todo.length ? <ul className="mt-2 flex flex-col gap-2">{world.todo.map((x) => <motion.li key={x.id} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}><button onClick={() => change((w) => ({ ...w, todo: w.todo.filter((y) => y.id !== x.id) }))} className="flex min-h-11 w-full items-center gap-2 rounded-xl bg-lav p-3 text-start text-[13.5px]"><span className="h-5 w-5 shrink-0 rounded-full border-2 border-violet" /> {p(x.text)}</button></motion.li>)}</ul> : <p className="mt-2 text-[13.5px] text-black/65">{tr("القائمة فاضية", "The list is empty")}</p>}</div>
          </div>
        </section>
      </div>
    </Page>
  );
}
