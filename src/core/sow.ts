import { Crop } from "./crops";
import { Day, addDays, diffDays } from "./date";
import { Range } from "./climate";

export type Window = { from: Day; to: Day };
export type Plan = { indoor: Window | null; transplant: Window | null; direct: Window | null; fall: Window | null; harvest: Window | null };

const win = (a: Day, b: Day): Window => (a <= b ? { from: a, to: b } : { from: b, to: a });

/** Works forward from the last spring freeze and backward from the first fall freeze. */
export function sowPlan(c: Crop, spring: Range, fall: Range): Plan {
  const f = spring.average;
  const w = (n: number) => addDays(f, n * 7);
  const indoor = c.indoor ? win(w(-c.indoor[0]), w(-c.indoor[1])) : null;
  const transplant = c.transplant ? win(w(c.transplant[0]), w(c.transplant[1])) : null;
  const direct = c.direct ? win(w(c.direct[0]), w(c.direct[1])) : null;
  let harvest: Window | null = null;
  const start = c.maturityFrom === "transplant" ? transplant : direct ?? transplant;
  if (start) harvest = { from: addDays(start.from, c.maturity[0]), to: addDays(start.from, c.maturity[1] + 21) };
  let fallWin: Window | null = null;
  if (c.fallSow) {
    // Fall crops grow into shorter days, so allow two extra weeks, and a month before that to stagger.
    const hardyBonus = c.tender === "hardy" ? 14 : 0;
    const latest = addDays(fall.average, -(c.maturity[1] + 14) + hardyBonus);
    const lead = c.direct ? 0 : 42;
    fallWin = { from: addDays(latest, -21 - lead), to: addDays(latest, -lead) };
  }
  return { indoor, transplant, direct, fall: fallWin, harvest };
}

export type Task = { crop: Crop; action: "Sow indoors" | "Transplant" | "Direct sow" | "Fall sow"; window: Window; days: number; open: boolean };

/** What is open now or coming, soonest first. */
export function upcoming(crops: Crop[], spring: Range, fall: Range, today: Day, horizon = 120): Task[] {
  const out: Task[] = [];
  for (const crop of crops) {
    const p = sowPlan(crop, spring, fall);
    const list: [Task["action"], Window | null][] = [["Sow indoors", p.indoor], ["Transplant", p.transplant], ["Direct sow", p.direct], ["Fall sow", p.fall]];
    for (const [action, window] of list) {
      if (!window || window.to < today) continue;
      const open = window.from <= today;
      const days = open ? diffDays(today, window.to) : diffDays(today, window.from);
      if (open || days <= horizon) out.push({ crop, action, window, days, open });
    }
  }
  return out.sort((a, b) => Number(b.open) - Number(a.open) || a.days - b.days || a.crop.name.localeCompare(b.crop.name));
}
