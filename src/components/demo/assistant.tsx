"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { RotateCcw, SendHorizontal, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Service } from "@/lib/types";
import { cx } from "@/lib/format";
import { useTr } from "./kit";

const norm = (s: string) =>
  s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\p{N}\s%]/gu, " ").replace(/\s+/g, " ").trim();

/** Words that point to each service, by slug. */
const WORDS: Record<string, string[]> = {
  "salla-store": ["سله", "salla"],
  "zid-store": ["زد", "zid"],
  "shopify-store": ["شوبيفاي", "شوبي", "shopify"],
  "ecommerce-development": ["متجر", "متاجر", "store", "shop", "ecommerce"],
  "website-development": ["موقع", "مواقع", "website", "site"],
  "ai-automation": ["اتمته", "automation", "automate", "workflow"],
  "ai-solutions": ["ذكاء", "شات بوت", "بوت", "مساعد", "ai", "chatbot", "assistant"],
  "ui-ux-design": ["واجهات", "واجهه", "تطبيق", "ui", "ux", "app"],
  "brand-identity": ["هويه", "شعار", "لوقو", "logo", "brand"],
  "landing-pages": ["هبوط", "landing"],
  "website-maintenance": ["صيانه", "maintenance"],
};
const has = (q: string, words: string[]) => words.some((w) => (w.length <= 3 ? ` ${q} `.includes(` ${w} `) || (/[\u0600-\u06FF]/.test(w) && ` ${q} `.includes(` ال${w} `)) : q.includes(w)));

interface Msg { id: number; me: boolean; text: string }
type Tr = ReturnType<typeof useTr>;

/** Answers from prepared knowledge and the live catalogue, so prices are always today's. */
function answer(raw: string, last: Service | undefined, services: Service[], { tr, p, m }: Tr): { text: string; about?: Service } {
  const q = norm(raw);
  const slug = Object.keys(WORDS).find((k) => has(q, WORDS[k]) && services.some((s) => s.slug === k));
  const svc = services.find((s) => s.slug === slug);
  const topic = svc ?? last;
  const price = has(q, ["سعر", "اسعار", "بكم", "كم يكلف", "تكلف", "تكلفه", "باقه", "باقات", "price", "cost", "how much", "package"]);
  const time = has(q, ["مده", "متي", "كم يوم", "يستغرق", "تاخذ", "ياخذ", "يجهز", "تسليم", "how long", "take", "deliver", "days", "when"]);
  const monthly = topic?.slug === "website-maintenance";

  if (has(q, ["الدفع", "ادفع", "تحويل", "مدي", "pay", "transfer"]) && !price) return { text: tr("تختار طريقة الدفع في آخر خطوة من الطلب: من محفظة NOVIX أو بالتحويل البنكي، والبطاقة وApple Pay متى ما كانت مفعّلة.", "You choose how to pay in the last step of your order: your NOVIX wallet or a bank transfer, and card or Apple Pay whenever they're switched on.") };
  if (has(q, ["استرجاع", "استرجع", "استرداد", "ارجاع", "فلوسي", "الغاء", "الغي", "refund", "cancel"])) return { text: tr("كل التفاصيل في صفحة سياسة الاسترجاع آخر الموقع. وإذا عندك طلب قائم، راسل الفريق من محادثة طلبك.", "It's all on our refund policy page, linked at the bottom of the site. For a live order, message the team in your order chat.") };
  if (has(q, ["تتبع", "اتابع", "متابعه", "طلبي", "طلباتي", "حاله الطلب", "track", "my order"])) return { text: tr("ادخل حسابك ثم «طلباتي»، تشوف مرحلة مشروعك ونسبة الإنجاز والمحادثة مع الفريق.", "Open your account, then My orders. You'll see your project's stage, its progress and the chat with the team.") };
  if (has(q, ["تواصل", "اكلم", "رقم", "واتساب", "موظف", "انسان", "contact", "whatsapp", "phone", "human", "person"])) return { text: tr("أكيد. كلّم الفريق على \u2066053\u00a0511\u00a09090\u2069 أو اكتب من صفحة «تواصل معنا».", "Of course. Reach the team on \u2066053\u00a0511\u00a09090\u2069 or through the Contact page.") };
  if (topic?.packages.length && (price || time)) {
    const rows = topic.packages.map((k) => `${p(k.name)}: ${price ? m(k.price) + (monthly ? tr(" شهرياً", " a month") : "") : ""}${price && time ? "، " : ""}${time && !monthly ? tr(`${k.deliveryDays} ${k.deliveryDays > 2 && k.deliveryDays < 11 ? "أيام" : "يوم"}`, `${k.deliveryDays} days`) : ""}`);
    if (time && !price && monthly) return { text: tr("الصيانة اشتراك شهري، وتبدأ بعد تأكيد الطلب.", "Maintenance is a monthly plan that starts once your order is confirmed."), about: topic };
    return { text: `${price ? tr(`باقات ${p(topic.name)}:`, `${p(topic.name)} packages:`) : tr(`مدة تسليم ${p(topic.name)}:`, `Delivery for ${p(topic.name)}:`)}\n${rows.join("\n")}`, about: topic };
  }
  if (svc) return { text: `${p(svc.description)}\n\n${tr("تبي تعرف الأسعار أو مدة التسليم؟", "Would you like the prices or the delivery time?")}`, about: svc };
  if (price) return { text: tr("أي خدمة تقصد؟ مثلاً: موقع، متجر، هوية، أو صفحة هبوط.", "Which service do you mean? For example a website, a store, a brand or a landing page.") };
  if (time) return { text: tr("المدة تختلف حسب الخدمة. اكتب اسم الخدمة وأعطيك مدة كل باقة.", "It depends on the service. Name one and I'll list the time for each package.") };
  if (has(q, ["خدمات", "وش عندكم", "وش تسوون", "تقدمون", "services", "what do you"])) return { text: `${tr("هذي خدماتنا:", "Here's what we do:")}\n${services.map((s) => p(s.name)).join("\n")}` };
  if (has(q, ["شكرا", "مشكور", "يعطيك", "thanks", "thank"])) return { text: tr("العفو، بالخدمة دائماً.", "You're welcome, any time.") };
  if (has(q, ["سلام", "مرحبا", "هلا", "اهلا", "hello", "hi", "hey"])) return { text: tr("هلا وغلا! اسألني عن أي خدمة: السعر، المدة، أو وش تشمل.", "Hello! Ask me about any service: its price, how long it takes or what it covers.") };
  return { text: tr("ما عندي جواب جاهز لهذا السؤال. جرّب تسألني عن الخدمات أو الأسعار أو مدة التسليم، أو كلّم الفريق على \u2066053\u00a0511\u00a09090\u2069.", "I don't have a prepared answer for that. Try asking about services, prices or delivery, or call the team on \u2066053\u00a0511\u00a09090\u2069.") };
}

export default function AssistantDemo() {
  const all = useTr();
  const { tr } = all;
  const raw = useStore((s) => s.services);
  const services = raw.filter((s) => s.active).sort((a, b) => a.sort - b.sort);
  const [log, setLog] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const about = useRef<Service | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const seq = useRef(0);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  useEffect(() => {
    const box = end.current?.parentElement;
    box?.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
  }, [log, typing]);

  const ask = (q: string) => {
    if (!q.trim() || typing) return;
    setText("");
    setLog((l) => [...l, { id: ++seq.current, me: true, text: q.trim() }]);
    setTyping(true);
    const a = answer(q, about.current, services, all);
    if (a.about) about.current = a.about;
    timer.current = setTimeout(() => { setTyping(false); setLog((l) => [...l, { id: ++seq.current, me: false, text: a.text }]); }, 550 + Math.min(900, a.text.length * 5));
  };
  const ideas = [tr("بكم متجر سلة؟", "How much is a Salla store?"), tr("كم تأخذون عشان تسوون موقع؟", "How long does a website take?"), tr("وش خدماتكم؟", "What services do you have?"), tr("كيف أتابع طلبي؟", "How do I track my order?")];

  return (
    <div className="flex h-full flex-col bg-white">
      <header className="flex items-center gap-3 border-b border-black/10 px-5 py-4">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-violet text-white"><Sparkles size={20} /></span>
        <div className="flex-1"><h2 className="text-[16.5px] font-semibold">{tr("مساعد NOVIX", "NOVIX assistant")}</h2><p className="text-[13px] text-graphite">{tr("نموذج بردود جاهزة وأسعار مباشرة من الموقع", "Prepared answers, with live prices from this site")}</p></div>
        <button onClick={() => { setLog([]); about.current = undefined; }} aria-label={tr("محادثة جديدة", "New chat")} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5"><RotateCcw size={18} /></button>
      </header>
      <div className="flex-1 overflow-y-auto" aria-live="polite">
        <div className="mx-auto flex max-w-2xl flex-col gap-3 p-5">
          {!log.length && (
            <div className="pt-6">
              <h3 className="display text-[28px] font-semibold @3xl:text-[38px]">{tr("وش تبي تعرف؟", "What would you like to know?")}</h3>
              <div className="mt-6 grid gap-2 @3xl:grid-cols-2">{ideas.map((x) => <button key={x} onClick={() => ask(x)} className="rounded-2xl bg-lav px-5 py-4 text-start text-[15px] font-medium transition-colors hover:bg-lav-2">{x}</button>)}</div>
            </div>
          )}
          {log.map((x) => (
            <motion.p key={x.id} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={cx("max-w-[86%] whitespace-pre-line rounded-[22px] px-4.5 py-3 text-[15px] leading-relaxed", x.me ? "self-end rounded-ee-md bg-violet text-white" : "self-start rounded-es-md bg-mist")}>{x.text}</motion.p>
          ))}
          {typing && <span className="flex w-fit gap-1.5 rounded-[22px] rounded-es-md bg-mist px-5 py-4" aria-label={tr("يكتب", "Typing")}>{[0, 1, 2].map((i) => <motion.i key={i} animate={{ y: [0, -5, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.14 }} className="h-2 w-2 rounded-full bg-violet" />)}</span>}
        </div>
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="mx-auto flex w-full max-w-2xl gap-2 p-4">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} aria-label={tr("سؤالك", "Your question")} placeholder={tr("اكتب سؤالك هنا", "Type your question")} className="h-13 min-w-0 flex-1 rounded-full border border-black/20 px-5 text-[15px] focus:border-violet focus:outline-none" />
        <button disabled={!text.trim() || typing} aria-label={tr("أرسل", "Send")} className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-ink text-white disabled:opacity-35"><SendHorizontal size={19} className="flip-rtl" /></button>
      </form>
    </div>
  );
}
