"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { RotateCcw, SendHorizontal, SlidersHorizontal } from "lucide-react";
import { Mark } from "@/components/site/logo";
import { cx } from "@/lib/format";
import { hasWord, input, SERVICE_WORDS, useGoods, useTr, type Good } from "./kit";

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
function respond(raw: string, mem: Memory, tone: Tone, turn: number, arabicSoFar: boolean, goods: Good[]): { text: string; mem: Memory } {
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
    [`طلبك ${n} في مرحلة التصميم، وبعدها التطوير.`, `طلبك ${n} في مرحلة التطوير، وبعدها ترسل لك نوفكس نسخة للمراجعة.`, `طلبك ${n} تسلّم، وضمانه 30 يوماً من التسليم.`][shipped(n)],
    [`Order ${n} is in design. Development comes next.`, `Order ${n} is in development. NOVIX will send you a version to review next.`, `Order ${n} is delivered, with a 30-day warranty from that date.`][shipped(n)],
  );

  if (mem.wait === "reason") return { ...out(`سجّلت طلب إلغاء ${mem.order}، والسبب: ${raw.trim()}. فريق نوفكس يرد عليك خلال يومي عمل.`, `Your request to cancel order ${mem.order} is in, for this reason: ${raw.trim()}. The NOVIX team replies within two business days.`) };
  if (has("رقم طلبي", "وش طلبي", "my order number") && mem.order) return plain(`رقم طلبك ${mem.order}.`, `Your order number is ${mem.order}.`);
  if (has("وش اسمي", "تعرف اسمي", "ايش اسمي", "my name") && !newName) return mem.name ? plain(`اسمك ${mem.name}.`, `You're ${mem.name}.`) : plain("ما قلت لي اسمك للحين. وش اسمك؟", "You haven't told me yet. What's your name?");
  if (mem.wait === "return" && num) { next.wait = "reason"; return out(`لقيت الطلب ${num}. وش سبب الإلغاء؟`, `Found order ${num}. Why would you like to cancel?`); }
  if (has("موظف", "انسان", "بشر", "شكوي", "human", "agent", "person", "complaint")) {
    const bits = [next.name && say(`الاسم ${next.name}`, `name ${next.name}`), next.order && say(`الطلب ${next.order}`, `order ${next.order}`)].filter(Boolean).join(say("، ", ", "));
    return out(`حوّلتك لموظف من فريق نوفكس${bits ? `، وأعطيته ملخص المحادثة (${bits}) عشان ما تعيد كلامك` : ""}.`, `You're being passed to someone on the NOVIX team${bits ? `, with a summary (${bits}) so you won't have to repeat yourself` : ""}.`);
  }
  if (has("الغي", "الغاء", "ارجع", "ارجاع", "استرجاع", "استرد", "استرداد", "فلوسي", "refund", "return", "cancel")) {
    if (next.order) { next.wait = "reason"; return out(`قبل بدء العمل يرجع لك المبلغ كاملاً، وفي مرحلة الاكتشاف أو التصميم 75% منه. وش سبب إلغاء الطلب ${next.order}؟`, `You get a full refund before work starts, and 75% during discovery or design. Why would you like to cancel order ${next.order}?`); }
    next.wait = "return";
    return out("قبل بدء العمل يرجع لك المبلغ كاملاً، وفي مرحلة الاكتشاف أو التصميم 75% منه. عطني رقم الطلب.", "You get a full refund before work starts, and 75% during discovery or design. What's the order number?");
  }
  const said = q.replace(/مساعده/g, " ");
  const slug = Object.keys(SERVICE_WORDS).find((k) => hasWord(said, SERVICE_WORDS[k]) && goods.some((g) => g.slug === k));
  const item = goods.find((x) => x.slug === slug);
  const asksItem = has("بكم", "سعر", "سعره", "سعرها", "كم سعر", "مده", "كم يوم", "كم ياخذ", "price", "how much", "how long", "cost");
  const about = item ?? (asksItem && mem.product ? goods.find((x) => x.id === mem.product) : undefined);
  if (about) {
    next.product = about.id;
    const n = about.price.toLocaleString("en-US"), d = about.days;
    if (about.openPrice) return out(`${about.name.ar} تبدأ من ${n} ريال، والسعر النهائي نحدده بعد ما نراجع فكرتك. ${about.tagline.ar}`, `${about.name.en} starts at SAR ${n}, and we set the final price after reviewing your idea. ${about.tagline.en}`);
    return about.monthly
      ? out(`${about.name.ar} تبدأ من ${n} ريال شهرياً. ${about.tagline.ar}`, `${about.name.en} starts at SAR ${n} a month. ${about.tagline.en}`)
      : out(`${about.name.ar}: أول باقة بـ ${n} ريال وتجهز خلال ${d} ${d > 2 && d < 11 ? "أيام" : "يوماً"}. ${about.tagline.ar}`, `${about.name.en}: the first package is SAR ${n} and takes ${d} days. ${about.tagline.en}`);
  }
  if (asksItem) return plain("أي خدمة تقصد؟ مثلاً: موقع، متجر، هوية بصرية أو صفحة هبوط.", "Which service do you mean? For example a website, a store, a brand identity or a landing page.");
  if (num || mem.wait === "order") return num ? track(num) : (next.wait = "order", out("أحتاج رقم الطلب، وهو من 4 إلى 6 أرقام. تلقاه في حسابك تحت «طلباتي».", "I need the order number. It has 4 to 6 digits and it's in your account under My orders."));
  if (has("وين طلبي", "طلبي", "الطلب", "تتبع", "متي يخلص", "وين وصل", "my order", "track", "where is", "arrive")) {
    if (next.order) return track(next.order);
    next.wait = "order";
    return out("عطني رقم الطلب وأشوفه لك.", "Give me the order number and I'll check.");
  }
  if (has("دفع", "ادفع", "مدي", "ابل باي", "تقسيط", "كاش", "تحويل", "المحفظه", "محفظه", "pay", "payment", "card", "wallet", "transfer")) return out("تدفع من محفظة نوفكس أو بالتحويل البنكي، والبطاقة وApple Pay متى ما كانت مفعّلة.", "You can pay from your NOVIX wallet or by bank transfer, and by card or Apple Pay whenever they're switched on.");
  if (has("شحن", "توصيل", "تسليم", "shipping", "delivery", "deliver")) return out("كل شي يتسلّم أونلاين، ومدة التنفيذ مكتوبة على كل باقة. عن أي خدمة تسأل؟", "Everything is delivered online, and each package shows how long it takes. Which service is it for?");
  if (has("خدمات", "خدماتكم", "وش عندكم", "services")) return plain(`هذي خدمات نوفكس: ${goods.map((x) => x.name.ar).join("، ")}.`, `NOVIX does: ${goods.map((x) => x.name.en).join(", ")}.`);
  if (has("ضمان", "warranty")) return out("نصلح مجاناً أي خلل تبلغنا به خلال 30 يوماً من التسليم.", "We fix any bug free if you report it within 30 days of delivery.");
  if (has("دوام", "ساعات", "متي تفتحون", "مفتوح", "hours", "open")) return out("أنا موجود طول الوقت، وتقدر تكلّم الفريق على \u2066053\u00a0511\u00a09090\u2069.", "I'm here all day, and you can reach the team on \u2066053\u00a0511\u00a09090\u2069.");
  if (has("شكرا", "مشكور", "يعطيك", "تسلم", "thanks", "thank")) return plain("بالخدمة دائماً.", "Happy to help, any time.");
  if (newName) return plain(`تشرفنا يا ${newName}. كيف أخدمك اليوم؟`, `Nice to meet you, ${newName}. How can I help today?`);
  if (has("سلام", "مرحبا", "هلا", "اهلا", "هاي", "hello", "hi", "hey")) return plain("حياك في نوفكس. كيف أخدمك؟", "Welcome to NOVIX. How can I help?");
  return plain("ما فهمت عليك تماماً. أقدر أساعدك في تتبع طلب، أو إلغائه، أو سعر خدمة، أو أحوّلك لموظف.", "I didn't quite get that. I can track an order, cancel one, price a service or pass you to a person.");
}

/** The NOVIX customer service bot, whose name and tone the visitor sets, with a view of what it remembers. */
export default function ChatbotDemo() {
  const { tr, p, locale } = useTr();
  const goods = useGoods();
  const [name, setName] = useState(tr("مساعد نوفكس", "NOVIX assistant"));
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
    const r = respond(raw, mem, tone, turn, spoke ? ARABIC.test(spoke.text) : locale === "ar", goods);
    setText("");
    setOpen(false);
    setLog((l) => [...l, { id: ++seq.current, me: true, text: raw.trim() }]);
    setTyping(true);
    timer.current = setTimeout(() => { setTyping(false); setMem(r.mem); setLog((l) => [...l, { id: ++seq.current, me: false, text: r.text }]); }, 500 + Math.min(800, r.text.length * 6));
  };
  const reset = () => { if (timer.current) clearTimeout(timer.current); setTyping(false); setLog([]); setMem({}); };
  const tones: [Tone, string][] = [["warm", tr("ودّي", "Friendly")], ["formal", tr("رسمي", "Formal")], ["brief", tr("مختصر", "Brief")]];
  const product = goods.find((x) => x.id === mem.product);
  const known: [string, string | undefined][] = [[tr("الاسم", "Name"), mem.name], [tr("رقم الطلب", "Order"), mem.order], [tr("الخدمة", "Service"), product && p(product.name)]];
  const ideas = !log.length ? [tr("أنا نورة", "I'm Noura"), tr("وين طلبي؟", "Where is my order?"), tr("بكم المتجر الإلكتروني؟", "How much is an online store?"), tr("أبي ألغي طلب", "I want to cancel an order")]
    : mem.wait === "order" || mem.wait === "return" ? ["260145", "260173"]
    : mem.wait === "reason" ? [tr("تغيّرت الفكرة", "The idea changed"), tr("أبي باقة ثانية", "I want another package")]
    : [mem.name ? tr("وش اسمي؟", "What's my name?") : tr("اسمي فهد", "My name is Fahad"), mem.order ? tr("أبي ألغي طلبي", "I want to cancel my order") : tr("وين طلبي؟", "Where is my order?"), tr("كلّمني موظف", "Talk to a person"), locale === "ar" ? "How much is a website?" : "بكم الموقع؟"];

  const settings = (
    <div className="flex flex-col gap-5">
      <label className="block text-[14px] font-medium">{tr("اسم الروبوت", "The bot's name")}<input className={cx(input, "mt-1.5")} maxLength={18} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <div><p className="text-[14px] font-medium">{tr("أسلوب الرد", "Tone")}</p><div className="mt-1.5 grid grid-cols-3 gap-1 rounded-2xl bg-white p-1">{tones.map(([k, n]) => <button key={k} onClick={() => setTone(k)} aria-pressed={tone === k} className={cx("h-10 rounded-xl text-[14px] font-medium", tone === k && "bg-ink text-white")}>{n}</button>)}</div></div>
      <div>
        <p className="text-[14px] font-medium">{tr("وش يتذكر عنك", "What it remembers")}</p>
        <dl className="mt-1.5 divide-y divide-black/10 rounded-2xl bg-white px-4" aria-live="polite">{known.map(([k, v]) => <div key={k} className="flex justify-between gap-3 py-2.5 text-[14px]"><dt className="text-black/60">{k}</dt><dd className={cx("num", v ? "font-medium" : "text-black/60")}>{v ?? tr("ما عرفه للحين", "Not yet")}</dd></div>)}</dl>
      </div>
      <p className="text-[13px] leading-relaxed text-black/65">{tr("يرد بلغتك، عربي أو إنجليزي. ردود النموذج جاهزة، وروبوت مشروعك يتدرب على بياناتك.", "It answers in your language, Arabic or English. This model's answers are prepared; yours learns from your own data.")}</p>
    </div>
  );

  return (
    <div className="flex h-full bg-white">
      <aside className="hidden w-[330px] shrink-0 overflow-y-auto bg-lav p-6 @3xl:block">{settings}</aside>
      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 bg-ink px-4 py-3.5 text-white">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-black"><Mark className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1"><h2 className="truncate text-[16.5px] font-semibold">{name.trim() || tr("مساعد نوفكس", "NOVIX assistant")}</h2><p className="truncate text-[13px] text-white/75">{tr("خدمة عملاء نوفكس", "NOVIX customer service")}</p></div>
          <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={tr("خصّص الروبوت", "Customise the bot")} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15 @3xl:hidden"><SlidersHorizontal size={19} /></button>
          <button onClick={reset} aria-label={tr("محادثة جديدة", "New chat")} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15"><RotateCcw size={18} /></button>
        </header>
        {open && <div className="absolute inset-x-0 top-[70px] z-10 max-h-[80%] overflow-y-auto bg-lav p-5 shadow-xl @3xl:hidden">{settings}</div>}
        <div ref={box} className="flex-1 overflow-y-auto p-4 @3xl:p-6" aria-live="polite">
          <div className="mx-auto flex max-w-2xl flex-col gap-2.5">
            <p className="max-w-[86%] self-start rounded-[20px] rounded-es-md bg-lav px-4 py-3 text-[15px] leading-relaxed">{tr(`حياك، أنا ${name.trim() || "مساعد نوفكس"}. كيف أخدمك؟`, `Hi, I'm ${name.trim() || "the NOVIX assistant"}. How can I help?`)}</p>
            {log.map((x) => <motion.p key={x.id} dir="auto" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={cx("max-w-[86%] rounded-[20px] px-4 py-3 text-[15px] leading-relaxed", x.me ? "self-end rounded-ee-md bg-violet text-white" : "bot self-start rounded-es-md bg-lav")}>{x.text}</motion.p>)}
            {typing && <span className="flex w-fit gap-1.5 rounded-[20px] rounded-es-md bg-lav px-5 py-4" aria-label={tr("يكتب", "Typing")}>{[0, 1, 2].map((i) => <motion.i key={i} animate={{ y: [0, -5, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.14 }} className="h-2 w-2 rounded-full bg-violet" />)}</span>}
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] @3xl:justify-center">{ideas.map((x) => <button key={x} onClick={() => send(x)} disabled={typing} className="h-10 shrink-0 rounded-full border border-black/20 px-4 text-[14px] hover:bg-black/5 disabled:opacity-50">{x}</button>)}</div>
        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="mx-auto flex w-full max-w-2xl gap-2 p-4 pt-3">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} aria-label={tr("رسالتك", "Your message")} placeholder={tr("اكتب رسالتك", "Write a message")} className="h-12 min-w-0 flex-1 rounded-full border border-black/25 px-5 text-[15px] focus:border-black focus:outline-none" />
          <button disabled={!text.trim() || typing} aria-label={tr("أرسل", "Send")} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-violet text-white disabled:opacity-35"><SendHorizontal size={18} className="flip-rtl" /></button>
        </form>
      </div>
    </div>
  );
}
