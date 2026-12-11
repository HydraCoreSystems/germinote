import { describe, expect, it } from "vitest";
import stationsJson from "../../assets/data/stations.json";
import zipsJson from "../../assets/data/zips.json";
import zonesJson from "../../assets/data/zones.json";
import { MAX_STATION_MILES, StationRow, buildSite, frostRange, unwrap } from "./climate";
import { segment, mark } from "./chart";
import { diffDays, fromDoy } from "./date";

const stations = stationsJson as unknown as StationRow[];
const zips = zipsJson as unknown as Record<string, [number, number, string]>;
const zones = zonesJson as Record<string, string>;

/** Station lookup narrowed to a few degrees around the ZIP so 42,249 ZIP codes finish in seconds. The rule itself is buildSite. */
const cells = new Map<string, StationRow[]>();
for (const s of stations) { const k = `${Math.floor(s[2])},${Math.floor(s[3])}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(s); }
const around = (lat: number, lon: number) => { const out: StationRow[] = []; for (let a = -2; a <= 2; a++) for (let b = -3; b <= 3; b++) out.push(...(cells.get(`${Math.floor(lat) + a},${Math.floor(lon) + b}`) ?? [])); return out; };
const siteOf = (zip: string) => { const z = zips[zip]; return buildSite(zip, z[2], z[0], z[1], zones[zip] ?? null, around(z[0], z[1])); };

describe("every ZIP code in the table", () => {
  const all = Object.keys(zips);
  const results = all.map((zip) => [zip, siteOf(zip)] as const);
  const supported = results.filter((r) => r[1].site).map((r) => r[1].site!);

  it("has the table size the audit counted", () => { expect(all).toHaveLength(42249); });

  it("gives every supported ZIP ordered 90, 50 and 10 percent dates for spring and fall, at every threshold, across the year end", () => {
    const bad: string[] = [];
    for (const site of supported) {
      for (const kind of ["frost", "freeze", "hard"] as const) {
        const sp = frostRange(site, 2027, "spring", kind), fa = frostRange(site, 2027, "fall", kind);
        for (const r of [sp, fa]) if (r && !(r.early <= r.average && r.average <= r.late)) bad.push(`${site.zip} ${kind} unordered`);
        if (sp && fa) {
          /* season identity: the spring window belongs to the cold season that ends in this year, the fall window to the one that starts in it */
          if (!(diffDays("2027-01-01", sp.early) >= -200 && diffDays("2027-01-01", sp.late) <= 260)) bad.push(`${site.zip} ${kind} spring out of place ${sp.early} ${sp.late}`);
          if (!(diffDays("2027-01-01", fa.early) >= 120 && diffDays("2027-01-01", fa.late) <= 560)) bad.push(`${site.zip} ${kind} fall out of place ${fa.early} ${fa.late}`);
          if (!(sp.late < fa.early)) bad.push(`${site.zip} ${kind} spring ends after fall starts`);
        }
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
    expect(bad).toHaveLength(0);
  });

  it("stops plainly for military, territory, far away and bad coordinate ZIP codes instead of guessing", () => {
    const stopped = results.filter((r) => r[1].error);
    expect(stopped.length).toBeGreaterThan(300);
    for (const [, r] of stopped) expect(r.error).toMatch(/^[A-Z].*[.]$/);
    for (const [zip, r] of results) {
      const state = zips[zip][2].split(",").pop()!.trim();
      if (["AA", "AE", "AP", "PR", "VI", "GU", "AS", "MP", "FM", "MH", "PW"].includes(state)) expect(r.site, zip).toBeUndefined();
    }
    for (const site of supported) expect(site.stationMiles).toBeLessThanOrEqual(MAX_STATION_MILES);
  });
});

describe("the required places", () => {
  const dates = (zip: string, kind: "freeze" = "freeze") => { const s = siteOf(zip).site!; return { s, sp: frostRange(s, 2027, "spring", kind)!, fa: frostRange(s, 2027, "fall", kind)! }; };
  it("Fort Wayne: spring in April, fall in October, nearest station close", () => {
    const { s, sp, fa } = dates("46802");
    expect(sp.average.startsWith("2027-04")).toBe(true);
    expect(fa.average.startsWith("2027-10")).toBe(true);
    expect(s.stationMiles).toBeLessThan(25);
  });
  it("Chicago and Anchorage give ordinary in year ranges", () => {
    for (const zip of ["60601", "99501"]) { const { sp, fa } = dates(zip); expect(sp.late < fa.early).toBe(true); expect(sp.early.startsWith("2027")).toBe(true); }
  });
  it("Miami: the cold season crosses New Year, spring starts in 2026 and fall ends in 2028 or the next winter", () => {
    const { sp, fa } = dates("33101");
    expect(sp.early < "2027-01-01" || sp.early.startsWith("2027-01")).toBe(true);
    expect(fa.average >= "2027-12-15" || fa.average < "2027-03-01").toBe(true);
    expect(sp.early <= sp.average && sp.average <= sp.late && fa.early <= fa.average && fa.average <= fa.late).toBe(true);
  });
  it("Phoenix and Beverly Hills: January freezes sit in January, not December of the same year", () => {
    for (const zip of ["85001", "90210"]) {
      const { sp, fa } = dates(zip);
      expect(sp.average >= "2027-01-01" && sp.average < "2027-03-01").toBe(true);
      expect(fa.average >= "2027-12-01").toBe(true);
      expect(fa.late > fa.early).toBe(true);
    }
  });
  it("New York ZIP code 10200 now sits in New York with a New York station, not Alaska", () => {
    expect(zips["10200"][1]).toBeLessThan(-70);
    const r = siteOf("10200");
    expect(r.site?.stationMiles).toBeLessThan(25);
    expect(r.site?.station).not.toMatch(/Kivalina/);
  });
  it("San Juan stops plainly and never uses Florida", () => {
    const r = siteOf("00901");
    expect(r.site).toBeUndefined();
    expect(r.error).toMatch(/Puerto Rico|San Juan/);
    expect(r.error).not.toMatch(/Perrine|Florida/);
  });
  it("Hilo does not silently take the Mauna Loa mountain station", () => {
    const r = siteOf("96720");
    expect(r.site?.station ?? "").not.toMatch(/Mauna Loa/);
    expect(r.error ?? "").toMatch(/mountain|miles|too far/);
  });
  it("a military ZIP code gets a plain stop naming the problem", () => {
    const r = siteOf("09001");
    expect(r.site).toBeUndefined();
    expect(r.error).toMatch(/Military mail ZIP codes/);
  });
  it("shows station, miles and elevation for a supported place", () => {
    const s = siteOf("46802").site!;
    expect(s.station.length).toBeGreaterThan(2);
    expect(s.stationElevFt).toBeGreaterThan(300);
  });
});

describe("season arithmetic", () => {
  it("lifts wrapped NOAA day numbers into one running count", () => {
    expect(unwrap([365, 18, 32], "spring")).toEqual([0, 18, 32]);
    expect(unwrap([332, 354, 12], "fall")).toEqual([332, 354, 377]);
    expect(unwrap([365, 13, 32], "fall")).toEqual([365, 378, 397]);
    expect(unwrap([4, 20, 37], "fall")).toEqual([369, 385, 402]);
    expect(unwrap([100, 114, 130], "spring")).toEqual([100, 114, 130]);
  });
  it("puts a day past 365 into the next year and a day before 1 into the last", () => {
    expect(fromDoy(2027, 378)).toBe("2028-01-13");
    expect(fromDoy(2027, 0)).toBe("2026-12-31");
    expect(fromDoy(2027, 114)).toBe("2027-04-24");
  });
});

describe("drawing a window on the year strip", () => {
  const start = "2027-01-01";
  it("draws a January window at the left edge with its true width and never a negative one", () => {
    const g = segment("2026-12-20", "2027-01-20", start, 365)!;
    expect(g.left).toBe(0);
    expect(g.width).toBeCloseTo((19 / 365) * 100, 5);
  });
  it("cuts a December window at the right edge", () => {
    const g = segment("2027-12-10", "2028-01-15", start, 365)!;
    expect(g.left).toBeCloseTo((343 / 365) * 100, 5);
    expect(g.left + g.width).toBeCloseTo(100, 5);
  });
  it("draws nothing for a window wholly outside the year, and marks only days inside it", () => {
    expect(segment("2026-06-01", "2026-06-30", start, 365)).toBeNull();
    expect(segment("2028-02-01", "2028-02-20", start, 365)).toBeNull();
    expect(mark("2026-12-31", start, 365)).toBeNull();
    expect(mark("2027-07-02", start, 365)).toBeCloseTo((182 / 365) * 100, 5);
  });
  it("never returns a negative width for any real ZIP code window", () => {
    for (const zip of ["33101", "85001", "90210", "46802", "99501"]) {
      const s = siteOf(zip).site!;
      for (const r of [frostRange(s, 2027, "spring", "freeze")!, frostRange(s, 2027, "fall", "freeze")!]) { const g = segment(r.early, r.late, start, 365); if (g) { expect(g.width).toBeGreaterThanOrEqual(0); expect(g.left).toBeGreaterThanOrEqual(0); expect(g.left + g.width).toBeLessThanOrEqual(100.0001); } }
    }
  });
});
