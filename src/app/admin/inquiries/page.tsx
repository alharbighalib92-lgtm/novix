"use client";

import { Mail } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";
import { AdminHead } from "@/components/admin/shell";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";

export default function Inquiries() {
  const { a, d } = useT();
  const list = useStore((s) => s.inquiries);
  const toggle = useStore((s) => s.toggleInquiry);
  return (
    <>
      <AdminHead title={a("inquiries")} />
      {list.length === 0 ? <p className="rounded-[22px] bg-paper p-10 text-center text-graphite">{a("noInquiries")}</p> : (
        <div className="grid gap-3">
          {list.map((i) => (
            <article key={i.id} className="rounded-[22px] bg-paper p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{i.name}{i.company && <span className="font-normal text-graphite"> · {i.company}</span>}</p>
                  <p className="num text-[13px] text-graphite"><span dir="ltr">{i.email}</span> · {d(i.createdAt, true)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone="violet">{i.topic}</Badge>
                  {i.budget && <Badge>{a("budget")}: {i.budget}</Badge>}
                  <Badge tone={i.handled ? "ok" : "warn"}>{i.handled ? a("handled") : a("inquiries")}</Badge>
                </div>
              </div>
              <p className="mt-4 max-w-3xl whitespace-pre-line text-[15px] leading-relaxed text-ink/80">{i.message}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <ButtonLink href={`mailto:${i.email}?subject=NOVIX`} size="sm" variant="outline"><Mail size={15} />{a("reply")}</ButtonLink>
                <Button size="sm" variant="ghost" onClick={() => toggle(i.id)}>{i.handled ? a("markOpen") : a("markHandled")}</Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
