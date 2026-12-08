import { Day, fromDoy, addDays, diffDays } from "./date";

type Trip = [number, number, number];
export type StationRow = [string, string, number, number, number, Trip, Trip, Trip | 0, Trip | 0, Trip | 0, Trip | 0];
export type SoilRow = [string, string, number, number];

export const miles = (aLat: number, aLon: number, bLat: number, bLon: number) => {
  const r = Math.PI / 180, dLat = (bLat - aLat) * r, dLon = (bLon - aLon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLon / 2) ** 2;
  return 7917.6 * Math.asin(Math.sqrt(h));
};

export function nearest<T extends [string, string, number, number, ...unknown[]]>(rows: T[], lat: number, lon: number) {
  let best: T | null = null, d = Infinity;
  for (const s of rows) { const m = miles(lat, lon, s[2], s[3]); if (m < d) { d = m; best = s; } }
  return best ? { row: best, miles: d } : null;
}

export type Site = {
  zip: string; place: string; lat: number; lon: number; zone: string | null;
  station: string; stationMiles: number;
  spring32: Trip; fall32: Trip; spring36: Trip | 0; fall36: Trip | 0; spring28: Trip | 0; fall28: Trip | 0;
};

export function buildSite(zip: string, place: string, lat: number, lon: number, zone: string | null, stations: StationRow[]): Site | null {
  const n = nearest(stations, lat, lon);
  if (!n) return null;
  const s = n.row;
  return { zip, place, lat, lon, zone, station: s[1], stationMiles: Math.round(n.miles), spring32: s[5], fall32: s[6], spring36: s[7], fall36: s[8], spring28: s[9], fall28: s[10] };
}

export type Offset = { id: string; label: string; days: number; reason: string };
export type Range = { early: Day; average: Day; late: Day };

/** A positive offset means this spot runs colder: later spring, earlier fall. */
export const offsetDays = (offsets: Offset[]) => offsets.reduce((n, o) => n + o.days, 0);

export function frostRange(site: Site, year: number, season: "spring" | "fall", kind: "frost" | "freeze" | "hard", offsets: Offset[] = []): Range | null {
  const key = (season + (kind === "frost" ? "36" : kind === "freeze" ? "32" : "28")) as "spring32";
  const t = site[key] as Trip | 0;
  if (!t) return null;
  const shift = offsetDays(offsets) * (season === "spring" ? 1 : -1);
  const [early, average, late] = t.map((d) => addDays(fromDoy(year, d), shift));
  return { early, average, late };
}

/** Chance (0 to 100) that a freeze still happens on or after this spring date, read between the NOAA points. */
export function springRisk(r: Range, day: Day): number {
  const pts: [number, number][] = [[-14, 100], [0, 90], [diffDays(r.early, r.average), 50], [diffDays(r.early, r.late), 10], [diffDays(r.early, r.late) + 14, 0]];
  const x = diffDays(r.early, day);
  if (x <= pts[0][0]) return 100;
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
    if (x <= x2) return Math.round(y1 + ((y2 - y1) * (x - x1)) / (x2 - x1 || 1));
  }
  return 0;
}
