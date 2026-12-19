import type { L, Order } from "./types";

export type Side = "client" | "team";

/** Messages from the other side that `side` has not read yet. */
export function unreadCount(o: Order, side: Side) {
  const since = o.seen?.[side] ?? "";
  return o.messages.reduce((n, m) => (m.from !== side && m.at > since ? n + 1 : n), 0);
}

/** One-tap replies, so nobody has to type the common ones. */
export const QUICK: Record<Side, L[]> = {
  client: [
    { ar: "متى يبدأ العمل على مشروعي؟", en: "When does work on my project start?" },
    { ar: "أرسلت لكم الشعار والمحتوى", en: "I've sent you the logo and content" },
    { ar: "عندي سؤال عن الدفع", en: "I have a question about payment" },
    { ar: "ممكن نتواصل بمكالمة؟", en: "Can we have a call?" },
    { ar: "شكراً لكم!", en: "Thank you!" },
  ],
  team: [
    { ar: "بدأنا العمل على مشروعك الآن.", en: "We've started working on your project." },
    { ar: "نحتاج منك الشعار والنصوص وروابط مواقع تعجبك لنبدأ.", en: "To get started we need your logo, copy and links to sites you like." },
    { ar: "استلمنا ملفاتك، شكراً لك.", en: "We've received your files, thank you." },
    { ar: "التصميم جاهز لمراجعتك، شاركنا ملاحظاتك هنا.", en: "The design is ready for your review. Share your feedback here." },
    { ar: "تم تأكيد الدفع، شكراً لك.", en: "Your payment is confirmed, thank you." },
    { ar: "مشروعك جاهز وتم تسليمه 🎉", en: "Your project is ready and delivered 🎉" },
  ],
};

/** Chat uploads: largest size and the file types the server accepts. */
export const MAX_FILE_MB = 4;
export const FILE_EXTS = [
  "png", "jpg", "jpeg", "webp", "gif", "svg", "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx",
  "txt", "csv", "zip", "ai", "eps", "psd", "fig", "mp4", "mov", "mp3", "m4a", "ttf", "otf", "woff2",
];
export const isImage = (type: string) => /^image\/(png|jpeg|webp|gif)$/.test(type);
export const fileExt = (name: string) => (name.toLowerCase().split(".").pop() ?? "").slice(0, 6);
export function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
