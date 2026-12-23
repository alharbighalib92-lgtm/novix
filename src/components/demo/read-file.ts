/** Reads the words of a file inside the browser. Nothing is uploaded. */
export type ReadError = "type" | "size" | "empty" | "broken";
export class FileError extends Error {
  constructor(public why: ReadError) { super(why); }
}
export const ACCEPT = ".pdf,.docx,.txt,.csv,.md,application/pdf,text/plain,text/csv,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const MAX_LINES = 600;

const tidy = (lines: string[]) => lines.map((l) => l.normalize("NFKC").replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\u0640\u0000]/g, "").replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, MAX_LINES);

export async function readFile(file: File): Promise<string[]> {
  if (file.size > 10 * 1024 * 1024) throw new FileError("size");
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  let lines: string[];
  try {
    if (ext === "pdf" || file.type === "application/pdf") lines = await pdf(file);
    else if (ext === "docx") lines = await docx(file);
    else if (["txt", "csv", "md"].includes(ext) || file.type.startsWith("text/")) lines = await text(file, ext === "csv");
    else throw new FileError("type");
  } catch (e) {
    throw e instanceof FileError ? e : new FileError("broken");
  }
  const out = tidy(lines);
  if (out.join("").length < 3) throw new FileError("empty");
  return out;
}

async function text(file: File, csv: boolean) {
  const buf = await file.arrayBuffer();
  let s: string;
  try {
    s = new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    // Older Arabic files saved on Windows.
    s = new TextDecoder("windows-1256").decode(buf);
  }
  const rows = s.split(/\r?\n/);
  return csv ? rows.map((r) => r.replace(/^"|"$/g, "").split(/"?[,;\t]"?/).join("  |  ")) : rows;
}

async function pdf(file: File) {
  const lib = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const port = new Worker(new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
  const worker = new lib.PDFWorker({ port: port as unknown as null });
  try {
    const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), worker }).promise;
    const lines: string[] = [];
    for (let n = 1; n <= Math.min(doc.numPages, 30) && lines.length < MAX_LINES; n++) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      const rows: { y: number; h: number; bits: { x: number; w: number; s: string }[] }[] = [];
      for (const it of items) {
        if (!("str" in it) || !it.str.trim()) continue;
        const [x, y, h] = [it.transform[4], it.transform[5], Math.abs(it.transform[3]) || it.height || 10];
        const row = rows.find((r) => Math.abs(r.y - y) < Math.max(3, Math.min(r.h, h) * 0.45));
        const bit = { x, w: it.width, s: it.str };
        if (row) row.bits.push(bit);
        else rows.push({ y, h, bits: [bit] });
      }
      rows.sort((a, b) => b.y - a.y);
      for (const r of rows) {
        const rtl = r.bits.filter((b) => /[\u0600-\u06ff\ufb50-\ufeff]/.test(b.s)).length * 2 >= r.bits.length;
        r.bits.sort((a, b) => (rtl ? b.x + b.w - (a.x + a.w) : a.x - b.x));
        let line = "";
        r.bits.forEach((b, i) => {
          const prev = r.bits[i - 1];
          const gap = prev ? (rtl ? prev.x - (b.x + b.w) : b.x - (prev.x + prev.w)) : 0;
          line += (prev && gap > r.h * 0.12 ? " " : "") + b.s;
        });
        lines.push(line);
      }
    }
    return lines;
  } finally {
    worker.destroy();
    port.terminate();
  }
}

/** A Word file is a zip: find its main document, unpack it and keep the text. */
async function docx(file: File) {
  const b = new Uint8Array(await file.arrayBuffer());
  const v = new DataView(b.buffer);
  let end = b.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new FileError("broken");
  let at = v.getUint32(end + 16, true);
  for (let i = v.getUint16(end + 10, true); i > 0; i--) {
    const [method, size, nameLen, extra, note, local] = [v.getUint16(at + 10, true), v.getUint32(at + 20, true), v.getUint16(at + 28, true), v.getUint16(at + 30, true), v.getUint16(at + 32, true), v.getUint32(at + 42, true)];
    if (new TextDecoder().decode(b.subarray(at + 46, at + 46 + nameLen)) === "word/document.xml") {
      const from = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      const part = new Blob([b.slice(from, from + size)]);
      const xml = method ? await new Response(part.stream().pipeThrough(new DecompressionStream("deflate-raw"))).text() : await part.text();
      const doc = new DOMParser().parseFromString(xml.replace(/<w:(tab|br|cr)\b[^>]*\/>/g, "<w:t> </w:t>"), "application/xml");
      const read = (p: Element) => [...p.getElementsByTagName("w:t")].map((t) => t.textContent).join("");
      const rows = [...doc.getElementsByTagName("*")].filter((e) => e.tagName === "w:tr" || (e.tagName === "w:p" && !e.closest("w\\:tr")));
      return rows.map((r) => (r.tagName === "w:tr" ? [...r.getElementsByTagName("w:tc")].map((c) => [...c.getElementsByTagName("w:p")].map(read).join(" ")).join("  |  ") : read(r)));
    }
    at += 46 + nameLen + extra + note;
  }
  throw new FileError("broken");
}
