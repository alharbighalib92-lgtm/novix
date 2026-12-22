"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, Smartphone } from "lucide-react";
import { connectPhone, disconnectPhone, phoneConnected } from "@/server/actions";
import { PHONE_TILES, phoneCode, type PhoneSize } from "@/lib/phone-code";
import type { L } from "@/lib/types";
import { useT } from "@/lib/use-t";
import { Button } from "@/components/ui/button";
import { Confirm, Drawer } from "@/components/ui/drawer";

const APP = "https://apps.apple.com/app/scriptable/id1405459188";
const SIZE: Record<PhoneSize, L> = { small: { ar: "صغير", en: "small" }, medium: { ar: "متوسط", en: "medium" }, large: { ar: "كبير", en: "large" } };
const link = "inline-flex h-11 items-center gap-2 rounded-full border border-ink/15 px-5 text-[15px] font-medium hover:border-ink";

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="num flex h-9 w-9 flex-none items-center justify-center rounded-full bg-lav text-[15px] font-semibold text-violet-deep">{n}</span>
      <div className="min-w-0 flex-1 pt-1">
        <h3 className="text-[16.5px] font-semibold">{title}</h3>
        <div className="mt-1.5 text-[14.5px] leading-relaxed text-graphite">{children}</div>
      </div>
    </li>
  );
}

/** Dashboard: puts the widgets on the owner's iPhone through the free Scriptable app, which works without the newest iOS. */
export function PhoneSetup() {
  const { p, locale } = useT();
  const [open, setOpen] = useState(false);
  const [linked, setLinked] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "copied" | "again" | "failed">("idle");
  const [ask, setAsk] = useState(false);
  const key = useRef<string | null>(null);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (open) phoneConnected().then(setLinked, () => {});
  }, [open]);

  const makeCode = async () => {
    key.current ??= await connectPhone();
    setLinked(true);
    return phoneCode(window.location.origin, key.current, locale);
  };
  const copy = async () => {
    setState("busy");
    try {
      // Safari only copies inside the tap itself, so it is handed the promise and not the finished text.
      if (!key.current && typeof ClipboardItem !== "undefined") {
        await navigator.clipboard.write([new ClipboardItem({ "text/plain": makeCode().then((t) => new Blob([t], { type: "text/plain" })) })]);
      } else {
        await navigator.clipboard.writeText(await makeCode());
      }
      setState("copied");
    } catch {
      setState(key.current ? "again" : "failed");
    }
  };
  const unlink = async () => {
    await disconnectPhone();
    key.current = null;
    setLinked(false);
    setState("idle");
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}><Smartphone size={18} />{p({ ar: "أضفها للآيفون", en: "Add to iPhone" })}</Button>
      <Drawer open={open} onClose={close} title={p({ ar: "الودجات على شاشة الآيفون", en: "Widgets on your Home Screen" })}>
        <p className="mb-7 text-[15px] leading-relaxed text-graphite">{p({ ar: "افتح هذه الصفحة من الآيفون نفسه واتبع الخطوات بالترتيب. تحتاج iOS 17 أو أحدث.", en: "Open this page on the iPhone itself and follow the steps in order. You need iOS 17 or later." })}</p>
        <ol className="space-y-8">
          <Step n={1} title={p({ ar: "حمّل تطبيق Scriptable", en: "Get the Scriptable app" })}>
            <p>{p({ ar: "تطبيق مجاني يعرض ودجات NOVIX على شاشتك.", en: "It is free, and it shows the NOVIX widgets on your screen." })}</p>
            <a className={`${link} mt-3 text-ink`} href={APP} target="_blank" rel="noreferrer"><ExternalLink size={17} />{p({ ar: "افتح App Store", en: "Open the App Store" })}</a>
          </Step>
          <Step n={2} title={p({ ar: "انسخ الكود", en: "Copy the code" })}>
            <p>{p({ ar: "الكود خاص بك لأنه يعرض أرقام متجرك، فلا ترسله لأحد. يعرض الأرقام فقط ولا يقدر يغيّر شيئاً.", en: "The code is private because it shows your store's numbers, so don't send it to anyone. It can only show them, never change anything." })}</p>
            {linked && state === "idle" && <p className="mt-2 text-ink">{p({ ar: "يوجد آيفون مربوط الآن. نسخ كود جديد يوقف الكود القديم.", en: "An iPhone is connected now. Copying a new code stops the old one." })}</p>}
            <Button variant="accent" className="mt-3" onClick={copy} disabled={state === "busy"}>
              {state === "copied" ? <Check size={18} /> : <Copy size={18} />}
              {p(state === "copied" ? { ar: "تم النسخ", en: "Copied" } : state === "again" ? { ar: "اضغط مرة ثانية للنسخ", en: "Tap once more to copy" } : { ar: "انسخ الكود", en: "Copy the code" })}
            </Button>
            <p role="status" className="mt-2 text-bad empty:hidden">{state === "failed" ? p({ ar: "لم يُنسخ الكود. تأكد من الاتصال ثم حاول مرة ثانية.", en: "The code was not copied. Check your connection and try again." }) : ""}</p>
          </Step>
          <Step n={3} title={p({ ar: "الصقه وشغّله", en: "Paste it and run it" })}>
            <p>{p({ ar: "اضغط الزر ليفتح لك صفحة فارغة في Scriptable. اضغط مطوّلاً، اختر «لصق»، ثم اضغط زر التشغيل ▶ في الأسفل. تظهر لك رسالة «ودجات NOVIX جاهزة».", en: "The button opens an empty page in Scriptable. Press and hold, choose Paste, then tap the play button ▶ at the bottom. You will see “Your NOVIX widgets are ready”." })}</p>
            <a className={`${link} mt-3 text-ink`} href="scriptable:///add"><ExternalLink size={17} />{p({ ar: "افتح Scriptable", en: "Open Scriptable" })}</a>
          </Step>
          <Step n={4} title={p({ ar: "أضفها لشاشتك", en: "Add them to your screen" })}>
            <p>{p({ ar: "اضغط مطوّلاً على الشاشة الرئيسية، ثم «تعديل»، ثم «إضافة ودجت»، واختر Scriptable والحجم. بعدها اضغط مطوّلاً على الودجت، ثم «تعديل الودجت»، ثم Script، واختر الاسم:", en: "Press and hold your Home Screen, tap Edit, then Add Widget, and choose Scriptable and a size. Then press and hold the widget, tap Edit Widget, then Script, and pick a name:" })}</p>
            <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
              {PHONE_TILES.map((t) => (
                <li key={t.id} className="flex items-baseline justify-between gap-3 border-b border-line py-2.5">
                  <span className="text-ink"><bdi>NOVIX</bdi> {p(t.name)}</span>
                  <span>{p(SIZE[t.size])}</span>
                </li>
              ))}
            </ul>
          </Step>
        </ol>
        {linked && (
          <div className="mt-10 border-t border-line pt-5">
            <p className="text-[14.5px] leading-relaxed text-graphite">{p({ ar: "ضاع الجوال أو ما تبي الودجات؟ أوقف الربط وتختفي أرقامك منها عند أول تحديث.", en: "Lost the phone, or done with the widgets? Disconnect it, and your numbers disappear from them at their next update." })}</p>
            <Button variant="danger" size="sm" className="mt-3" onClick={() => setAsk(true)}>{p({ ar: "أوقف ربط الآيفون", en: "Disconnect iPhone" })}</Button>
          </div>
        )}
      </Drawer>
      <Confirm open={ask} onClose={() => setAsk(false)} onConfirm={unlink} title={p({ ar: "توقف ربط الآيفون؟", en: "Disconnect the iPhone?" })} body={p({ ar: "تتوقف الودجات عن عرض أرقامك. تقدر تربطه من جديد بنسخ كود جديد.", en: "The widgets stop showing your numbers. You can connect it again by copying a new code." })} confirm={p({ ar: "أوقف الربط", en: "Disconnect" })} cancel={p({ ar: "رجوع", en: "Back" })} />
    </>
  );
}
