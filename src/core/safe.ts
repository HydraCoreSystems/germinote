/** Reading saved bytes without ever stopping the app. Each saved piece is checked on its own. */
import { Weather } from "./weather";
import { emptyState, newBatch } from "./defaults";
import { SYSTEMS, targetKey } from "./hydro";
import { Batch, HydroSystem, State } from "./types";

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === "string" && v.length > 0;
export const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const STAGES = ["sown", "germinated", "potted", "hardening", "outside", "hydro", "harvested", "lost", "closed"];

export type Loaded = { state: State; dropped: string[]; quarantine: string | null };

function keep<T>(list: unknown, ok: (x: unknown) => T | null, label: string, dropped: string[]): T[] {
  const out: T[] = []; let bad = 0;
  for (const x of arr(list)) { const r = ok(x); if (r) out.push(r); else bad++; }
  if (!Array.isArray(list) && list !== undefined) dropped.push(`${label} could not be read`);
  else if (bad) dropped.push(`${bad} of ${label}`);
  return out;
}

function batch(x: unknown): Batch | null {
  if (!isObj(x) || !isStr(x.id) || !isStr(x.cropId) || !isDay(x.sown) || !isNum(x.seeds) || !STAGES.includes(x.stage as string)) return null;
  const base = newBatch(x.id, x.cropId, "", null, x.sown, x.seeds);
  const b = { ...base, ...(x as Partial<Batch>) } as Batch;
  b.photos = arr(x.photos).filter((p): p is Batch["photos"][number] => isObj(p) && isStr(p.uri) && isDay(p.day)).map((p) => ({ ...p, caption: String(p.caption ?? ""), id: String(p.id ?? p.uri) }));
  b.notes = arr(x.notes).filter((n): n is Batch["notes"][number] => isObj(n) && isDay(n.day) && typeof n.text === "string");
  b.checks = arr(x.checks).filter((c): c is string => typeof c === "string");
  b.variety = typeof x.variety === "string" ? x.variety : "";
  return b;
}

function system(x: unknown): HydroSystem | null {
  if (!isObj(x) || !isStr(x.id) || !Object.keys(SYSTEMS).includes(x.type as string) || !isNum(x.gallons) || !isDay(x.lastChange)) return null;
  const s = x as unknown as HydroSystem;
  return { ...s, cropId: targetKey(String(x.cropId)), readings: arr(x.readings).filter((r): r is HydroSystem["readings"][number] => isObj(r) && isDay(r.day) && isNum(r.ec) && isNum(r.ph)), findings: arr(x.findings).filter((f): f is HydroSystem["findings"][number] => isObj(f) && isDay(f.day)), tent: arr(x.tent).filter((t): t is HydroSystem["tent"][number] => isObj(t) && isDay(t.day) && isNum(t.tempF) && isNum(t.rh)), mixes: arr(x.mixes).filter((m): m is HydroSystem["mixes"][number] => isObj(m) && isDay(m.day)) };
}

export function loadState(text: string | null): Loaded {
  const base = emptyState(), dropped: string[] = [];
  if (!text) return { state: base, dropped, quarantine: null };
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { state: base, dropped: ["the saved garden file"], quarantine: text }; }
  if (!isObj(raw)) return { state: base, dropped: ["the saved garden file"], quarantine: text };
  const trip = (t: unknown) => Array.isArray(t) && t.length === 3 && t.every(isNum);
  const site = isObj(raw.site) && isStr(raw.site.zip) && isNum(raw.site.lat) && isNum(raw.site.lon) && trip(raw.site.spring32) && trip(raw.site.fall32) ? (raw.site as unknown as State["site"]) : null;
  if (raw.site && !site) dropped.push("your ZIP code setup");
  const settings = isObj(raw.settings) ? raw.settings : {};
  const state: State = {
    ...base, v: 1, site,
    offsets: keep(raw.offsets, (x) => (isObj(x) && isStr(x.id) && isNum(x.days) ? (x as unknown as State["offsets"][number]) : null), "microclimate offsets", dropped),
    packets: keep(raw.packets, (x) => (isObj(x) && isStr(x.id) && isStr(x.cropId) && isNum(x.qty) ? (x as unknown as State["packets"][number]) : null), "seed packets", dropped),
    tests: keep(raw.tests, (x) => (isObj(x) && isStr(x.id) && isStr(x.packetId) && isNum(x.seeds) && isNum(x.sprouted) && isDay(x.day) ? (x as unknown as State["tests"][number]) : null), "germination tests", dropped),
    batches: keep(raw.batches, batch, "batches", dropped),
    trays: keep(raw.trays, (x) => (isObj(x) && isStr(x.id) && isNum(x.rows) && isNum(x.cols) && x.rows > 0 && x.cols > 0 ? { ...(x as unknown as State["trays"][number]), name: String(x.name ?? "Tray"), cells: Array.from({ length: (x.rows as number) * (x.cols as number) }, (_, i) => (typeof arr(x.cells)[i] === "string" ? (arr(x.cells)[i] as string) : null)) } : null), "tray maps", dropped),
    successions: keep(raw.successions, (x) => (isObj(x) && isStr(x.id) && isStr(x.cropId) && isDay(x.first) && isNum(x.everyDays) && isNum(x.times) ? (x as unknown as State["successions"][number]) : null), "succession plans", dropped),
    gauges: keep(raw.gauges, (x) => (isObj(x) && isDay(x.day) && isNum(x.inches) ? (x as unknown as State["gauges"][number]) : null), "rain gauge readings", dropped),
    journal: keep(raw.journal, (x) => (isObj(x) && isDay(x.day) ? ({ forecastLow: null, actualLow: null, actualHigh: null, rain: null, chill: 0, note: "", ...(x as object) } as State["journal"][number]) : null), "weather journal days", dropped),
    systems: keep(raw.systems, system, "hydro systems", dropped),
    lines: keep(raw.lines, (x) => (isObj(x) && isStr(x.id) && Array.isArray(x.parts) ? (x as unknown as State["lines"][number]) : null), "nutrient lines", dropped),
    probe: isObj(raw.probe) && isDay(raw.probe.day) && isNum(raw.probe.f) ? (raw.probe as unknown as State["probe"]) : null,
    settings: { ...base.settings, units: settings.units === "L" ? "L" : "gal", moon: settings.moon === true, notify: settings.notify === true, chillCrop: isStr(settings.chillCrop) ? settings.chillCrop : base.settings.chillCrop, chillNeed: isNum(settings.chillNeed) ? settings.chillNeed : base.settings.chillNeed },
  };
  if (!state.lines.length) state.lines = base.lines;
  return { state, dropped, quarantine: dropped.length ? text : null };
}

/** A saved forecast is only a cache. Anything wrong with it means it is thrown away and fetched again. */
export function loadWeather(text: string | null): Weather | null {
  if (!text) return null;
  try {
    const w = JSON.parse(text);
    if (!isObj(w) || !isNum(w.fetched) || !Array.isArray(w.hours) || !Array.isArray(w.days) || !Array.isArray(w.obs)) return null;
    const hoursOk = w.hours.every((h) => isObj(h) && typeof h.time === "string" && isDay(h.day) && isNum(h.tempF) && isNum(h.windMph) && isNum(h.pop));
    const daysOk = w.days.every((d) => isObj(d) && isDay(d.day) && isNum(d.low) && isNum(d.high) && isNum(d.rain) && isNum(d.windMph));
    const obsOk = w.obs.every((o) => isObj(o) && typeof o.time === "string" && isDay(o.day));
    return hoursOk && daysOk && obsOk ? (w as unknown as Weather) : null;
  } catch { return null; }
}

export type SoilCache = { f: number; station: string; miles: number; day: string; zip?: string };
export function loadSoil(text: string | null): SoilCache | null {
  if (!text) return null;
  try { const s = JSON.parse(text); return isObj(s) && isNum(s.f) && isStr(s.station) && isNum(s.miles) && isDay(s.day) ? (s as unknown as SoilCache) : null; } catch { return null; }
}
