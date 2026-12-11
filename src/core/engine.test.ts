import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CROPS, cropById } from "./crops";
import { buildSite as build, freezeOdds, frostRange, StationRow } from "./climate";
import { sowPlan, upcoming } from "./sow";
import { germPercent, hardeningSchedule, reminders, seedsToStart, supplies } from "./garden";
import { alerts, coldKind, gddDay, rainTotals, updateJournal, Weather } from "./weather";
import { dli, drift, mix, stageFor, vpd, DEFAULT_LINES } from "./hydro";
import { emptyState, newBatch } from "./defaults";
import { loadState } from "./safe";
import { graduate, harvest, newSystem, story } from "./bridge";
import { FREE_BATCHES, FREE_PACKETS, FREE_TRAYS, MONTHLY_ID, ANNUAL_ID, gate } from "./plan";
import stations from "../../assets/data/stations.json";
import zones from "../../assets/data/zones.json";

const site = build("46802", "Fort Wayne, IN", 41.07, -85.15, (zones as Record<string, string>)["46802"], stations as unknown as StationRow[]).site!;
const spring = frostRange(site, 2027, "spring", "freeze")!, fall = frostRange(site, 2027, "fall", "freeze")!;

describe("frost and sow engine", () => {
  it("reads real NOAA probability ranges for Fort Wayne", () => {
    expect(site.zone).toBe("6a");
    expect(spring.early < spring.average && spring.average < spring.late).toBe(true);
    expect(fall.early < fall.average && fall.average < fall.late).toBe(true);
    expect(spring.average.startsWith("2027-04")).toBe(true);
    expect(freezeOdds(spring).map((o) => o.chance)).toEqual([90, 50, 10]);
    expect(freezeOdds(spring).map((o) => o.day)).toEqual([spring.early, spring.average, spring.late]);
  });
  it("moves later in a colder spot", () => {
    const o = frostRange(site, 2027, "spring", "freeze", [{ id: "1", label: "Low spot", days: 7, reason: "cold pools" }])!;
    expect(o.average > spring.average).toBe(true);
  });
  it("works backward and forward, fall included", () => {
    const p = sowPlan(cropById("tomato"), spring, fall);
    expect(p.indoor!.to < spring.average && p.transplant!.from > spring.average).toBe(true);
    expect(sowPlan(cropById("lettuce"), spring, fall).fall!.to < fall.average).toBe(true);
    expect(upcoming(CROPS, spring, fall, "2027-03-01").length).toBeGreaterThan(5);
  });
  it("has complete, sane crop rows", () => {
    expect(new Set(CROPS.map((c) => c.id)).size).toBe(CROPS.length);
    for (const c of CROPS) {
      expect(c.indoor || c.direct).toBeTruthy();
      expect(c.germDays[0]).toBeLessThanOrEqual(c.germDays[1]);
      expect(c.maturity[0]).toBeLessThanOrEqual(c.maturity[1]);
      if (c.indoor) expect(c.indoor[0]).toBeGreaterThan(c.indoor[1]);
    }
  });
});

describe("garden", () => {
  it("does the math and shows why", () => {
    expect(germPercent({ seeds: 20, sprouted: 17 })).toBe(85);
    expect(seedsToStart(12, 80).seeds).toBe(17);
    expect(supplies(12, 72, 17, 4).trays).toBe(1);
  });
  it("lets fallen rain move outdoor water but never covered trays", () => {
    const out = { ...newBatch("a", "tomato", "", null, "2027-05-01", 6), stage: "outside" as const, where: "bed" as const };
    const tray = newBatch("b", "tomato", "", null, "2027-05-01", 6);
    const r = reminders([out, tray], "2027-05-03", { inches48: 1.2 }).filter((x) => x.kind === "water");
    expect(r.find((x) => x.batchId === "a")!.why).toContain("rain");
    expect(r.find((x) => x.batchId === "b")!.due).toBe("2027-05-03");
  });
  it("holds a hardening day in wind", () => {
    const s = hardeningSchedule(cropById("tomato"), "2027-05-01", [{ day: "2027-05-02", low: 55, high: 70, windMph: 35, rain: 0 }]);
    expect(s[1].held).toBe(true);
    expect(s[s.length - 1].hours).toBe(24);
  });
});

const w: Weather = { fetched: 0, hours: [], obs: [], days: [{ day: "2027-05-02", low: 31, high: 60, windMph: 10, rain: 0, pop: 0, sky: "" }] };

describe("weather", () => {
  it("keeps frost and freeze apart", () => { expect([coldKind(35), coldKind(31), coldKind(27), coldKind(40)]).toEqual(["frost", "freeze", "hard freeze", null]); });
  it("names the plant, the move and the deadline, and stays quiet indoors", () => {
    const out = { ...newBatch("a", "tomato", "Brandywine", null, "2027-03-01", 6), stage: "outside" as const, where: "bed" as const };
    const a = alerts([out, newBatch("b", "tomato", "", null, "2027-03-01", 6)], w, "2027-05-01");
    expect(a).toHaveLength(1);
    expect(a[0].title).toContain("Brandywine");
    expect(a[0].action && a[0].by && a[0].protective).toBeTruthy();
  });
  it("prefers the grower gauge and caps degree days", () => {
    expect(rainTotals([{ day: "2027-05-01", rain: 1, forecastLow: null, actualLow: 50, actualHigh: 70, chill: 0, note: "" }], [{ day: "2027-05-01", inches: 0.4 }], "2027-05-02").d7).toBe(0.4);
    expect(gddDay(60, 100, 50, 86)).toBe(23);
    expect(updateJournal([], w, "2027-05-01")[0].forecastLow).toBe(31);
  });
});

describe("hydro and the bridge", () => {
  it("mixes in order and matches published math", () => {
    expect(mix(DEFAULT_LINES[0], 5).map((p) => p.name)[0]).toBe("Silica");
    expect(mix(DEFAULT_LINES[0], 5).at(-1)!.name).toBe("pH down");
    expect(dli(250, 16)).toBe(14.4);
    expect(vpd(77, 60)).toBeGreaterThan(0.8);
    expect(stageFor("tomato", "2027-01-01", "2027-04-01").stage).toBe("Fruiting");
  });
  it("carries a seedling into a system and closes the record at harvest", () => {
    let s = emptyState();
    s = { ...s, batches: [{ ...newBatch("a", "lettuce", "Jericho", null, "2027-01-01", 6), germinated: "2027-01-05", sprouted: 5 }], systems: [newSystem("s", "dwc", 5, "basil", "2027-02-01")], trays: [{ id: "t", name: "t", rows: 1, cols: 1, cells: ["a"] }] };
    s = graduate(s, "a", "s");
    expect(s.systems[0].cropId).toBe("lettuce");
    expect(s.trays[0].cells[0]).toBeNull();
    s = harvest(s, "a", "2027-03-01", "full heads");
    expect(story(s, s.batches[0]).map((x) => x.text).join(" ")).toMatch(/Sown.*Germinated.*Harvest/);
    s.systems[0].readings = [{ id: "r", day: "2027-02-02", ec: 2, ph: 7, waterF: 70, topUpGal: 0 }];
    expect(drift(s.systems[0], { ec: [0.8, 1.2], ph: [5.5, 6.5] })).toHaveLength(2);
  });
  it("keeps the confirmed gates and products, and never drops saved data", () => {
    expect([FREE_PACKETS, FREE_TRAYS, MONTHLY_ID, ANNUAL_ID]).toEqual([50, 3, "com.gatheringmoss.germinote.monthly", "com.gatheringmoss.germinote.annual"]);
    expect(gate(false, 50, 50)).toBe(false);
    const r = loadState(JSON.stringify({ packets: [{ id: "a", cropId: "tomato", qty: 5 }, 7] }));
    expect(r.state.packets).toHaveLength(1);
    expect(r.quarantine).not.toBeNull();
  });
});

import { plan as noticePlan } from "./notices";
describe("notifications", () => {
  const today = "2027-03-01", at = (d: string, h: number) => new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), h).getTime();
  const base = () => { const s = emptyState(); s.site = site; s.packets = [{ id: "p", cropId: "tomato", variety: "Brandywine", house: "x", year: 2027, qty: 20, storage: "" }]; return s; };
  const days = (lows: number[]): Weather => ({ fetched: 0, hours: [], obs: [], days: lows.map((low, i) => ({ day: `2027-03-${String(1 + i).padStart(2, "0")}`, low, high: low + 15, windMph: 5, rain: 0, pop: 0, sky: "Clear" })) });
  it("names the crop on the morning a sowing window opens", () => {
    const out = noticePlan({ state: base(), weather: null, pro: false, today: "2027-01-02", now: at("2027-01-02", 9), sent: [], spring, fall });
    const sow = out.find((n) => n.kind === "sow" && n.title.includes("Tomato"))!;
    expect(sow.title).toBe("Sow indoors Tomato starting today");
    expect(new Date(sow.at).getHours()).toBe(8);
    expect(out.every((n) => !n.title.includes("Lettuce"))).toBe(true);
  });
  it("sends a freeze alert the afternoon before the cold night, naming the plant, even on the free plan", () => {
    const s = base(); s.batches = [{ ...newBatch("b", "tomato", "Brandywine", null, "2027-01-10", 6), stage: "outside", outside: "2027-02-20", where: "bed" }];
    const out = noticePlan({ state: s, weather: days([40, 40, 31, 40]), pro: false, today, now: at(today, 9), sent: [], spring, fall });
    const f = out.find((n) => n.kind === "frost")!;
    expect(f.title).toContain("Tomato Brandywine");
    expect(f.at).toBe(at("2027-03-02", 16));
  });
  it("does not repeat a frost alert already sent", () => {
    const s = base(); s.batches = [{ ...newBatch("b", "tomato", "", null, "2027-01-10", 6), stage: "outside", outside: "2027-02-20", where: "bed" }];
    const w = days([30, 40]);
    const first = noticePlan({ state: s, weather: w, pro: false, today, now: at(today, 17), sent: [], spring, fall }).filter((n) => n.kind === "frost");
    expect(first).toHaveLength(1);
    expect(noticePlan({ state: s, weather: w, pro: false, today, now: at(today, 18), sent: [first[0].key], spring, fall }).filter((n) => n.kind === "frost")).toHaveLength(0);
  });
  it("keeps non protective weather alerts for Pro", () => {
    const s = base(); s.batches = [{ ...newBatch("b", "tomato", "", null, "2027-01-10", 6), stage: "outside", outside: "2027-02-20", where: "bed" }];
    const w = days([45, 45]); w.days[1].windMph = 40;
    expect(noticePlan({ state: s, weather: w, pro: false, today, now: at(today, 9), sent: [], spring, fall }).some((n) => n.kind === "alert")).toBe(false);
    expect(noticePlan({ state: s, weather: w, pro: true, today, now: at(today, 9), sent: [], spring, fall }).some((n) => n.kind === "alert")).toBe(true);
  });
});

describe("the unruled batch limit", () => {
  it("is one constant, counts live batches only, and never removes saved batches", () => {
    expect(gate(false, FREE_BATCHES - 1, FREE_BATCHES)).toBe(true);
    expect(gate(false, FREE_BATCHES, FREE_BATCHES)).toBe(false);
    expect(gate(true, 999, FREE_BATCHES)).toBe(true);
  });
});

import { canStartBatch, isLive, liveCount } from "./plan";
import { closeBatch } from "./bridge";
describe("closing batches for free and the unruled limit", () => {
  const sixLive = () => { const s = emptyState(); s.batches = Array.from({ length: FREE_BATCHES }, (_, i) => newBatch(`b${i}`, "tomato", `V${i}`, null, "2027-03-01", 6)); return s; };
  it("a free grower at the limit cannot start another, and Pro can", () => {
    const s = sixLive();
    expect(liveCount(s.batches)).toBe(FREE_BATCHES);
    expect(canStartBatch(false, s.batches)).toBe(false);
    expect(canStartBatch(true, s.batches)).toBe(true);
  });
  it.each(["harvested", "lost", "closed"] as const)("closing as %s is free, frees a place and deletes no history", (outcome) => {
    let s = sixLive();
    s.batches[0].photos = [{ id: "ph", uri: "file:///a.jpg", day: "2027-03-02", caption: "Sown" }];
    s.batches[0].notes = [{ day: "2027-03-03", text: "Came up fast" }];
    s = closeBatch(s, "b0", outcome, "2027-04-01", "done");
    expect(s.batches).toHaveLength(FREE_BATCHES);
    expect(s.batches[0].stage).toBe(outcome);
    expect(s.batches[0].photos).toHaveLength(1);
    expect(s.batches[0].notes).toHaveLength(1);
    expect(isLive(s.batches[0])).toBe(false);
    expect(canStartBatch(false, s.batches)).toBe(true);
    s.batches = [newBatch("seventh", "basil", "", null, "2027-04-02", 4), ...s.batches];
    expect(liveCount(s.batches)).toBe(FREE_BATCHES);
    expect(canStartBatch(false, s.batches)).toBe(false);
  });
  it("closing clears the batch from trays and hydro systems but keeps the batch", () => {
    let s = sixLive();
    s.trays = [{ id: "t", name: "Tray 1", rows: 1, cols: 2, cells: ["b0", "b1"] }];
    s.systems = [{ ...newSystem("s", "dwc", 5, "lettuce", "2027-03-01"), batchId: "b0" }];
    s = closeBatch(s, "b0", "lost", "2027-04-01", "");
    expect(s.trays[0].cells).toEqual([null, "b1"]);
    expect(s.systems[0].batchId).toBeNull();
    expect(s.batches.some((b) => b.id === "b0")).toBe(true);
  });
  it("keeps the limit as one constant that the report can name as not ruled", () => {
    const src = readFileSync("src/core/plan.ts", "utf8");
    expect(src.match(/FREE_BATCHES\s*=/g)).toHaveLength(1);
    expect(src).toMatch(/NOT RULED BY PHIL/);
    const uses = ["app/grow.tsx", "app/batch/[id].tsx", "app/seeds.tsx", "app/more.tsx"].filter((f) => /FREE_BATCHES|canStartBatch/.test(readFileSync(f, "utf8")));
    expect(uses).toEqual(["app/grow.tsx"]);
  });
});
