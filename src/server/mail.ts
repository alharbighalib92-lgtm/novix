import nodemailer, { type Transporter } from "nodemailer";

/**
 * Order emails, sent from the NOVIX Gmail account over SMTP.
 * Off until GMAIL_APP_PASSWORD is set in Vercel (a Google "app password", not the account password).
 * MAIL_USER is the Gmail address that sends; MAIL_NOTIFY is where new-order alerts go (defaults to MAIL_USER).
 */
export function mailConfig() {
  const user = (process.env.MAIL_USER || "novix.ksa@gmail.com").trim();
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  const notify = (process.env.MAIL_NOTIFY || user).trim();
  return { user, pass, notify, enabled: pass.length > 0 };
}

let transport: Transporter | null = null;

export type Mail = { to: string; subject: string; html: string; text: string; replyTo?: string };

/** Sends one email. Never throws: a failed email must not break an order. */
export async function sendMail(m: Mail): Promise<boolean> {
  const cfg = mailConfig();
  if (!cfg.enabled || !m.to) return false;
  try {
    transport ??= nodemailer.createTransport({
      host: process.env.MAIL_HOST || "smtp.gmail.com",
      port: Number(process.env.MAIL_PORT) || 465,
      secure: (Number(process.env.MAIL_PORT) || 465) === 465,
      auth: { user: cfg.user, pass: cfg.pass },
    });
    await transport.sendMail({
      from: { name: "NOVIX", address: cfg.user },
      to: m.to,
      replyTo: m.replyTo,
      subject: m.subject,
      html: m.html,
      text: m.text,
      signal: AbortSignal.timeout(15_000),
    });
    return true;
  } catch (e) {
    transport = null;
    console.error("mail failed:", e instanceof Error ? e.message : e);
    return false;
  }
}

/* ---------------- templates ---------------- */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Row = [string, string];

/** One bilingual email: Arabic first (right to left), English under it. */
export function layout(o: {
  ar: { title: string; lead: string };
  en: { title: string; lead: string };
  rows?: Row[];
  button?: { href: string; ar: string; en: string };
}) {
  const rows = (o.rows ?? [])
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 0;color:#6b6b76;font-size:13px;white-space:nowrap;vertical-align:top">${esc(k)}</td>` +
        `<td style="padding:8px 14px 8px 0;color:#0a0a0f;font-size:14px;white-space:pre-wrap">${esc(v)}</td></tr>`,
    )
    .join("");
  const btn = o.button
    ? `<p style="margin:26px 0 6px"><a href="${esc(o.button.href)}" style="display:inline-block;background:#5b1ff0;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-size:14px;font-weight:600">${esc(o.button.ar)} · ${esc(o.button.en)}</a></p>`
    : "";
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f6;font-family:-apple-system,'Segoe UI',Tahoma,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:28px 16px">
<div style="background:#fff;border-radius:18px;padding:30px 28px;border:1px solid #e7e7ec">
<div style="font-weight:800;font-size:20px;letter-spacing:.5px;color:#0a0a0f">NOVI<span style="color:#5b1ff0">X</span></div>
<div dir="rtl" style="text-align:right;margin-top:22px">
<h1 style="margin:0 0 8px;font-size:20px;color:#0a0a0f">${esc(o.ar.title)}</h1>
<p style="margin:0;color:#3d3d48;font-size:15px;line-height:1.7">${esc(o.ar.lead)}</p>
</div>
${rows ? `<table dir="rtl" style="width:100%;margin-top:18px;border-top:1px solid #eee;border-collapse:collapse">${rows}</table>` : ""}
<div dir="rtl" style="text-align:right">${btn}</div>
<div dir="ltr" style="text-align:left;margin-top:24px;padding-top:18px;border-top:1px solid #eee">
<p style="margin:0 0 4px;font-size:15px;font-weight:700;color:#0a0a0f">${esc(o.en.title)}</p>
<p style="margin:0;color:#6b6b76;font-size:13px;line-height:1.6">${esc(o.en.lead)}</p>
</div>
</div>
<p dir="rtl" style="text-align:center;color:#9a9aa5;font-size:12px;margin:16px 0 0">NOVIX · 053 511 9090 · novix.ksa@gmail.com</p>
</div></body></html>`;
  const text = [
    o.ar.title,
    o.ar.lead,
    ...(o.rows ?? []).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
    o.button ? o.button.href : "",
    "",
    o.en.title,
    o.en.lead,
  ]
    .filter((x) => x !== undefined)
    .join("\n");
  return { html, text };
}
