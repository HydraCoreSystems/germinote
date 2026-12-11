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

import { DEFAULT_LINES, goodSize, mix } from "./hydro";
describe("mix calculator", () => {
  it("never doses pH adjuster by the gallon, even from an old saved line", () => {
    const old = { id: "x", name: "old", parts: [{ name: "Part A", mlPerGal: 10 }, { name: "pH down", mlPerGal: 0.5 }] };
    expect(mix(old, 5, 1).map((d) => d.name)).toEqual(["Part A"]);
    for (const l of DEFAULT_LINES) expect(mix(l, 5, 1).some((d) => /ph/i.test(d.name))).toBe(false);
  });
  it("refuses empty, negative, huge and non numeric sizes", () => {
    for (const g of [0, -3, NaN, Infinity, 100000]) { expect(goodSize(g)).toBe(false); expect(mix(DEFAULT_LINES[0], g, 1)).toEqual([]); }
    expect(mix(DEFAULT_LINES[0], 5, 0)).toEqual([]);
    expect(mix(DEFAULT_LINES[1], 5, 0.5)[0].ml).toBe(25);
  });
});

describe("heat holds hardening", () => {
  it("a 110 degree day holds the plants in and a 70 degree day does not", () => {
    const hot = hardeningSchedule(cropById("tomato"), "2027-06-01", [{ day: "2027-06-01", low: 80, high: 110, windMph: 5, rain: 0 }]);
    expect(hot[0].held).toBe(true);
    expect(hot[0].note).toMatch(/too hot/);
    const mild = hardeningSchedule(cropById("tomato"), "2027-06-01", [{ day: "2027-06-01", low: 55, high: 70, windMph: 5, rain: 0 }]);
    expect(mild[0].held).toBe(false);
  });
});
