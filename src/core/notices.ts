/** Decides which phone notifications exist and when each one fires. Pure, so it can be tested without a phone. */
import { Range } from "./climate";
import { CROPS } from "./crops";
import { Day, addDays, short } from "./date";
import { reminders } from "./garden";
import { upcoming } from "./sow";
import { State } from "./types";
import { Weather, alerts, rainTotals } from "./weather";

export type Notice = { key: string; title: string; body: string; at: number; kind: "frost" | "alert" | "sow" | "batch" | "return" };

const local = (day: Day, hour: number) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), hour).getTime();
export const MAX_NOTICES = 40;

export function plan(o: { state: State; weather: Weather | null; pro: boolean; today: Day; now: number; sent: string[]; spring: Range | null; fall: Range | null }): Notice[] {
  const { state, weather, pro, today, now, sent } = o, out: Notice[] = [];

  // Protective cold alerts: free, named, once per cold night. Sent the afternoon before, or right away if that has passed.
  for (const a of alerts(state.batches, weather, today).filter((x) => x.protective && x.day)) {
    const key = `cold:${a.id}:${a.day}`;
    const when = local(addDays(a.day!, -1), 16);
    if (when > now) out.push({ key, kind: "frost", title: a.title, body: `${a.risk} ${a.action} ${a.by}.`, at: when });
    else if (a.day! >= today && !sent.includes(key)) out.push({ key, kind: "frost", title: a.title, body: `${a.risk} ${a.action} ${a.by}.`, at: now + 5000 });
  }
  // Other weather alerts are Pro, once per day per alert.
  if (pro) for (const a of alerts(state.batches, weather, today).filter((x) => !x.protective)) {
    const key = `alert:${a.id}:${a.day ?? today}`;
    if (local(today, 16) > now) out.push({ key, kind: "alert", title: a.title, body: `${a.risk} ${a.action} ${a.by}.`, at: local(today, 16) });
  }

  // Sowing reminders: the morning each window opens, for crops the grower keeps seed or batches for.
  if (o.spring && o.fall) {
    const mine = new Set([...state.packets.map((p) => p.cropId), ...state.batches.map((b) => b.cropId)]);
    const seen = new Set<string>();
    for (const t of upcoming(CROPS.filter((c) => mine.has(c.id)), o.spring, o.fall, today, 400)) {
      if (t.open) continue;
      const key = `sow:${t.crop.id}:${t.action}:${t.window.from}`, when = local(t.window.from, 8);
      if (when > now && !seen.has(key)) { seen.add(key); out.push({ key, kind: "sow", title: `${t.action} ${t.crop.name} starting today`, body: `Your window runs ${short(t.window.from)} to ${short(t.window.to)}.`, at: when }); }
    }
  }

  // Batch care in the next 14 days, at 8 AM.
  const rain = rainTotals(state.journal, state.gauges, today);
  for (const r of reminders(state.batches, today, { inches48: rain.h48 })) {
    if (r.due < today || r.due > addDays(today, 14)) continue;
    const when = local(r.due, 8);
    if (when > now) out.push({ key: `batch:${r.batchId}:${r.kind}:${r.due}`, kind: "batch", title: r.title, body: r.why, at: when });
  }
  if (state.batches.some((x) => x.stage === "hardening") && local(today, 18) > now) out.push({ key: `in:${today}`, kind: "batch", title: "Bring your seedlings in", body: "Check tonight's low before leaving anything out.", at: local(today, 18) });

  // Frost first, then soonest. Never more than the cap.
  const rank = { frost: 0, alert: 1, sow: 2, batch: 2, return: 2 } as const;
  const seenKey = new Set<string>();
  return out.filter((n) => !seenKey.has(n.key) && !!seenKey.add(n.key)).sort((a, b) => rank[a.kind] - rank[b.kind] || a.at - b.at).slice(0, MAX_NOTICES);
}
