"use client";

import { useRef, useState } from "react";
import { FileUp, LoaderCircle } from "lucide-react";
import { cx } from "@/lib/format";
import { useTr } from "./kit";
import { ACCEPT, FileError, readFile, type ReadError } from "./read-file";

/** Choose or drop a file and get its lines. It's read on the visitor's own device. */
export function FilePick({ onRead, className }: { onRead: (name: string, lines: string[]) => void; className?: string }) {
  const { tr } = useTr();
  const box = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [err, setErr] = useState<ReadError | null>(null);
  const read = async (f?: File) => {
    if (!f || busy) return;
    setErr(null);
    setBusy(true);
    try {
      const lines = await readFile(f);
      onRead(f.name, lines);
    } catch (e) {
      setErr(e instanceof FileError ? e.why : "broken");
    }
    setBusy(false);
    if (box.current) box.current.value = "";
  };
  return (
    <div className={className}>
      <input ref={box} type="file" accept={ACCEPT} className="sr-only" tabIndex={-1} aria-label={tr("ارفع ملفك", "Upload your file")} onChange={(e) => void read(e.target.files?.[0])} />
      <button
        type="button"
        onClick={() => box.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void read(e.dataTransfer.files[0]); }}
        aria-busy={busy}
        className={cx("flex w-full items-center gap-4 rounded-[22px] border-2 border-dashed px-5 py-5 text-start transition-colors", over ? "border-violet bg-lav" : "border-black/25 hover:border-violet hover:bg-lav/50")}
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ink text-white">{busy ? <LoaderCircle size={21} className="animate-spin" /> : <FileUp size={21} />}</span>
        <span><span className="block text-[16px] font-semibold">{busy ? tr("أقرأ الملف", "Reading the file") : tr("ارفع ملفك", "Upload your file")}</span><span className="mt-0.5 block text-[13.5px] leading-relaxed text-black/65">{tr("PDF أو Word أو نص. يُقرأ داخل جهازك وما ينرفع لأي مكان.", "PDF, Word or text. It's read on your device and never leaves it.")}</span></span>
      </button>
      {err && (
        <p role="alert" className="mt-2 text-[13.5px] leading-relaxed text-bad">
          {{
            type: tr("هذا النوع ما يدعمه النموذج. جرّب PDF أو Word (docx) أو ملف نصي.", "This model can't read that type. Try a PDF, Word (docx) or text file."),
            size: tr("الملف أكبر من 10 ميقا. جرّب ملفاً أصغر.", "The file is over 10 MB. Try a smaller one."),
            empty: tr("ما لقيت كلاماً مكتوباً في الملف. غالباً هو صورة، والنموذج يقرأ النصوص فقط.", "There's no text in this file. It's probably a scan, and this model only reads text."),
            broken: tr("ما قدرت أفتح الملف. تأكد إنه سليم وما عليه كلمة مرور.", "The file won't open. Check that it isn't damaged or password protected."),
          }[err]}
        </p>
      )}
    </div>
  );
}
