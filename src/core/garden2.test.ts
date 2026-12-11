import { describe, expect, it } from "vitest";
import { coldLimit, cropById } from "./crops";
import { hardeningSchedule, squareFootCount } from "./garden";
import { alerts } from "./weather";
import { plan } from "./notices";
import { emptyState } from "./defaults";

describe("bed count", () => {
  it("pepper in a 4 by 8 foot bed at 18 inch spacing is 10 plants, not 32", () => { expect(squareFootCount(cropById("pepper"), 4, 8)).toBe(10); });
  it("gives zero for bad input", () => { expect(squareFootCount(cropById("pepper"), -1, 8)).toBe(0); expect(squareFootCount(cropById("pepper"), NaN, 8)).toBe(0); });
});

describe("hardening never walks into lethal weather", () => {
  const forecast = Array.from({ length: 12 }, (_, i) => ({ day: `2027-05-${String(2 + i).padStart(2, "0")}`, low: 20, high: 30, windMph: 5, rain: 0 }));
  it("holds every cold day however long it lasts, with no cap", () => {
    const s = hardeningSchedule(cropById("tomato"), "2027-05-02", forecast);
    for (const d of s.filter((x) => forecast.some((f) => f.day === x.day))) expect(d.held).toBe(true);
  });
  it("marks days past the forecast as unchecked", () => {
    const s = hardeningSchedule(cropById("tomato"), "2027-05-02", forecast.slice(0, 4).map((f) => ({ ...f, low: 60, high: 75 })));
    expect(s.some((d) => d.unchecked)).toBe(true);
    expect(s.find((d) => d.unchecked)!.note).toMatch(/does not reach this day/);
  });
});

describe("crop cold limits", () => {
  it("basil at a low of 39 raises an alert because its note says 40 blackens it", () => {
    expect(coldLimit(cropById("basil"), 0)).toBe(40);
    const s = emptyState();
    s.batches = [{ id: "b", cropId: "basil", variety: "Genovese", stage: "outside", where: "bed", sensitivity: 0 } as any];
    const w: any = { fetched: 0, hours: [], obs: [], days: [{ day: "2027-06-01", low: 39, high: 70, windMph: 3, rain: 0, pop: 0, sky: "Clear" }] };
    expect(alerts(s.batches, w, "2027-06-01").some((a) => a.protective)).toBe(true);
  });
});

describe("notice planner", () => {
  it("never repeats a key", () => {
    const s = emptyState();
    const out = plan({ state: s, weather: null, pro: true, today: "2027-03-01", now: 0, sent: [], spring: null, fall: null });
    expect(new Set(out.map((n) => n.key)).size).toBe(out.length);
  });
});
