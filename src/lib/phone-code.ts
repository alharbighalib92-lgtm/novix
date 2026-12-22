import type { L, Locale } from "./types";

export type PhoneTile = "map" | "wallet" | "chat" | "sales" | "bars" | "calendar";
export type PhoneSize = "small" | "medium" | "large";
export const PHONE_SIZES: PhoneSize[] = ["small", "medium", "large"];

/** The widgets the iPhone gets, with the size each was drawn for. */
export const PHONE_TILES: { id: PhoneTile; name: L; size: PhoneSize }[] = [
  { id: "sales", name: { ar: "المبيعات", en: "Sales" }, size: "medium" },
  { id: "wallet", name: { ar: "المحافظ", en: "Wallets" }, size: "small" },
  { id: "chat", name: { ar: "المحادثات", en: "Chat" }, size: "small" },
  { id: "bars", name: { ar: "الإنجاز", en: "Progress" }, size: "small" },
  { id: "map", name: { ar: "المشروع القادم", en: "Next project" }, size: "large" },
  { id: "calendar", name: { ar: "المواعيد", en: "Dates" }, size: "large" },
];

/**
 * The code the owner pastes into Scriptable once. Pressing play makes one script per widget next to it, so each can be picked
 * by name on the Home Screen; the pasted one works too and shows a different widget in each size.
 */
export function phoneCode(site: string, key: string, lang: Locale): string {
  const names = PHONE_TILES.map((t) => [t.id, `NOVIX ${t.name[lang]}`]);
  const say =
    lang === "ar"
      ? { off: "انقطع الربط. افتح الودجات في لوحة NOVIX واربط الآيفون من جديد.", net: "لا يوجد اتصال بالإنترنت", ok: "ودجات NOVIX جاهزة", next: "ارجع إلى الشاشة الرئيسية وأضف ودجت Scriptable، ثم اختر أي اسم يبدأ بـ NOVIX.", done: "تمام" }
      : { off: "Disconnected. Open Widgets in your NOVIX dashboard and connect this iPhone again.", net: "No internet connection", ok: "Your NOVIX widgets are ready", next: "Go to your Home Screen, add a Scriptable widget, then pick any name that starts with NOVIX.", done: "OK" };
  return `// NOVIX widgets. Keep this code to yourself: it shows your store's numbers.
const TILE = "";
const SITE = ${JSON.stringify(site)};
const KEY = ${JSON.stringify(key)};
const LANG = ${JSON.stringify(lang)};
const NAMES = ${JSON.stringify(names)};
const SAY = ${JSON.stringify(say)};

const size = ["small", "medium", "large"].includes(config.widgetFamily) ? config.widgetFamily : "medium";
const tile = TILE || { small: "wallet", medium: "sales", large: "map" }[size];
const files = FileManager.local();
const saved = files.joinPath(files.cacheDirectory(), "novix-" + tile + "-" + size + "-" + LANG);

async function widget() {
  const w = new ListWidget();
  w.backgroundColor = new Color("#121016");
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  w.url = SITE + "/admin9090/widgets";
  let picture = null;
  let message = SAY.net;
  try {
    const r = new Request(SITE + "/api/widgets/" + tile + "?size=" + size + "&lang=" + LANG);
    r.headers = { Authorization: "Bearer " + KEY };
    r.timeoutInterval = 20;
    const data = await r.load();
    const status = r.response.statusCode;
    if (status === 401) {
      message = SAY.off;
      if (files.fileExists(saved)) files.remove(saved);
    }
    if (status === 200) {
      picture = Image.fromData(data);
      const h = r.response.headers || {};
      const name = Object.keys(h).find((k) => k.toLowerCase() === "x-novix-open");
      if (name) w.url = SITE + h[name];
      try { files.write(saved, data); } catch (e) {}
    }
  } catch (e) {}
  // With no internet the last picture stays.
  if (!picture && files.fileExists(saved)) picture = files.readImage(saved);
  if (picture) {
    w.backgroundImage = picture;
  } else {
    const t = w.addText(message);
    t.textColor = Color.white();
    t.font = Font.mediumSystemFont(13);
  }
  return { w, ok: !!picture, message };
}

const made = await widget();
if (config.runsInWidget) {
  Script.setWidget(made.w);
} else {
  if (made.ok && !TILE) {
    const own = module.filename;
    const store = own.includes("Mobile Documents") ? FileManager.iCloud() : files;
    const code = store.readString(own);
    const folder = own.slice(0, own.lastIndexOf("/") + 1);
    for (const [id, name] of NAMES) store.writeString(folder + name + ".js", code.replace('const TILE = ""', "const TILE = " + JSON.stringify(id)));
  }
  const a = new Alert();
  a.title = made.ok ? SAY.ok : "NOVIX";
  a.message = made.ok ? SAY.next : made.message;
  a.addAction(SAY.done);
  await a.presentAlert();
  if (made.ok) await made.w.presentMedium();
}
Script.complete();
`;
}
