"use client";

import Image from "next/image";
import { Play } from "lucide-react";
import { useT } from "@/lib/use-t";

/** A picture of the model as it opens, in the visitor's language. The model itself loads when it's chosen. */
export function Shot({ id }: { id: string }) {
  const { locale } = useT();
  return (
    <span className="relative block aspect-[1180/740] overflow-hidden rounded-[24px] bg-mist ring-1 ring-line">
      <Image src={`/demo/shots/${id}-${locale}.webp`} alt="" fill sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw" className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]" />
      <span className="absolute bottom-4 end-4 flex h-12 w-12 items-center justify-center rounded-full bg-violet text-paper shadow-lg transition-transform group-hover:scale-110"><Play size={18} fill="currentColor" /></span>
    </span>
  );
}
