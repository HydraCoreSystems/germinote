// Screens are rendered for real (react-native-web, server side) against a fake store, so a gate or a price is tested where the grower sees it.
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { closeBatch } from "../core/bridge";
import { emptyState, newBatch } from "../core/defaults";
import { ANNUAL_ID, FREE_BATCHES, MONTHLY_ID } from "../core/plan";
import { planLine } from "../core/pricing";
import { State } from "../core/types";

let store: Record<string, unknown> = {};
vi.mock("../state/Store", () => ({ useStore: () => store, uid: () => "id", StoreContext: {} }));
vi.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }), SafeAreaProvider: (p: { children?: React.ReactNode }) => p.children }));
vi.mock("expo-router", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => undefined, back: () => undefined, replace: () => undefined }), useLocalSearchParams: () => ({ id: "b0" }) }));
vi.mock("react-native-svg", () => {
  const tag = (name: string) => (p: { children?: React.ReactNode }) => React.createElement(name, null, p.children);
  return { default: tag("svg"), Svg: tag("svg"), Path: tag("path"), Circle: tag("circle"), Rect: tag("rect"), G: tag("g"), Ellipse: tag("ellipse"), Line: tag("line"), Defs: tag("defs"), LinearGradient: tag("lg"), Stop: tag("stop"), Polygon: tag("polygon"), Text: tag("text") };
});
vi.mock("../services/iap", () => ({ buy: async () => undefined, restore: async () => "none", manage: async () => undefined, storeName: "Google Play" }));
vi.mock("../services/files", () => ({ pickPhoto: async () => null, sharePdf: async () => undefined }));
vi.mock("../ui/theme", async (orig) => ({ ...(await orig<object>()), useFonts: undefined }));

const ctx = (state: State, over: Record<string, unknown> = {}) => ({ state, update: () => undefined, pro: false, today: "2027-04-10", weather: null, plans: null, plansFailed: false, reloadPlans: () => undefined, line: planLine(null), setPro: () => undefined, ...over });
const html = async (path: string) => { const m = await import(path); return renderToStaticMarkup(React.createElement(m.default)); };
const sixLive = () => { const s = emptyState(); s.batches = Array.from({ length: FREE_BATCHES }, (_, i) => newBatch(`b${i}`, "tomato", `V${i}`, null, "2027-03-01", 6)); return s; };

beforeEach(() => { store = ctx(emptyState()); });

describe("paywall screen", () => {
  it("shows the store's own prices in another currency and nothing typed in by us", async () => {
    const plans = { [MONTHLY_ID]: "€4,49", [ANNUAL_ID]: "€27,99" };
    store = ctx(emptyState(), { plans, line: planLine(plans) });
    const h = await html("../../app/paywall");
    expect(h).toContain("€4,49");
    expect(h).toContain("€27,99");
    expect(h).not.toMatch(/\$\d/);
    expect(h).toContain("Start Pro for €4,49 a month");
  });
  it("with one plan missing, that plan shows no amount and the buy button is off when it is picked", async () => {
    const plans = { [ANNUAL_ID]: "$29.99" };
    store = ctx(emptyState(), { plans, line: planLine(plans) });
    const h = await html("../../app/paywall");
    expect(h).toContain("Not available");
    expect(h).toContain("Google Play has not sent this price");
    expect(h).toMatch(/aria-disabled="true"|disabled/);
  });
  it("when the store failed there is no amount, buying is off, and a retry is offered", async () => {
    store = ctx(emptyState(), { plans: null, plansFailed: true });
    const h = await html("../../app/paywall");
    expect(h).not.toMatch(/[$€£]\s?\d/);
    expect(h).toContain("could not be reached, so nothing can be bought right now");
    expect(h).toContain("Try again");
    expect(h).not.toContain("five dollars");
  });
});

describe("grow screen at the free limit", () => {
  it("says what the limit is, how to make room, and offers Pro instead of a seventh batch", async () => {
    store = ctx(sixLive());
    const h = await html("../../app/grow");
    expect(h).toContain("More batches with Pro");
    expect(h).toContain(`The free plan runs ${FREE_BATCHES} batches at once`);
    expect(h).toContain("Closing is free and keeps its whole record");
    expect(h).not.toMatch(/[$€£]\s?\d/);
  });
  it("after one batch is closed the same free grower can start another and all six records are still listed", async () => {
    const s = closeBatch(sixLive(), "b0", "harvested", "2027-04-09", "good");
    store = ctx(s);
    const h = await html("../../app/grow");
    expect(h).toContain("Start a batch");
    expect(h).not.toContain("More batches with Pro");
    expect((h.match(/Tomato V\d/g) ?? []).length).toBe(FREE_BATCHES);
    expect(h).toContain("Harvested");
  });
});

describe("batch screen without Pro", () => {
  it("offers harvest, lost and close for free on a live batch, and keeps saved photos and notes on screen", async () => {
    const s = sixLive();
    s.batches[0].photos = [{ id: "ph", uri: "file:///saved-photo.jpg", day: "2027-03-02", caption: "Sown" }];
    s.batches[0].notes = [{ day: "2027-03-03", text: "Came up fast" }];
    store = ctx(s);
    const h = await html("../../app/batch/[id]");
    expect(h).toContain("Close this batch");
    expect(h).toContain("Harvested");
    expect(h).toContain("Lost");
    expect(h).toContain("Close without harvest");
    expect(h).toContain("Mar 2, Sown"); /* the saved photo and its caption stay on screen */
    expect(h).toContain("Pro prices are shown in Google Play");
    expect(h).toContain("Came up fast");
  });
});

describe("after Pro ends", () => {
  it("hydro: the saved mix log stays readable and the new Pro work is gated", async () => {
    const s = emptyState();
    const sys = { id: "s1", name: "Tent", type: Object.keys((await import("../core/hydro")).SYSTEMS)[0], gallons: 5, lastChange: "2027-03-01", changeEvery: 14, cropId: "tomato", lineId: s.lines[0].id, readings: [], findings: [], tent: [], mixes: [{ id: "m1", day: "2027-03-02", gallons: 5, text: "Part A 50, Part B 50" }] };
    store = ctx(s, { pro: false });
    const { MixCalc } = await import("../ui/MixCalc");
    const h = renderToStaticMarkup(React.createElement(MixCalc, { system: sys as never }));
    expect(h).toContain("Saved mixes");
    expect(h).toContain("Part A 50, Part B 50");
    expect(h).not.toContain("Log this mix");
  });
  it("a failed save is shown at the top of every screen", async () => {
    store = ctx(emptyState(), { saveError: "Your latest changes could not be saved on this phone." });
    const h = await html("../../app/grow");
    expect(h).toContain("could not be saved on this phone");
  });
});
