"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useT } from "@/lib/use-t";
import { cx } from "@/lib/format";

export function Drawer({ open, onClose, title, children, footer, className }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; className?: string }) {
  const { locale } = useT();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    setTimeout(() => panel.current?.querySelector<HTMLElement>("input,textarea,select,button")?.focus(), 50);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, [open, onClose]);
  const from = locale === "ar" ? "-100%" : "100%";
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          <motion.div className="absolute inset-0 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={cx("absolute inset-y-0 end-0 flex w-full flex-col bg-paper shadow-2xl", className ?? "max-w-2xl")}
            initial={{ x: from }}
            animate={{ x: 0 }}
            exit={{ x: from }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center justify-between border-b border-line px-7 py-5">
              <h2 className="text-[19px] font-semibold">{title}</h2>
              <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-mist" aria-label={locale === "ar" ? "إغلاق" : "Close"}>
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-7 py-6">{children}</div>
            {footer && <div className="flex justify-end gap-3 border-t border-line px-7 py-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Confirm({ open, title, body, confirm, cancel, onConfirm, onClose }: { open: boolean; title: string; body: string; confirm: string; cancel: string; onConfirm: () => void; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-5">
          <motion.div className="absolute inset-0 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div role="alertdialog" aria-modal="true" aria-label={title} className="relative w-full max-w-md rounded-[24px] bg-paper p-7"
            initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.2 }}>
            <h2 className="text-[19px] font-semibold">{title}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-graphite">{body}</p>
            <div className="mt-7 flex justify-end gap-3">
              <button autoFocus onClick={onClose} className="h-11 rounded-full border border-line px-5 text-[15px] hover:border-ink">{cancel}</button>
              <button onClick={() => { onConfirm(); onClose(); }} className="h-11 rounded-full bg-bad px-5 text-[15px] text-paper hover:opacity-90">{confirm}</button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
