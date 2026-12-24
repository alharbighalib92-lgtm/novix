"use client";

import { Download, FileText, Loader2, X } from "lucide-react";
import { fileExt, fileSize, isImage } from "@/lib/chat";
import { useT } from "@/lib/use-t";
import type { FileRef } from "@/lib/types";
import { cx } from "@/lib/format";

export type UploadError = "too-large" | "type" | "many" | "failed";

/** Uploads one file to an order's chat, or to the site chat when `orderId` is null, reporting progress from 0 to 1. */
export function uploadFile(orderId: string | null, file: File, onProgress: (p: number) => void): Promise<FileRef> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/files");
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      const body = xhr.response as (FileRef & { error?: string }) | null;
      if (xhr.status === 200 && body?.id) resolve(body);
      else reject(new Error(xhr.status === 413 ? "too-large" : xhr.status === 415 ? "type" : xhr.status === 429 ? "many" : "failed"));
    };
    xhr.onerror = () => reject(new Error("failed"));
    const fd = new FormData();
    if (orderId === null) fd.append("chat", "1");
    else fd.append("orderId", orderId);
    fd.append("file", file);
    xhr.send(fd);
  });
}

const fileUrl = (id: string, download = false) => `/api/files/${id}${download ? "?dl=1" : ""}`;

/** Files inside a sent message. */
export function MessageFiles({ files, mine, fill = "bg-ink hover:bg-ink/85" }: { files: FileRef[]; mine: boolean; fill?: string }) {
  const { t } = useT();
  return (
    <div className={cx("flex flex-col gap-2", mine ? "items-end" : "items-start")}>
      {files.map((f) =>
        isImage(f.type) ? (
          <a key={f.id} href={fileUrl(f.id)} target="_blank" rel="noopener" className="group block overflow-hidden rounded-3xl border border-line bg-paper">
            {/* eslint-disable-next-line @next/next/no-img-element -- private, signed-in file */}
            <img src={fileUrl(f.id)} alt={f.name} loading="lazy" className="block max-h-64 max-w-[260px] object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
          </a>
        ) : (
          <a
            key={f.id}
            href={fileUrl(f.id, true)}
            className={cx(
              "flex w-[260px] max-w-full items-center gap-3 rounded-3xl px-3.5 py-3 transition-colors",
              mine ? cx("text-paper", fill) : "bg-paper text-ink shadow-[0_1px_0_var(--color-line)] hover:bg-lav/50",
            )}
            aria-label={`${t("chat.download")} ${f.name}`}
          >
            <FileBadge name={f.name} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-medium" dir="auto">{f.name}</span>
              <span className={cx("num block text-[12px]", mine ? "text-paper/60" : "text-graphite")}><span dir="ltr">{fileSize(f.size)}</span></span>
            </span>
            <Download size={17} className={mine ? "text-paper/70" : "text-graphite"} />
          </a>
        ),
      )}
    </div>
  );
}

function FileBadge({ name }: { name: string }) {
  const ext = fileExt(name);
  return (
    <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet text-paper">
      <FileText size={20} strokeWidth={1.6} />
      <span className="absolute -bottom-1 rounded-md bg-paper px-1 text-[9px] font-bold uppercase text-violet-deep ring-1 ring-line">{ext}</span>
    </span>
  );
}

export type Draft = { key: string; file: File; progress: number; ref?: FileRef; error?: UploadError; preview?: string };

/** A file waiting in the composer: uploading, ready, or failed. */
export function DraftChip({ d, onRemove }: { d: Draft; onRemove: () => void }) {
  const { t } = useT();
  const busy = !d.ref && !d.error;
  const err = d.error === "too-large" ? t("chat.tooBig") : d.error === "type" ? t("chat.badType") : d.error === "many" ? t("chat.tooMany") : d.error ? t("chat.upFailed") : null;
  return (
    <div className={cx("relative flex w-[220px] shrink-0 items-center gap-2.5 rounded-2xl border p-2 pe-8", err ? "border-bad/40 bg-bad/5" : "border-line bg-paper")}>
      {d.preview ? (
        // eslint-disable-next-line @next/next/no-img-element -- local preview
        <img src={d.preview} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
      ) : (
        <FileBadge name={d.file.name} />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium" dir="auto">{d.file.name}</span>
        {err ? (
          <span className="block text-[11.5px] leading-tight text-bad">{err}</span>
        ) : busy ? (
          <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-line">
            <span className="block h-full rounded-full bg-violet transition-[width] duration-200" style={{ width: `${Math.max(6, d.progress * 100)}%` }} />
          </span>
        ) : (
          <span className="num block text-[11.5px] text-graphite"><span dir="ltr">{fileSize(d.file.size)}</span></span>
        )}
      </span>
      {busy && <Loader2 size={14} className="absolute end-2.5 top-2.5 animate-spin text-violet" aria-label={t("chat.uploading")} />}
      {!busy && (
        <button type="button" onClick={onRemove} className="absolute end-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full text-graphite hover:bg-mist hover:text-ink" aria-label={t("chat.remove")}>
          <X size={14} />
        </button>
      )}
    </div>
  );
}
