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
  station: string; stationMiles: number; stationElevFt?: number;
  spring32: Trip; fall32: Trip; spring36: Trip | 0; fall36: Trip | 0; spring28: Trip | 0; fall28: Trip | 0;
};

/** Farthest a freeze record station may be from the ZIP before Germinote stops instead of guessing. */
export const MAX_STATION_MILES = 60;
/** A station this high only stands in for a ZIP code that is close by, never one far below it. */
export const HIGH_STATION_METERS = 1500;
export const HIGH_STATION_NEAR_MILES = 15;
const MILITARY = ["AA", "AE", "AP"], TERRITORY = ["PR", "VI", "GU", "AS", "MP", "FM", "MH", "PW"];
const feet = (m: number) => Math.round((m * 3.28084) / 10) * 10;

export type SiteResult = { site: Site; error?: undefined } | { site?: undefined; error: string };

/** Picks the freeze record station for a ZIP code, or says plainly why none can be trusted. */
export function buildSite(zip: string, place: string, lat: number, lon: number, zone: string | null, stations: StationRow[]): SiteResult {
  const state = place.includes(",") ? place.split(",").pop()!.trim() : "";
  if (MILITARY.includes(state)) return { error: "Military mail ZIP codes name a post office, not a place to grow. Enter the ZIP code of the place you will plant." };
  if (TERRITORY.includes(state)) return { error: `Germinote does not have freeze records for ${place} yet. It covers the 50 states and Washington, DC.` };
  if (!(lat >= 17 && lat <= 72 && lon >= -180 && lon <= -64)) return { error: "The location saved for that ZIP code looks wrong, so Germinote will not guess. Try a neighboring ZIP code." };
  const n = nearest(stations.filter((s) => s[0].startsWith("US")), lat, lon);
  if (!n) return { error: "Germinote has no freeze records to match that ZIP code." };
  const s = n.row, miles = Math.round(n.miles);
  if (n.miles > MAX_STATION_MILES) return { error: `The nearest freeze record station to ${place} is ${miles} miles away, too far to trust. Germinote stops here instead of showing dates that could be wrong.` };
  if (s[4] > HIGH_STATION_METERS && n.miles > HIGH_STATION_NEAR_MILES) return { error: `The nearest freeze record station to ${place} is ${s[1]}, ${feet(s[4]).toLocaleString("en-US")} feet up and ${miles} miles away. A mountain station would give you dates that are far too cold, so Germinote stops instead.` };
  return { site: { zip, place, lat, lon, zone, station: s[1], stationMiles: miles, stationElevFt: feet(s[4]), spring32: s[5], fall32: s[6], spring36: s[7], fall36: s[8], spring28: s[9], fall28: s[10] } };
}

export type Offset = { id: string; label: string; days: number; reason: string };
export type Range = { early: Day; average: Day; late: Day };

/** A positive offset means this spot runs colder: later spring, earlier fall. */
export const offsetDays = (offsets: Offset[]) => offsets.reduce((n, o) => n + o.days, 0);

/**
 * NOAA gives each date as a day number from 1 to 365. A cold season can cross New Year, so a spring date can sit in the
 * old year (day 365 means "before January") and a fall date can sit in the new one (day 12 after day 354 means January).
 * Numbers are lifted into one running count so early, middle and late are always in order.
 */
export function unwrap(t: Trip, season: "spring" | "fall"): Trip {
  let [a, b, c] = t;
  if (season === "spring") {
    /* a "spring" last freeze can only fall late in the winter, so a day number past October belongs to the winter before this year */
    if (a > 300) a -= 365;
    if (b > 300) b -= 365;
    if (c > 300) c -= 365;
    if (b < a) a -= 365;
    if (c < b) c += 365;
  } else {
    /* a "fall" date before July is the first freeze of the winter that starts after this year's summer, so it belongs to the next January */
    if (a < 182) { a += 365; b += 365; c += 365; }
    if (b < a) b += 365;
    if (c < b) c += 365;
  }
  return [a, b, c];
}

export function frostRange(site: Site, year: number, season: "spring" | "fall", kind: "frost" | "freeze" | "hard", offsets: Offset[] = []): Range | null {
  const key = (season + (kind === "frost" ? "36" : kind === "freeze" ? "32" : "28")) as "spring32";
  const t = site[key] as Trip | 0;
  if (!t) return null;
  const shift = offsetDays(offsets) * (season === "spring" ? 1 : -1);
  const [early, average, late] = unwrap(t, season).map((d) => addDays(fromDoy(year, d), shift));
  return { early, average, late };
}

/**
 * What the NOAA normals actually say: a 90, 50 and 10 percent chance that a freeze still comes after each date.
 * Nothing is drawn between or beyond those three points, so no invented 100 or 0 percent tails.
 */
export function freezeOdds(r: Range): { day: Day; chance: number }[] {
  return [{ day: r.early, chance: 90 }, { day: r.average, chance: 50 }, { day: r.late, chance: 10 }];
}
