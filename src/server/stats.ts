import { createHash } from "node:crypto";
import { db } from "./db";
import type { VisitStats } from "@/lib/types";

const RIYADH = "(now() at time zone 'Asia/Riyadh')::date";

/** Paid orders per service. Cancelled orders, and orders paid with the wallet's test money, don't count. */
export async function paidOrders(): Promise<Record<string, number>> {
  const r = await db().query(
    `select o.data->>'serviceId' as service, count(distinct o.id)::int as n
     from docs o join docs p on p.kind = 'payment' and p.data->>'orderId' = o.id and p.data->>'status' = 'paid'
     where o.kind = 'order' and o.data->>'status' <> 'cancelled'
       and not (p.data->>'method' = 'wallet' and exists (
         select 1 from docs w where w.kind = 'wallet' and w.id = p.data->>'userId' and w.data->'txs' @> '[{"demo": true}]'))
     group by 1`,
  );
  return Object.fromEntries(r.rows.map((x) => [x.service, x.n]));
}

/** Counts one opened page. Keeps a code that changes daily, not the address, and drops it two days later. */
export async function countVisit(ip: string, agent: string) {
  const day = (await db().query(`select ${RIYADH}::text as day`)).rows[0].day as string;
  const visitor = createHash("sha256").update(`visit|${day}|${ip}|${agent}|${process.env.DATABASE_URL ?? ""}`).digest("hex").slice(0, 24);
  const r = await db().query(
    `with v as (
       insert into visits(day, visitor) values ($1::date, $2)
       on conflict (day, visitor) do update set last_at = now()
       returning (xmax = 0) as fresh
     )
     insert into visit_days(day, people, views) select $1::date, fresh::int, 1 from v
     on conflict (day) do update set people = visit_days.people + excluded.people, views = visit_days.views + 1
     returning views`,
    [day, visitor],
  );
  if (r.rows[0].views === 1) await db().query("delete from visits where day < $1::date - 1", [day]);
}

export async function visitStats(): Promise<VisitStats> {
  const [days, sum, live] = await Promise.all([
    db().query(
      `select d::date::text as day, coalesce(v.people, 0) as people, coalesce(v.views, 0) as views
       from generate_series(${RIYADH} - 29, ${RIYADH}, interval '1 day') d left join visit_days v on v.day = d::date order by d`,
    ),
    db().query("select coalesce(sum(people), 0)::int as n from visit_days"),
    db().query("select count(distinct visitor)::int as n from visits where last_at > now() - interval '5 minutes'"),
  ]);
  return { now: live.rows[0].n, total: sum.rows[0].n, days: days.rows };
}
