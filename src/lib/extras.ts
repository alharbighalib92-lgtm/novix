import type { Addon, Package, Service } from "./types";

/** How a package says it already covers one of our extras. A basic version of something doesn't count as the advanced one. */
const COVERED: Record<string, RegExp> = {
  "add-3d-email": /بريد.*3D|3D.*بريد|3D email|email.*3D/i,
  "add-3d-anim": /(حركات|حركة|تحريك|أنيميشن|موشن).*(3D|ثلاثي)|3D.*(حركات|حركة|animation|motion)|animations?.*3D/i,
  "add-css-fx": /(حركات|تأثيرات|مؤثرات|انتقالات).*CSS|CSS.*(animation|effect|حركات|تأثيرات|مؤثرات)/i,
  "add-section": /أقسام (إضافية|جديدة|غير محدودة)|إضافة أقسام|(extra|new|additional|unlimited) sections/i,
  "add-page": /صفحات (إضافية|جديدة|غير محدودة)|إضافة (أقسام و)?صفحات|(extra|new|additional|unlimited) (sections and )?pages/i,
  "add-custom": /(خصائص|ميزات|وظائف|ميزة|خاصية) .*(إضافية|مخصصة)|(extra|custom) features?/i,
  "add-seo": /SEO|محركات البحث/i,
  "add-copy": /كتابة (ال)?محتوى|copywriting/i,
  "add-train": /تدريب|training/i,
  "add-host": /استضافة|hosting/i,
  "add-rush": /تسليم (مستعجل|سريع)|(priority|rush|express|faster) delivery/i,
  "add-pay": /تركيب الدفع|بوابة دفع|online payment|payment gateway/i,
};
const BASIC = /بسيط|أساسي|\bbasic\b|\bsimple\b/i;

const words = (s: string) =>
  s.toLowerCase().replace(/[\u064b-\u0652]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه")
    .split(/[^\p{L}\p{N}]+/u).map((w) => w.replace(/^(ال|لل)(?=.{3})/, "")).filter(Boolean);

/** An extra the owner added in the dashboard is covered when one line of the package has every word of its name. */
const sameWords = (name: string, line: string) => {
  const need = words(name), has = new Set(words(line));
  return need.length > 0 && need.every((w) => has.has(w));
};

/**
 * The extras a package already contains, so they are never offered or charged on top of it. A package also has
 * what the cheaper packages of its service have. It reads the package's own lines, so it follows dashboard edits.
 */
export function coveredExtras(svc: Pick<Service, "packages"> | undefined, packageId: string | undefined, addons: Addon[]): string[] {
  const pkg = svc?.packages.find((k) => k.id === packageId);
  if (!svc || !pkg) return [];
  const has = (k: Package) => k === pkg || k.price < pkg.price;
  const lines = svc.packages.filter(has).flatMap((k) => [...k.features.ar, ...k.features.en]);
  return addons
    .filter((a) => {
      const rule = COVERED[a.id];
      return lines.some((f) => (rule ? rule.test(f) && !BASIC.test(f) : sameWords(a.name.ar, f) || sameWords(a.name.en, f)));
    })
    .map((a) => a.id);
}
