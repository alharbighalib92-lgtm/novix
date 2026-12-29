/** A mobile number with its country code (+9665…), or null when it can't be one. Local Saudi numbers get +966. */
export function mobile(input: string | undefined | null): string | null {
  const latin = (input ?? "").replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
  const plus = /^\D*(\+|00)/.test(latin);
  const d = latin.replace(/\D/g, "").replace(/^00/, "");
  const sa = d.match(/^(?:9660?|0)?(5\d{8})$/);
  if (sa) return `+966${sa[1]}`;
  if (d.startsWith("966")) return null;
  return plus && /^[1-9]\d{7,14}$/.test(d) ? `+${d}` : null;
}
