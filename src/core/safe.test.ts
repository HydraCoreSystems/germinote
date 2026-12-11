import { describe, expect, it } from "vitest";
import { bootstrap, Io } from "./bootstrap";
import { newBatch } from "./defaults";
import { loadSoil, loadState, loadWeather } from "./safe";
import { emptyState } from "./defaults";

const good = () => { const s = emptyState(); s.batches = [newBatch("b1", "tomato", "Brandywine", null, "2027-03-01", 12)]; s.packets = [{ id: "p1", cropId: "tomato", variety: "Brandywine", house: "Seed House", year: 2027, qty: 25, storage: "jar" }]; return s; };
const weather = { zip: "46802", fetched: 1, hours: [{ time: "2027-03-01T00:00:00-05:00", day: "2027-03-01", tempF: 40, rh: null, dewF: null, windMph: 5, pop: 0, sky: "Clear" }], days: [{ day: "2027-03-01", low: 30, high: 50, windMph: 5, rain: 0, pop: 0, sky: "Clear" }], obs: [] };

describe("reading saved garden bytes", () => {
  it("reads a whole good garden unchanged and quarantines nothing", () => {
    const r = loadState(JSON.stringify(good()));
    expect(r.dropped).toEqual([]);
    expect(r.quarantine).toBeNull();
    expect(r.state.batches[0].variety).toBe("Brandywine");
  });
  it("keeps every record it can read and sets the original bytes aside when one record is bad", () => {
    const raw = JSON.parse(JSON.stringify(good()));
    raw.batches.push({ id: "bad", cropId: "tomato", sown: "not a day", seeds: "x", stage: "sown" });
    const text = JSON.stringify(raw);
    const r = loadState(text);
    expect(r.state.batches.map((b) => b.id)).toEqual(["b1"]);
    expect(r.state.packets).toHaveLength(1);
    expect(r.dropped).toEqual(["1 of batches"]);
    expect(r.quarantine).toBe(text);
  });
  it("sets truncated or non object bytes aside whole and starts empty", () => {
    for (const text of ['{"batches":[{"id":"b1"', "null", "[1,2]", "17"]) {
      const r = loadState(text);
      expect(r.quarantine).toBe(text);
      expect(r.state.batches).toEqual([]);
    }
  });
  it("repairs missing inner pieces instead of dropping a batch", () => {
    const raw = { batches: [{ id: "b1", cropId: "tomato", sown: "2027-03-01", seeds: 6, stage: "sown", photos: "oops", notes: null }] };
    const r = loadState(JSON.stringify(raw));
    expect(r.state.batches[0].photos).toEqual([]);
    expect(r.state.batches[0].notes).toEqual([]);
    expect(r.quarantine).toBeNull();
  });
  it("turns a broken ZIP setup into no site rather than a crash", () => {
    const r = loadState(JSON.stringify({ site: { zip: "46802", lat: "x" } }));
    expect(r.state.site).toBeNull();
    expect(r.dropped).toContain("your ZIP code setup");
  });
});

describe("saved forecast and soil", () => {
  it("accepts a good forecast and rejects a damaged one", () => {
    expect(loadWeather(JSON.stringify(weather))?.days).toHaveLength(1);
    expect(loadWeather("{{{")).toBeNull();
    expect(loadWeather(JSON.stringify({ ...weather, days: [{ day: "x" }] }))).toBeNull();
    expect(loadWeather(JSON.stringify({ ...weather, hours: "none" }))).toBeNull();
  });
  it("rejects a damaged soil reading", () => {
    expect(loadSoil(JSON.stringify({ f: 52, station: "A", miles: 9, day: "2027-03-01" }))?.f).toBe(52);
    expect(loadSoil(JSON.stringify({ f: "warm" }))).toBeNull();
    expect(loadSoil("null")).toBeNull();
  });
});

function memory(init: Record<string, string>, failOn: string[] = []) {
  const data = { ...init }, writes: string[] = [], removed: string[] = [];
  const io: Io = {
    get: async (k) => { if (failOn.includes(k)) throw new Error("storage failed"); return data[k] ?? null; },
    set: async (k, v) => { writes.push(k); data[k] = v; },
    remove: async (k) => { removed.push(k); delete data[k]; },
  };
  return { io, data, writes, removed };
}
const KEYS = { state: "germinote.v1", weather: "germinote.weather.v1", soil: "germinote.soil.v1" };

describe("start up", () => {
  it("a corrupt forecast is deleted and the garden loads and can still be saved", async () => {
    const m = memory({ [KEYS.state]: JSON.stringify(good()), [KEYS.weather]: "{{{ not json", [KEYS.soil]: "][" });
    const b = await bootstrap(m.io, KEYS, 5);
    expect(b.readable).toBe(true);
    expect(b.state.batches).toHaveLength(1);
    expect(b.weather).toBeNull();
    expect(b.soil).toBeNull();
    expect(b.recovery).toBeNull();
    expect(m.removed.sort()).toEqual([KEYS.soil, KEYS.weather].sort());
    expect(m.writes).toEqual([]);
  });
  it("a corrupt garden is copied aside byte for byte, the forecast survives, and a recovery notice is returned", async () => {
    const bad = '{"batches":[{"id":"b1"';
    const m = memory({ [KEYS.state]: bad, [KEYS.weather]: JSON.stringify(weather) });
    const b = await bootstrap(m.io, KEYS, 99);
    expect(m.data["germinote.quarantine.99"]).toBe(bad);
    expect(b.recovery).toEqual(["the saved garden file"]);
    expect(b.weather?.fetched).toBe(1);
    expect(b.readable).toBe(true);
  });
  it("when storage itself cannot be read, saving is blocked so nothing is overwritten", async () => {
    const m = memory({ [KEYS.state]: JSON.stringify(good()) }, [KEYS.state]);
    expect((await bootstrap(m.io, KEYS, 1)).readable).toBe(false);
  });
  it("a forecast saved before ZIP tracking is taken as the saved ZIP's forecast", async () => {
    const s = good(); s.site = { zip: "46802", place: "Fort Wayne", lat: 41.08, lon: -85.14, zone: "6a", station: "X", stationMiles: 5, spring32: [100, 110, 120], fall32: [280, 290, 300], spring36: 0, fall36: 0, spring28: 0, fall28: 0 };
    const { zip: _drop, ...old } = weather; void _drop;
    const b = await bootstrap(memory({ [KEYS.state]: JSON.stringify(s), [KEYS.weather]: JSON.stringify(old) }).io, KEYS, 1);
    expect(b.weather?.zip).toBe("46802");
  });
});

describe("start up repairs", () => {
  it("never claims a copy when the copy could not be written, and blocks saving over the original", async () => {
    const bad = '{"batches":[{"id":"b1"';
    const m = memory({ [KEYS.state]: bad });
    m.io.set = async () => { throw new Error("disk full"); };
    const b = await bootstrap(m.io, KEYS, 7);
    expect(b.copyKept).toBe(false);
    expect(b.readable).toBe(false);
    expect(m.data[KEYS.state]).toBe(bad);
  });
  it("claims a copy only after reading it back", async () => {
    const m = memory({ [KEYS.state]: '{"batches":[{"id":"b1"' });
    const b = await bootstrap(m.io, KEYS, 8);
    expect(b.copyKept).toBe(true);
  });
  const saved = (zip: string) => { const s = good(); s.site = { zip, place: "x", lat: 41.08, lon: -85.14, zone: "6a", station: "Wrong", stationMiles: 5, spring32: [100, 110, 120], fall32: [280, 290, 300], spring36: [100, 110, 120], fall36: [280, 290, 300], spring28: [100, 110, 120], fall28: [280, 290, 300] }; return s; };
  it("a saved San Juan, Hilo or military place stops plainly and the rest of the garden stays", async () => {
    for (const zip of ["00901", "96720", "09001"]) {
      const b = await bootstrap(memory({ [KEYS.state]: JSON.stringify(saved(zip)) }).io, KEYS, 1);
      expect(b.state.site, zip).toBeNull();
      expect(b.siteStop, zip).toMatch(/^[A-Z].*[.]$/);
      expect(b.state.batches).toHaveLength(1);
    }
  });
  it("a saved good place is rebuilt from the table with a real station", async () => {
    const b = await bootstrap(memory({ [KEYS.state]: JSON.stringify(saved("46802")) }).io, KEYS, 1);
    expect(b.siteStop).toBeNull();
    expect(b.state.site?.station).not.toBe("Wrong");
    expect(b.state.site?.stationMiles).toBeLessThan(60);
  });
});
