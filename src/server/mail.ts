import nodemailer, { type Transporter } from "nodemailer";
import { STAGES, type Stage } from "@/lib/types";
import { FREELANCE_DOC } from "@/lib/business";
import { lockPicture } from "./code-lock";
import { LOCK } from "./code-lock-art";
import { plainMoney } from "@/lib/format";

/**
 * Emails, sent from a Gmail account over SMTP.
 * Off until GMAIL_APP_PASSWORD is set in Vercel (a Google "app password", not the account password).
 * MAIL_USER is the Gmail account that sends (defaults to the NOVIX address). Owner alerts go to MAIL_NOTIFY,
 * and customer replies to MAIL_REPLY_TO; both default to the NOVIX address.
 */
const BRAND_EMAIL = "novix.ksa@gmail.com";
export function mailConfig() {
  const user = (process.env.MAIL_USER || BRAND_EMAIL).trim();
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  const notify = (process.env.MAIL_NOTIFY || BRAND_EMAIL).trim();
  // Replies always land in the NOVIX inbox, whichever Gmail account sends.
  const replyTo = (process.env.MAIL_REPLY_TO || BRAND_EMAIL).trim();
  return { user, pass, notify, replyTo, enabled: pass.length > 0 };
}

/** Where email images live. Always the public site, so pictures load in every inbox. */
export const assetBase = () => (process.env.SITE_URL || "https://novix-sa.vercel.app").replace(/\/$/, "");

let transport: Transporter | null = null;

export type Mail = { to: string; subject: string; html: string; text: string; replyTo?: string; attachments?: Attachment[] };

/** A picture inside the email itself, shown with src="cid:…". */
type Attachment = { filename: string; content: Buffer; cid: string; contentType: string; contentDisposition: "inline" };

/** Sends one email. Never throws: a failed email must not break an order. */
export async function sendMail(m: Mail): Promise<boolean> {
  return (await trySend(m)).ok;
}

/** Like sendMail, but says why a send failed (for the dashboard's test button). */
export async function trySend(m: Mail): Promise<{ ok: boolean; error?: string }> {
  const cfg = mailConfig();
  if (!cfg.enabled) return { ok: false, error: "off" };
  if (!m.to) return { ok: false, error: "no recipient" };
  try {
    const port = Number(process.env.MAIL_PORT) || 465;
    transport ??= nodemailer.createTransport({
      host: process.env.MAIL_HOST || "smtp.gmail.com",
      port,
      secure: port === 465,
      auth: { user: cfg.user, pass: cfg.pass },
    });
    await transport.sendMail({
      from: { name: "NOVIX | نوفكس", address: cfg.user },
      to: m.to,
      replyTo: m.replyTo || (cfg.replyTo !== cfg.user ? cfg.replyTo : undefined),
      // Mail apps have no riyal symbol yet.
      subject: plainMoney(m.subject, "ar"),
      html: plainMoney(m.html, "ar"),
      text: plainMoney(m.text, "ar"),
      attachments: m.attachments,
      signal: AbortSignal.timeout(15_000),
    });
    return { ok: true };
  } catch (e) {
    transport = null;
    const error = e instanceof Error ? e.message : String(e);
    console.error("mail failed:", error);
    return { ok: false, error };
  }
}

/* ---------------- the email design ---------------- */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const STAGE_AR: Record<Stage, string> = {
  received: "الاستلام",
  discovery: "الاكتشاف",
  design: "التصميم",
  development: "التطوير",
  review: "المراجعة",
  delivered: "التسليم",
};

const INK = "#0b0b12";
const VIOLET = "#5b1ff0";
const MUTED = "#6b6b78";
const FONT = "'Segoe UI',Tahoma,'Geeza Pro','Noto Sans Arabic',Arial,sans-serif";

export type Email = {
  /** Shown in the inbox list after the subject. */
  preheader: string;
  /** Header picture from /public/email, without extension. */
  hero?: "received" | "progress" | "payment" | "neworder" | "delivered" | "welcome";
  /** Small label above the title, e.g. the order number. */
  tag?: string;
  title: string;
  lead: string;
  /** The order's progress, drawn as a six-step tracker. */
  stage?: Stage;
  /** A quoted message or note. */
  quote?: { label: string; text: string };
  /** A tinted box: what happens next. */
  next?: { title: string; text: string };
  rows?: [string, string][];
  button?: { href: string; label: string };
  /** A short English version under the Arabic. */
  en: { title: string; lead: string };
  /** Owner alerts drop the customer help line. */
  internal?: boolean;
};

function tracker(stage: Stage) {
  const cur = STAGES.indexOf(stage);
  const cells = STAGES.map((s, i) => {
    const done = i < cur || stage === "delivered";
    const now = i === cur && stage !== "delivered";
    const dot = done
      ? `<div style="width:26px;height:26px;line-height:26px;border-radius:13px;background:${VIOLET};color:#fff;font-size:14px;font-weight:700;margin:0 auto">&#10003;</div>`
      : now
        ? `<div style="width:20px;height:20px;border-radius:13px;border:3px solid ${VIOLET};background:#fff;margin:0 auto;box-shadow:0 0 0 5px #e9e1ff"></div>`
        : `<div style="width:12px;height:12px;border-radius:6px;background:#dcdae4;margin:7px auto"></div>`;
    const color = done || now ? INK : "#a3a2ad";
    return `<td align="center" valign="top" style="width:16.6%;padding:0 2px">${dot}<div style="font-size:11.5px;line-height:1.3;margin-top:8px;color:${color};font-weight:${now ? 700 : 500}">${STAGE_AR[s]}</div></td>`;
  }).join("");
  const pct = stage === "delivered" ? 100 : Math.round((cur / (STAGES.length - 1)) * 100);
  return `<tr><td style="padding:26px 32px 4px">
<div style="background:#f7f5fc;border-radius:18px;padding:18px 10px 16px">
<table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0"><tr>${cells}</tr></table>
<div dir="rtl" style="height:6px;border-radius:3px;background:#e6e3ee;margin:14px 12px 0;text-align:right"><div style="height:6px;width:${pct}%;border-radius:3px;background:${VIOLET};display:inline-block"></div></div>
</div></td></tr>`;
}

/** The page around every email: logo, white card, footer. `card` is the card's table rows. */
function page(title: string, preheader: string, card: string) {
  const base = assetBase();
  return `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#eeebf6;font-family:${FONT};-webkit-font-smoothing:antialiased">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eeebf6"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">
<tr><td align="center" style="padding:4px 0 20px"><img src="${base}/email/logo.png" width="112" alt="NOVIX" style="display:block;width:112px;height:auto;border:0"></td></tr>
<tr><td style="background:#ffffff;border-radius:24px;box-shadow:0 20px 50px rgba(40,20,90,.10)">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" dir="rtl" style="font-family:${FONT}">
${card}
</table></td></tr>
<tr><td align="center" style="padding:24px 16px 8px;font-size:13px;color:#8d8b99;line-height:1.9">
<div style="font-weight:700;color:#4a4858">تصميم. برمجة. أتمتة.</div>
<div style="direction:ltr">Design. Develop. Automate.</div>
<div style="margin-top:8px"><a href="${base}" style="color:${VIOLET};text-decoration:none;font-weight:600">novix-sa.vercel.app</a>
&nbsp;·&nbsp;<span style="direction:ltr;unicode-bidi:embed">053 511 9090</span>
&nbsp;·&nbsp;<a href="mailto:novix.ksa@gmail.com" style="color:#8d8b99;text-decoration:none">novix.ksa@gmail.com</a></div>
<div style="margin-top:4px">وثيقة العمل الحر · Freelance document: <span style="direction:ltr;unicode-bidi:embed">${FREELANCE_DOC}</span></div>
</td></tr>
</table></td></tr></table>
</body></html>`;
}

const enPart = (en: Email["en"]) => `<tr><td dir="ltr" style="padding:24px 32px 30px;text-align:left">
<div style="background:#f7f7fa;border-radius:16px;padding:16px 18px">
<div style="font-size:14.5px;font-weight:700;color:${INK};margin-bottom:4px">${esc(en.title)}</div>
<div style="font-size:13.5px;line-height:1.65;color:${MUTED}">${esc(en.lead)}</div></div>
</td></tr>`;

const TEXT_FOOT = ["NOVIX · 053 511 9090 · novix.ksa@gmail.com", `وثيقة العمل الحر / Freelance document: ${FREELANCE_DOC}`];

/** One branded email, Arabic first (right to left) with a short English part under it. */
export function renderEmail(e: Email) {
  const base = assetBase();
  const rows = (e.rows ?? []).filter(([, v]) => v);
  const hero = e.hero
    ? `<tr><td style="padding:0;line-height:0;font-size:0"><img src="${base}/email/${e.hero}.jpg" width="600" alt="NOVIX" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:24px 24px 0 0"></td></tr>`
    : `<tr><td style="padding:0;line-height:0;font-size:0"><div style="height:8px;border-radius:24px 24px 0 0;background-color:${VIOLET};background-image:linear-gradient(90deg,#3a10b8,${VIOLET},#9a7bff)"></div></td></tr>`;
  const tag = e.tag
    ? `<div style="display:inline-block;background:#efe9ff;color:${VIOLET};font-size:12.5px;font-weight:700;border-radius:999px;padding:6px 14px;margin-bottom:14px">${esc(e.tag)}</div>`
    : "";
  const quote = e.quote
    ? `<tr><td style="padding:22px 32px 0"><div style="border-right:4px solid ${VIOLET};background:#faf9fd;border-radius:14px;padding:16px 18px">
<div style="font-size:12.5px;color:${MUTED};margin-bottom:6px">${esc(e.quote.label)}</div>
<div style="font-size:15.5px;line-height:1.8;color:${INK};white-space:pre-wrap">${esc(e.quote.text)}</div></div></td></tr>`
    : "";
  const next = e.next
    ? `<tr><td style="padding:22px 32px 0"><div style="background-color:#f1ecff;background-image:linear-gradient(135deg,#f5f1ff,#ebe3ff);border-radius:18px;padding:18px 20px">
<div style="font-size:14px;font-weight:800;color:${VIOLET};margin-bottom:6px">${esc(e.next.title)}</div>
<div style="font-size:15px;line-height:1.8;color:#2c2b36">${esc(e.next.text)}</div></div></td></tr>`
    : "";
  const table = rows.length
    ? `<tr><td style="padding:22px 32px 0"><table role="presentation" dir="rtl" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #ecebf2;border-radius:18px;border-collapse:separate">
${rows
  .map(
    ([k, v], i) =>
      `<tr><td valign="top" style="padding:13px 18px;font-size:13px;color:${MUTED};white-space:nowrap;${i ? "border-top:1px solid #f0eff5;" : ""}">${esc(k)}</td>` +
      `<td valign="top" style="padding:13px 18px;font-size:14.5px;color:${INK};font-weight:600;white-space:pre-wrap;word-break:break-word;${i ? "border-top:1px solid #f0eff5;" : ""}">${esc(v)}</td></tr>`,
  )
  .join("")}
</table></td></tr>`
    : "";
  const button = e.button
    ? `<tr><td align="center" style="padding:28px 32px 4px"><a href="${esc(e.button.href)}" style="display:inline-block;background:${VIOLET};color:#ffffff;text-decoration:none;font-size:16px;font-weight:700;padding:16px 34px;border-radius:999px;box-shadow:0 10px 24px rgba(91,31,240,.28)">${esc(e.button.label)}</a></td></tr>`
    : "";
  const help = e.internal
    ? ""
    : `<tr><td style="padding:26px 32px 0"><div style="border-top:1px solid #efeef4;padding-top:20px;font-size:14px;line-height:1.8;color:${MUTED}">
عندك سؤال؟ رد على هذا الإيميل، أو كلمنا واتساب على
<a href="https://wa.me/966535119090" style="color:${VIOLET};font-weight:700;text-decoration:none;direction:ltr;unicode-bidi:embed">053 511 9090</a></div></td></tr>`;

  const html = page(e.title, e.preheader, `${hero}
<tr><td dir="rtl" style="padding:30px 32px 0;text-align:right">
${tag}
<h1 style="margin:0 0 12px;font-size:27px;line-height:1.45;color:${INK};font-weight:800">${esc(e.title)}</h1>
<p style="margin:0;font-size:16px;line-height:1.9;color:#3b3a46">${esc(e.lead)}</p>
</td></tr>
${e.stage ? tracker(e.stage) : ""}
${quote}
${next}
${table}
${button}
${help}
${enPart(e.en)}`);

  const text = [
    e.title,
    "",
    e.lead,
    e.quote ? `\n${e.quote.label}:\n${e.quote.text}` : "",
    e.next ? `\n${e.next.title}\n${e.next.text}` : "",
    rows.length ? "\n" + rows.map(([k, v]) => `${k}: ${v}`).join("\n") : "",
    e.button ? `\n${e.button.label}: ${e.button.href}` : "",
    "",
    "—",
    e.en.title,
    e.en.lead,
    "",
    ...TEXT_FOOT,
  ]
    .filter((x) => x !== "")
    .join("\n");
  return { html, text };
}

/** The email with a password code: the customer's code on the rings of a 3D padlock that has just opened. */
export function renderCodeEmail({ name, code, minutes }: { name: string; code: string; minutes: number }): Pick<Mail, "html" | "text" | "attachments"> {
  const title = `كودك وصل يا ${name}!`;
  const lead = "اكتب الكود في صفحة نوفكس، وحط كلمة مرورك الجديدة.";
  const valid = `صالح لمدة ${minutes} دقائق، ويشتغل مرة واحدة.`;
  const safe = "ما طلبت تغيير كلمة المرور؟ تجاهل هذا الإيميل وما راح يتغير شي في حسابك. ولا تعطي الكود لأي أحد، حتى لو قال إنه من نوفكس.";
  const en = {
    title: "Your NOVIX password code",
    lead: `Enter this code on the NOVIX page and choose a new password. It works once, for ${minutes} minutes. Didn't ask for it? Ignore this email, and never share the code.`,
  };
  const html = page(
    title,
    `افتح الإيميل وانسخ الكود. ${valid}`,
    `<tr><td dir="rtl" align="center" bgcolor="${LOCK.floor}" style="background-color:${LOCK.floor};border-radius:24px 24px 0 0;padding:0 0 34px;text-align:center"><img src="cid:code@novix" width="600" alt="${code}" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:24px 24px 0 0;font-family:${FONT};font-size:40px;line-height:1.6;color:${INK};text-align:center">
<h1 style="margin:10px 28px 8px;font-size:30px;line-height:1.4;color:${INK};font-weight:800">${esc(title)}</h1>
<p style="margin:0 28px 22px;font-size:16px;line-height:1.8;color:#2a2340">${esc(lead)}</p>
<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr><td dir="ltr" align="center" bgcolor="#ffffff" style="background-color:#ffffff;border-radius:18px;padding:14px 26px 14px 34px;font-family:'Segoe UI',Arial,sans-serif;font-size:34px;line-height:1.25;font-weight:800;letter-spacing:8px;color:${INK};box-shadow:0 14px 30px rgba(60,20,160,.22)">${code}</td></tr></table>
<p style="margin:18px 28px 0;font-size:14px;line-height:1.7;color:#2a2340">${esc(valid)}</p>
</td></tr>
<tr><td dir="rtl" style="padding:26px 32px 0;text-align:right;font-size:14.5px;line-height:1.9;color:#3b3a46">${esc(safe)}</td></tr>
${enPart(en)}`,
  );
  return {
    html,
    text: [title, "", code, "", lead, valid, "", safe, "", "—", en.title, en.lead, "", ...TEXT_FOOT].join("\n"),
    attachments: [{ filename: "novix-code.png", content: lockPicture(code), cid: "code@novix", contentType: "image/png", contentDisposition: "inline" }],
  };
}
