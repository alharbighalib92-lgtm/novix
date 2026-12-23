"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Bot, RotateCcw, SendHorizontal, SlidersHorizontal } from "lucide-react";
import { cx } from "@/lib/format";
import { input, PRODUCTS, useTr } from "./kit";

type Tone = "warm" | "formal" | "brief";
interface Memory { name?: string; order?: string; product?: string; wait?: "order" | "return" | "reason" }
interface Msg { id: number; me: boolean; text: string }

const norm = (s: string) => s.toLowerCase().replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
const NOT_A_NAME = new Set("ابي ابغي اريد عندي طلبت محتاج ابحث ما مو زعلان عميل جديد هنا not looking trying here a the new very so waiting having".split(" "));
const stem = (w: string) => w.replace(/^(وال|بال|لل|ال|ب)/, "");
const shipped = (n: string) => [...n].reduce((a, d) => a + +d, 0) % 3;

const ARABIC = /[\u0600-\u065f\u066a-\u06ef\u06fa-\u06ff]/;
const LATIN = /[a-z]/i;

/** One reply in the customer's own language, and what the bot learned from the message. */
function respond(raw: string, mem: Memory, tone: Tone, turn: number, arabicSoFar: boolean): { text: string; mem: Memory } {
  // A bare order number has no language, so the chat keeps the one it was in.
  const ar = ARABIC.test(raw) || (!LATIN.test(raw) && arabicSoFar);
  const say = (a: string, e: string) => (ar ? a : e);
  const q = norm(raw);
  const words = q.split(" ");
  const has = (...w: string[]) => w.some((x) => (x.length < 4 ? words.some((y) => y === x || stem(y) === x) : q.includes(x)));
  const next: Memory = { ...mem, wait: undefined };

  const told = raw.match(/(?:اسمي|معك|معاك|my name is|call me)\s+(\p{L}{2,20})/iu)?.[1] ?? (raw.trim().split(/\s+/).length <= 3 ? raw.match(/^(?:أنا|انا|i am|i['’]m)\s+(\p{L}{2,20})\.?$/iu)?.[1] : undefined);
  const newName = told && !NOT_A_NAME.has(norm(told)) ? told : undefined;
  if (newName) next.name = newName;
  const num = q.match(/(?:^|\D)(\d{4,6})(?!\d)/)?.[1];
  if (num) next.order = num;

  const dress = (body: string) => {
    if (tone === "brief") return body;
    if (tone === "formal") return turn % 2 ? `${body} ${say("يسعدنا خدمتك.", "We're glad to be of service.")}` : `${say(next.name ? `شكراً لتواصلك ${next.name}. ` : "شكراً لتواصلك. ", next.name ? `Thank you for contacting us, ${next.name}. ` : "Thank you for contacting us. ")}${body}`;
    const open = say(["أبشر", "ولا يهمك", "على راسي"][turn % 3], ["Sure thing", "No problem", "Of course"][turn % 3]);
    return `${open}${next.name ? say(` يا ${next.name}`, `, ${next.name}`) : ""}! ${body}`;
  };
  const out = (a: string, e: string) => ({ text: dress(say(a, e)), mem: next });
  /** For small talk and "I didn't get that": no eager opening words. */
  const plain = (a: string, e: string) => ({ text: say(a, e), mem: next });
  const track = (n: string) => out(
    [`طلبك ${n} يتجهز الحين، ويطلع من المستودع بكرة.`, `طلبك ${n} مع المندوب، ويوصلك اليوم قبل 8 مساءً.`, `طلبك ${n} تسلّم أمس الساعة 5:20 مساءً.`][shipped(n)],
    [`Order ${n} is being packed and leaves tomorrow.`, `Order ${n} is with the courier and arrives today before 8 pm.`, `Order ${n} was delivered yesterday at 5:20 pm.`][shipped(n)],
  );

  if (mem.wait === "reason") return { ...out(`سجّلت طلب الإرجاع للطلب ${mem.order}، والسبب: ${raw.trim()}. المندوب يستلمه خلال يومين، والمبلغ يرجع بعد الفحص.`, `Your return for order ${mem.order} is in, for this reason: ${raw.trim()}. A courier collects it within two days and the refund follows the check.`) };
  if (has("رقم طلبي", "وش طلبي", "my order number") && mem.order) return plain(`رقم طلبك ${mem.order}.`, `Your order number is ${mem.order}.`);
  if (has("وش اسمي", "تعرف اسمي", "ايش اسمي", "my name") && !newName) return mem.name ? plain(`اسمك ${mem.name}.`, `You're ${mem.name}.`) : plain("ما قلت لي اسمك للحين. وش اسمك؟", "You haven't told me yet. What's your name?");
  if (mem.wait === "return" && num) { next.wait = "reason"; return out(`لقيت الطلب ${num}. وش سبب الإرجاع؟`, `Found order ${num}. What's the reason for the return?`); }
  if (has("موظف", "انسان", "بشر", "شكوي", "human", "agent", "person", "complaint")) {
    const bits = [next.name && say(`الاسم ${next.name}`, `name ${next.name}`), next.order && say(`الطلب ${next.order}`, `order ${next.order}`)].filter(Boolean).join(say("، ", ", "));
    return out(`حوّلتك لموظف من فريق رفّ${bits ? `، وأعطيته ملخص المحادثة (${bits}) عشان ما تعيد كلامك` : ""}.`, `You're being passed to someone on the Raff team${bits ? `, with a summary (${bits}) so you won't have to repeat yourself` : ""}.`);
  }
  if (has("ارجع", "ارجاع", "استرجاع", "استبدال", "ابدل", "refund", "return", "exchange")) {
    if (next.order) { next.wait = "reason"; return out(`الإرجاع مجاني خلال 14 يوماً. وش سبب إرجاع الطلب ${next.order}؟`, `Returns are free within 14 days. Why are you returning order ${next.order}?`); }
    next.wait = "return";
    return out("الإرجاع مجاني خلال 14 يوماً. عطني رقم الطلب.", "Returns are free within 14 days. What's the order number?");
  }
  const item = PRODUCTS.find((x) => [...norm(x.name.ar).split(" "), ...norm(x.name.en).split(" ")].some((w) => w.length > 2 && !/^\d|and|pair|brass|بن$/.test(w) && q.split(" ").some((y) => stem(y) === stem(w) || (w.length > 3 && stem(y).startsWith(stem(w)) && stem(y).length - stem(w).length < 3)))) ?? (has("بن", "beans") ? PRODUCTS.find((x) => x.id === "beans") : undefined);
  const asksItem = has("بكم", "سعر", "سعره", "سعرها", "كم سعر", "متوفر", "متوفره", "price", "how much", "available", "stock");
  const about = item ?? (asksItem && mem.product && !has("شحن", "توصيل", "shipping", "delivery") ? PRODUCTS.find((x) => x.id === mem.product) : undefined);
  if (about) { next.product = about.id; return out(`${about.name.ar} بسعر ${about.price} ريال ومتوفرة عندنا. ${about.text.ar}`, `${about.name.en}: it costs SAR ${about.price} and it's in stock. ${about.text.en}`); }
  if (num || mem.wait === "order") return num ? track(num) : (next.wait = "order", out("أحتاج رقم الطلب، وهو من 4 إلى 6 أرقام. تلقاه في رسالة التأكيد.", "I need the order number. It has 4 to 6 digits and it's in your confirmation message."));
  if (has("وين طلبي", "طلبي", "الطلب", "تتبع", "متي يوصل", "ما وصل", "my order", "track", "where is", "arrive")) {
    if (next.order) return track(next.order);
    next.wait = "order";
    return out("عطني رقم الطلب وأشوفه لك.", "Give me the order number and I'll check.");
  }
  if (has("دفع", "ادفع", "مدي", "ابل باي", "تقسيط", "كاش", "الاستلام", "pay", "payment", "card", "cash")) return out("تقدر تدفع بمدى أو البطاقة أو Apple Pay أو عند الاستلام.", "You can pay with mada, card, Apple Pay or cash on delivery.");
  if (has("شحن", "توصيل", "توصلون", "shipping", "delivery", "ship")) return out("الشحن 20 ريال، ومجاني فوق 200 ريال. يوصل خلال يومين داخل المدن الرئيسية.", "Shipping is SAR 20, and free above SAR 200. It takes two days in the main cities.");
  if (has("دوام", "ساعات", "متي تفتحون", "مفتوح", "hours", "open")) return out("أنا موجود طول الوقت، والفريق من 9 صباحاً إلى 10 مساءً.", "I'm here all day, and the team is in from 9 am to 10 pm.");
  if (has("شكرا", "مشكور", "يعطيك", "تسلم", "thanks", "thank")) return plain("بالخدمة دائماً.", "Happy to help, any time.");
  if (newName) return plain(`تشرفنا يا ${newName}. كيف أخدمك اليوم؟`, `Nice to meet you, ${newName}. How can I help today?`);
  if (has("سلام", "مرحبا", "هلا", "اهلا", "هاي", "hello", "hi", "hey")) return plain("حياك في متجر رفّ. كيف أخدمك؟", "Welcome to Raff. How can I help?");
  return plain("ما فهمت عليك تماماً. أقدر أساعدك في تتبع طلب، أو إرجاع، أو سعر منتج، أو أحوّلك لموظف.", "I didn't quite get that. I can track an order, start a return, price a product or pass you to a person.");
}

/** A shop's customer service bot whose name and tone the visitor sets, with a view of what it remembers. */
export default function ChatbotDemo() {
  const { tr, p, locale } = useTr();
  const [name, setName] = useState(tr("رفيق", "Rafeeq"));
  const [tone, setTone] = useState<Tone>("warm");
  const [mem, setMem] = useState<Memory>({});
  const [log, setLog] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [open, setOpen] = useState(false);
  const seq = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" }); }, [log, typing]);

  const send = (raw: string) => {
    if (!raw.trim() || typing) return;
    const turn = log.filter((x) => x.me).length;
    const spoke = log.findLast((x) => x.me && (ARABIC.test(x.text) || LATIN.test(x.text)));
    const r = respond(raw, mem, tone, turn, spoke ? ARABIC.test(spoke.text) : locale === "ar");
    setText("");
    setOpen(false);
    setLog((l) => [...l, { id: ++seq.current, me: true, text: raw.trim() }]);
    setTyping(true);
    timer.current = setTimeout(() => { setTyping(false); setMem(r.mem); setLog((l) => [...l, { id: ++seq.current, me: false, text: r.text }]); }, 500 + Math.min(800, r.text.length * 6));
  };
  const reset = () => { if (timer.current) clearTimeout(timer.current); setTyping(false); setLog([]); setMem({}); };
  const tones: [Tone, string][] = [["warm", tr("ودّي", "Friendly")], ["formal", tr("رسمي", "Formal")], ["brief", tr("مختصر", "Brief")]];
  const product = PRODUCTS.find((x) => x.id === mem.product);
  const known: [string, string | undefined][] = [[tr("الاسم", "Name"), mem.name], [tr("رقم الطلب", "Order"), mem.order], [tr("المنتج", "Product"), product && p(product.name)]];
  const ideas = !log.length ? [tr("أنا نورة", "I'm Noura"), tr("وين طلبي؟", "Where is my order?"), tr("أبي أرجّع منتج", "I want to return something"), tr("بكم الدلّة؟", "How much is the dallah?")]
    : mem.wait === "order" || mem.wait === "return" ? ["4821", "7730"]
    : mem.wait === "reason" ? [tr("وصلني مكسور", "It arrived broken"), tr("المقاس غير مناسب", "Wrong size")]
    : [mem.name ? tr("وش اسمي؟", "What's my name?") : tr("اسمي فهد", "My name is Fahad"), mem.order ? tr("أبي أرجّع طلبي", "I want to return my order") : tr("وين طلبي؟", "Where is my order?"), tr("كلّمني موظف", "Talk to a person"), locale === "ar" ? "How much is shipping?" : "كم الشحن؟"];

  const settings = (
    <div className="flex flex-col gap-5">
      <label className="block text-[14px] font-medium">{tr("اسم الروبوت", "The bot's name")}<input className={cx(input, "mt-1.5")} maxLength={18} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <div><p className="text-[14px] font-medium">{tr("أسلوب الرد", "Tone")}</p><div className="mt-1.5 grid grid-cols-3 gap-1 rounded-2xl bg-white p-1">{tones.map(([k, n]) => <button key={k} onClick={() => setTone(k)} aria-pressed={tone === k} className={cx("h-10 rounded-xl text-[14px] font-medium", tone === k && "bg-[#1d2b26] text-white")}>{n}</button>)}</div></div>
      <div>
        <p className="text-[14px] font-medium">{tr("وش يتذكر عنك", "What it remembers")}</p>
        <dl className="mt-1.5 divide-y divide-black/10 rounded-2xl bg-white px-4" aria-live="polite">{known.map(([k, v]) => <div key={k} className="flex justify-between gap-3 py-2.5 text-[14px]"><dt className="text-black/60">{k}</dt><dd className={cx("num", v ? "font-medium" : "text-black/60")}>{v ?? tr("ما عرفه للحين", "Not yet")}</dd></div>)}</dl>
      </div>
      <p className="text-[13px] leading-relaxed text-black/65">{tr("يرد بلغتك، عربي أو إنجليزي. ردود النموذج جاهزة، وروبوت متجرك يتدرب على بياناتك.", "It answers in your language, Arabic or English. This model's answers are prepared; yours learns from your own data.")}</p>
    </div>
  );

  return (
    <div className="flex h-full bg-white">
      <aside className="hidden w-[330px] shrink-0 overflow-y-auto bg-[#e6f0ea] p-6 @3xl:block">{settings}</aside>
      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 bg-[#1d2b26] px-4 py-3.5 text-white">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#ffd166] text-black"><Bot size={22} /></span>
          <div className="min-w-0 flex-1"><h2 className="truncate text-[16.5px] font-semibold">{name.trim() || tr("روبوت رفّ", "Raff bot")}</h2><p className="truncate text-[13px] text-white/75">{tr("خدمة عملاء متجر رفّ", "Raff customer service")}</p></div>
          <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={tr("خصّص الروبوت", "Customise the bot")} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15 @3xl:hidden"><SlidersHorizontal size={19} /></button>
          <button onClick={reset} aria-label={tr("محادثة جديدة", "New chat")} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15"><RotateCcw size={18} /></button>
        </header>
        {open && <div className="absolute inset-x-0 top-[70px] z-10 max-h-[80%] overflow-y-auto bg-[#e6f0ea] p-5 shadow-xl @3xl:hidden">{settings}</div>}
        <div ref={box} className="flex-1 overflow-y-auto p-4 @3xl:p-6" aria-live="polite">
          <div className="mx-auto flex max-w-2xl flex-col gap-2.5">
            <p className="max-w-[86%] self-start rounded-[20px] rounded-es-md bg-[#e6f0ea] px-4 py-3 text-[15px] leading-relaxed">{tr(`حياك، أنا ${name.trim() || "روبوت رفّ"}. كيف أخدمك؟`, `Hi, I'm ${name.trim() || "the Raff bot"}. How can I help?`)}</p>
            {log.map((x) => <motion.p key={x.id} dir="auto" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={cx("max-w-[86%] rounded-[20px] px-4 py-3 text-[15px] leading-relaxed", x.me ? "self-end rounded-ee-md bg-[#1d2b26] text-white" : "bot self-start rounded-es-md bg-[#e6f0ea]")}>{x.text}</motion.p>)}
            {typing && <span className="flex w-fit gap-1.5 rounded-[20px] rounded-es-md bg-[#e6f0ea] px-5 py-4" aria-label={tr("يكتب", "Typing")}>{[0, 1, 2].map((i) => <motion.i key={i} animate={{ y: [0, -5, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.14 }} className="h-2 w-2 rounded-full bg-[#1d2b26]" />)}</span>}
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] @3xl:justify-center">{ideas.map((x) => <button key={x} onClick={() => send(x)} disabled={typing} className="h-10 shrink-0 rounded-full border border-black/20 px-4 text-[14px] hover:bg-black/5 disabled:opacity-50">{x}</button>)}</div>
        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="mx-auto flex w-full max-w-2xl gap-2 p-4 pt-3">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} aria-label={tr("رسالتك", "Your message")} placeholder={tr("اكتب رسالتك", "Write a message")} className="h-12 min-w-0 flex-1 rounded-full border border-black/25 px-5 text-[15px] focus:border-black focus:outline-none" />
          <button disabled={!text.trim() || typing} aria-label={tr("أرسل", "Send")} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1d2b26] text-white disabled:opacity-35"><SendHorizontal size={18} className="flip-rtl" /></button>
        </form>
      </div>
    </div>
  );
}
