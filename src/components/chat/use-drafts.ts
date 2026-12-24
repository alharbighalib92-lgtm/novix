"use client";

import { useRef, useState } from "react";
import { uploadFile, type Draft, type UploadError } from "@/components/account/attachments";
import { FILE_EXTS, MAX_FILE_MB, fileExt } from "@/lib/chat";

const MAX = MAX_FILE_MB * 1024 * 1024;

/** Phone photos are often over the limit, so a large one is redrawn smaller before it's sent. */
async function fit(file: File): Promise<File> {
  if (file.size <= MAX || !/^image\/(png|jpeg|webp)$/.test(file.type)) return file;
  try {
    const img = await createImageBitmap(file);
    const k = Math.min(1, 2400 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.88));
    return blob ? new File([blob], file.name.replace(/\.[^.]*$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

/** Files picked for the next site chat message. They upload one after another, so the first can start the chat. */
export function useDrafts() {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const seq = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const patch = (key: string, p: Partial<Draft>) => setDrafts((ds) => ds.map((x) => (x.key === key ? { ...x, ...p } : x)));

  const add = (files: File[]) => {
    for (const file of files.slice(0, 10 - drafts.length)) {
      const key = `d-${++seq.current}`;
      const known = FILE_EXTS.includes(fileExt(file.name));
      const preview = /^image\/(png|jpeg|webp|gif)$/.test(file.type) ? URL.createObjectURL(file) : undefined;
      setDrafts((ds) => [...ds, { key, file, progress: 0, preview, error: known ? undefined : "type" }]);
      if (!known) continue;
      queue.current = queue.current.then(async () => {
        const ready = await fit(file);
        if (ready.size > MAX) return patch(key, { error: "too-large" });
        try {
          patch(key, { ref: await uploadFile(null, ready, (progress) => patch(key, { progress })), progress: 1 });
        } catch (e) {
          patch(key, { error: ((e as Error).message as UploadError) || "failed" });
        }
      });
    }
  };
  const remove = (key: string) =>
    setDrafts((ds) => {
      const x = ds.find((y) => y.key === key);
      if (x?.preview) URL.revokeObjectURL(x.preview);
      return ds.filter((y) => y.key !== key);
    });
  return { drafts, add, remove, set: setDrafts };
}
