/** The one weather engine. Sowing, hardening off, reminders, alerts and the journal all read from here. */
import { Crop, cropById } from "./crops";
import { Day, addDays, long, short } from "./date";
import { DayForecast } from "./garden";
import { Batch, JournalDay, RainGauge } from "./types";

export type Hour = { time: string; day: Day; tempF: number; rh: number | null; dewF: number | null; windMph: number; pop: number; sky: string };
export type Obs = { time: string; day: Day; tempF: number | null; rh: number | null; rainIn: number | null };
export type Weather = { zip?: string; fetched: number; hours: Hour[]; days: (DayForecast & { pop: number; sky: string })[]; obs: Obs[] };

const f = (c: number | null | undefined) => (c == null ? null : (c * 9) / 5 + 32);
const mph = (s: string) => Math.max(0, ...(s.match(/\d+/g) ?? ["0"]).map(Number));

/* eslint-disable @typescript-eslint/no-explicit-any */
export function parseHourly(json: any): Hour[] {
  return (json?.properties?.periods ?? []).map((p: any) => ({
    time: p.startTime, day: String(p.startTime).slice(0, 10),
    tempF: p.temperatureUnit === "C" ? f(p.temperature)! : p.temperature,
    rh: p.relativeHumidity?.value ?? null, dewF: f(p.dewpoint?.value), windMph: mph(String(p.windSpeed ?? "0")),
    pop: p.probabilityOfPrecipitation?.value ?? 0, sky: p.shortForecast ?? "",
  }));
}

/** Rain amounts from the gridpoint data, millimetres over a period, assigned to the day it starts. */
export function parseGrid(json: any): { rain: Record<Day, number>; gust: Record<Day, number> } {
  const rain: Record<Day, number> = {}, gust: Record<Day, number> = {};
  for (const v of json?.properties?.quantitativePrecipitation?.values ?? []) { const d = String(v.validTime).slice(0, 10); rain[d] = (rain[d] ?? 0) + (v.value ?? 0) / 25.4; }
  for (const v of json?.properties?.windGust?.values ?? []) { const d = String(v.validTime).slice(0, 10); gust[d] = Math.max(gust[d] ?? 0, (v.value ?? 0) * 0.621371); }
  return { rain, gust };
}

export function parseObs(json: any, localDay: (iso: string) => Day): Obs[] {
  return (json?.features ?? []).map((x: any) => {
    const p = x.properties;
    return { time: p.timestamp, day: localDay(p.timestamp), tempF: f(p.temperature?.value), rh: p.relativeHumidity?.value ?? null, rainIn: p.precipitationLastHour?.value == null ? null : p.precipitationLastHour.value / 25.4 };
  });
}

export function dailyFrom(hours: Hour[], grid: { rain: Record<Day, number>; gust: Record<Day, number> }): Weather["days"] {
  const byDay = new Map<Day, Hour[]>();
  for (const h of hours) byDay.set(h.day, [...(byDay.get(h.day) ?? []), h]);
  return [...byDay.entries()].slice(0, 7).map(([day, hs]) => ({
    day, low: Math.round(Math.min(...hs.map((h) => h.tempF))), high: Math.round(Math.max(...hs.map((h) => h.tempF))),
    windMph: Math.round(Math.max(grid.gust[day] ?? 0, ...hs.map((h) => h.windMph))), rain: Math.round((grid.rain[day] ?? 0) * 100) / 100,
    pop: Math.max(...hs.map((h) => h.pop)), sky: hs[Math.floor(hs.length / 2)].sky,
  }));
}

export const confidence = (i: number) => (i <= 1 ? "Solid" : i <= 3 ? "Good" : "Rough outline");

/** Frost forms with air a few degrees above freezing on still clear nights, so the two are kept apart. */
export const coldKind = (low: number): "hard freeze" | "freeze" | "frost" | null => (low <= 28 ? "hard freeze" : low <= 32 ? "freeze" : low <= 36 ? "frost" : null);

export function observedDays(obs: Obs[]) {
  const m = new Map<Day, { lo: number; hi: number; rain: number; chill: number; n: number }>();
  const seenHour = new Set<string>();
  for (const o of [...obs].sort((a, b) => a.time.localeCompare(b.time))) {
    const key = o.time.slice(0, 13);
    if (seenHour.has(key)) continue;
    seenHour.add(key);
    const d = m.get(o.day) ?? { lo: Infinity, hi: -Infinity, rain: 0, chill: 0, n: 0 };
    if (o.tempF != null) { d.lo = Math.min(d.lo, o.tempF); d.hi = Math.max(d.hi, o.tempF); d.n++; if (o.tempF >= 32 && o.tempF <= 45) d.chill++; }
    d.rain += o.rainIn ?? 0;
    m.set(o.day, d);
  }
  return m;
}

/** Folds new observations into the season record. A day already recorded is only replaced by a fuller one. */
export function updateJournal(journal: JournalDay[], w: Weather, today: Day): JournalDay[] {
  const map = new Map(journal.map((j) => [j.day, { ...j }]));
  const blank = (day: Day): JournalDay => ({ day, forecastLow: null, actualLow: null, actualHigh: null, rain: null, chill: 0, note: "" });
  for (const [day, d] of observedDays(w.obs)) {
    if (day >= today || d.n < 18) continue;
    const j = map.get(day) ?? blank(day);
    j.actualLow = Math.round(d.lo); j.actualHigh = Math.round(d.hi); j.rain = Math.round(d.rain * 100) / 100; j.chill = d.chill;
    map.set(day, j);
  }
  const tomorrow = w.days.find((d) => d.day === addDays(today, 1));
  if (tomorrow) { const j = map.get(tomorrow.day) ?? blank(tomorrow.day); j.forecastLow = tomorrow.low; map.set(tomorrow.day, j); }
  return [...map.values()].sort((a, b) => a.day.localeCompare(b.day)).slice(-1100);
}

/** Grower gauge readings outrank the station for the same day. */
export function rainTotals(journal: JournalDay[], gauges: RainGauge[], today: Day) {
  const byDay = new Map<Day, number>();
  for (const j of journal) if (j.rain != null) byDay.set(j.day, j.rain);
  for (const g of gauges) byDay.set(g.day, g.inches);
  const since = (from: Day) => Math.round([...byDay].filter(([d]) => d >= from && d <= today).reduce((n, [, v]) => n + v, 0) * 100) / 100;
  return { h24: since(addDays(today, -1)), h48: since(addDays(today, -2)), d7: since(addDays(today, -7)), season: since(`${today.slice(0, 4)}-01-01`), days: [...byDay.keys()].filter((d) => d >= `${today.slice(0, 4)}-01-01`).length };
}

export const gddDay = (low: number, high: number, base: number, ceil: number) => {
  const lo = Math.min(Math.max(low, base), ceil), hi = Math.min(Math.max(high, base), ceil);
  return Math.max(0, (lo + hi) / 2 - base);
};

export function gddSince(journal: JournalDay[], from: Day, c: { gddBase: number; gddCeil: number }) {
  let total = 0, days = 0;
  for (const j of journal) if (j.day >= from && j.actualLow != null && j.actualHigh != null) { total += gddDay(j.actualLow, j.actualHigh, c.gddBase, c.gddCeil); days++; }
  return { total: Math.round(total), days };
}

/** Heat a crop wants to mature, from its days to maturity at a typical 70 degree growing day. */
export const gddWanted = (c: Crop) => Math.round(c.maturity[0] * (70 - c.gddBase));

export const chillTotal = (journal: JournalDay[], today: Day) => {
  const start = today.slice(5) >= "10-01" ? `${today.slice(0, 4)}-10-01` : `${+today.slice(0, 4) - 1}-10-01`;
  return journal.filter((j) => j.day >= start && j.day <= today).reduce((n, j) => n + j.chill, 0);
};

export const leafWet = (h: Hour) => (h.dewF != null && h.tempF - h.dewF <= 4) || (h.rh ?? 0) >= 90 || h.pop >= 70;

export type Flag = { name: string; detail: string; moves: string[] };
export function diseaseFlags(hours: Hour[]): Flag[] {
  const next = hours.slice(0, 48), out: Flag[] = [];
  const blight = next.filter((h) => leafWet(h) && h.tempF >= 60 && h.tempF <= 82).length;
  const mildew = next.filter((h) => (h.rh ?? 0) >= 70 && !(h.pop >= 70) && h.tempF >= 62 && h.tempF <= 85).length;
  if (blight >= 14) out.push({ name: "Blight weather", detail: `About ${blight} warm wet leaf hours in the next two days.`, moves: ["Water at the soil in the morning, never over the leaves", "Strip leaves touching the ground", "Stake and space for airflow", "Check lower leaves daily and bag anything spotted"] });
  if (mildew >= 20) out.push({ name: "Mildew weather", detail: `About ${mildew} warm humid hours in the next two days.`, moves: ["Thin crowded growth so air moves", "Water in the morning at the base", "Remove the first dusty leaves", "Pick resistant varieties for the next sowing"] });
  return out;
}

export type Alert = { id: string; level: "urgent" | "soon" | "note"; protective: boolean; title: string; risk: string; action: string; by: string; batchId?: string; day?: Day };

/** Every alert names what is at risk, what to do, and by when. No planting at risk means no alert. */
export function alerts(batches: Batch[], w: Weather | null, today: Day): Alert[] {
  if (!w) return [];
  const live = batches.filter((b) => !["harvested", "lost", "closed", "hydro"].includes(b.stage));
  const out = live.filter((b) => b.stage === "outside" || b.stage === "hardening");
  const found: Alert[] = [];
  const next = w.days.filter((d) => d.day >= today).slice(0, 4);
  for (const b of out) {
    const c = cropById(b.cropId), name = `${c.name} ${b.variety}`.trim();
    const place = b.stage === "hardening" ? "hardening off" : b.where === "container" ? "in containers" : "in the bed";
    const limit = (c.tender === "tender" ? 38 : c.tender === "half" ? 31 : 26) + b.sensitivity * 3;
    const cold = next.find((d) => d.low <= limit);
    if (cold) {
      const kind = coldKind(cold.low);
      found.push({ id: `cold-${b.id}`, batchId: b.id, day: cold.day, level: "urgent", protective: true, title: `${kind ? kind[0].toUpperCase() + kind.slice(1) : "Cold night"} for your ${name}`, risk: `${name} ${place}. Low of ${cold.low} on ${long(cold.day)}.`, action: b.where === "container" || b.stage === "hardening" ? "Bring them inside." : kind === "freeze" || kind === "hard freeze" ? "Cover with cloth to the ground, or lift what you can." : "Lay row cover over them.", by: `By dusk ${cold.day === today ? "today" : short(addDays(cold.day, -1))}` });
    }
    const hot = next.find((d) => d.high >= c.heatMax - b.sensitivity * 3);
    if (hot) found.push({ id: `heat-${b.id}`, batchId: b.id, level: "soon", protective: false, title: `Heat stress for your ${name}`, risk: `${name} ${place}. High of ${hot.high} on ${long(hot.day)}.`, action: "Water deeply early and rig afternoon shade.", by: `By the morning of ${short(hot.day)}` });
    const windy = next.find((d) => d.windMph >= (b.stage === "hardening" ? 22 : 30) - b.sensitivity * 4);
    if (windy) found.push({ id: `wind-${b.id}`, batchId: b.id, level: "soon", protective: false, title: `Wind ahead for your ${name}`, risk: `${name} ${place}. Gusts near ${windy.windMph} mph on ${long(windy.day)}.`, action: b.stage === "hardening" ? "Move them to a sheltered wall or keep them in." : "Stake, tie and secure row cover.", by: `Before ${short(windy.day)}` });
    else {
      const dry = next.find((d) => d.windMph >= 15 && d.rain === 0 && d.high >= 75);
      if (dry && b.where === "container") found.push({ id: `dry-${b.id}`, batchId: b.id, level: "note", protective: false, title: `Drying wind for your ${name}`, risk: `${name} in containers will dry fast on ${long(dry.day)}.`, action: "Check pots at midday and water if light.", by: `On ${short(dry.day)}` });
    }
  }
  const flags = diseaseFlags(w.hours);
  for (const b of out) {
    const c = cropById(b.cropId);
    for (const fl of flags) {
      const hit = fl.name === "Blight weather" ? ["tomato", "pepper", "eggplant"].includes(c.id) : ["cucumber", "summer-squash", "winter-squash", "pumpkin", "muskmelon", "zinnia", "pea"].includes(c.id);
      if (hit) found.push({ id: `${fl.name}-${b.id}`, batchId: b.id, level: "soon", protective: false, title: `${fl.name} for your ${c.name} ${b.variety}`, risk: fl.detail, action: fl.moves.join(". ") + ".", by: "Start today" });
    }
  }
  const order = { urgent: 0, soon: 1, note: 2 };
  return found.sort((a, b) => order[a.level] - order[b.level]);
}

/** The next night at or below 36 in the forecast, in grower words. */
export function nextCold(w: Weather | null, today: Day) {
  const d = w?.days.find((x) => x.day >= today && coldKind(x.low));
  return d ? { day: d.day, low: d.low, kind: coldKind(d.low)! } : null;
}

/** Leans the thirty year average toward this year when recent nights run warm or cold against forecast. */
export function sharpen(springRiskPct: number, w: Weather | null, today: Day, targetDay: Day) {
  if (!w) return { percent: springRiskPct, why: "No forecast yet, so this is the thirty year record alone." };
  const covered = w.days.filter((d) => d.day >= targetDay);
  if (!covered.length) return { percent: springRiskPct, why: "That date is past the forecast, so this is the thirty year record alone." };
  const min = Math.min(...covered.map((d) => d.low));
  const percent = min <= 32 ? Math.max(springRiskPct, 80) : min >= 45 ? Math.round(springRiskPct * 0.6) : springRiskPct;
  return { percent, why: `Coldest forecast night from ${short(targetDay)} is ${min}, blended with the thirty year record.` };
}

/** A soil estimate from the recent air temperature. Always labeled as an estimate. */
export function soilEstimate(journal: JournalDay[], w: Weather | null) {
  const temps = journal.filter((j) => j.actualLow != null).slice(-7).map((j) => (j.actualLow! + j.actualHigh!) / 2);
  const source = temps.length >= 3 ? temps : (w?.days ?? []).slice(0, 3).map((d) => (d.low + d.high) / 2);
  return source.length ? Math.round(source.reduce((a, b) => a + b, 0) / source.length) : null;
}

export function forecastMisses(journal: JournalDay[]) {
  return journal.filter((j) => j.forecastLow != null && j.actualLow != null && Math.abs(j.forecastLow - j.actualLow) >= 5);
}
