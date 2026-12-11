import { describe, expect, it } from "vitest";
import { durationHours, observedDays, parseGrid, parseObs, rainTotals, updateJournal, dailyFrom, Hour, Weather } from "./weather";

const eastern = (iso: string) => { const t = new Date(iso).getTime() - 5 * 3600000; return new Date(t).toISOString().slice(0, 10); };

describe("rain", () => {
  it("reads period lengths", () => { expect(durationHours("PT6H")).toBe(6); expect(durationHours("P1D")).toBe(24); expect(durationHours("P1DT6H")).toBe(30); });
  it("splits a six hour period at local midnight", () => {
    /* 22:00 to 04:00 local is 03:00Z to 09:00Z. Two hours land on the first local day, four on the next. */
    const g = parseGrid({ properties: { quantitativePrecipitation: { values: [{ validTime: "2027-03-02T03:00:00+00:00/PT6H", value: 25.4 * 6 }] } } }, eastern);
    expect(g.rain["2027-03-01"]).toBeCloseTo(2, 5);
    expect(g.rain["2027-03-02"]).toBeCloseTo(4, 5);
  });
  it("leaves a missing amount missing", () => {
    const g = parseGrid({ properties: { quantitativePrecipitation: { values: [{ validTime: "2027-03-02T03:00:00+00:00/PT6H", value: null }] } } }, eastern);
    expect(Object.keys(g.rain)).toHaveLength(0);
  });
  const obs = (day: string, n: number, rain: number | null) => Array.from({ length: n }, (_, i) => ({ time: `${day}T${String(i).padStart(2, "0")}:00:00Z`, day, tempF: 40, rh: 50, rainIn: rain }));
  it("does not turn missing station rain into zero", () => {
    const d = observedDays(obs("2027-03-01", 24, null)).get("2027-03-01")!;
    expect(d.rain).toBeNull();
    const w: Weather = { fetched: 0, hours: [], days: [], obs: obs("2027-03-01", 24, null) };
    expect(updateJournal([], w, "2027-03-05")[0].rain).toBeNull();
  });
  it("records rain only when enough hours reported it", () => {
    const few: Weather = { fetched: 0, hours: [], days: [], obs: [...obs("2027-03-01", 24, null).slice(0, 18), ...obs("2027-03-01", 24, 0.01).slice(18, 20)] };
    expect(updateJournal([], few, "2027-03-05")[0].rain).toBeNull();
    const full: Weather = { fetched: 0, hours: [], days: [], obs: obs("2027-03-01", 24, 0.05) };
    expect(updateJournal([], full, "2027-03-05")[0].rain).toBe(1.2);
  });
  it("reads one inch a day as 1, 2 and 7", () => {
    const journal = Array.from({ length: 8 }, (_, i) => ({ day: `2027-03-0${i + 1}`, forecastLow: null, actualLow: 30, actualHigh: 50, rain: 1, chill: 0, note: "" }));
    const t = rainTotals(journal, [], "2027-03-08");
    expect([t.h24, t.h48, t.d7]).toEqual([1, 2, 7]);
  });
  it("parses observations with null rain as missing", () => {
    const o = parseObs({ features: [{ properties: { timestamp: "2027-03-01T05:00:00Z", temperature: { value: 5 }, precipitationLastHour: { value: null } } }] }, eastern);
    expect(o[0].rainIn).toBeNull();
  });
  it("keeps sustained wind and gusts apart and counts the hours known", () => {
    const hours: Hour[] = Array.from({ length: 6 }, (_, i) => ({ time: `2027-03-01T1${i}:00:00Z`, day: "2027-03-01", tempF: 40 + i, rh: null, dewF: null, windMph: 8, pop: 10, sky: "Clear" }));
    const d = dailyFrom(hours, { rain: {}, gust: { "2027-03-01": 31.4 } })[0];
    expect(d.windMph).toBe(8); expect(d.gustMph).toBe(31); expect(d.hoursKnown).toBe(6);
  });
});
