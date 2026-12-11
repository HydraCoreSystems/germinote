import { describe, expect, it } from "vitest";
import { ANNUAL_ID, MONTHLY_ID } from "./plan";
import { baseOffer, cachedPro, classify, parseCache, settle, toAcknowledge, trustFor } from "./entitlement";
import { checkEntitlement } from "./entitlementFlow";

const DAY = 86400000, NOW = 1_800_000_000_000;
const phase = (micros: string, price: string) => ({ priceAmountMicros: micros, formattedPrice: price });

describe("store answers", () => {
  it("unlocks only our active products and trusts a plan for one billing period plus a margin", () => {
    const a = classify([{ productId: MONTHLY_ID, isActive: true }], NOW);
    expect(a.kind === "active" && a.until).toBe(NOW + 35 * DAY);
    expect(trustFor(ANNUAL_ID)).toBe(372 * DAY);
    expect(classify([{ productId: "other", isActive: true }], NOW).kind).toBe("empty");
  });
  it("tells no answer, empty, and definitely inactive apart", () => {
    expect(classify(undefined, NOW).kind).toBe("none");
    expect(classify(null, NOW).kind).toBe("none");
    expect(classify([], NOW).kind).toBe("empty");
    expect(classify([{ productId: ANNUAL_ID, isActive: false }], NOW).kind).toBe("inactive");
  });
  it("never picks a trial offer", () => {
    expect(baseOffer([{ offerTokenAndroid: "t", pricingPhasesAndroid: { pricingPhaseList: [phase("0", "Free"), phase("4990000", "$4.99")] } }, { offerTokenAndroid: "p", pricingPhasesAndroid: { pricingPhaseList: [phase("4990000", "$4.99")] } }])).toEqual({ token: "p", price: "$4.99" });
  });
  it("acknowledges only paid unacknowledged plans", () => {
    expect(toAcknowledge([{ productId: MONTHLY_ID, purchaseState: "pending", isAcknowledgedAndroid: false }])).toHaveLength(0);
  });
});

describe("the saved purchase", () => {
  const owner = { until: NOW + 20 * DAY, product: MONTHLY_ID, checked: NOW - DAY, emptySince: null };
  it("survives no answer from the store", () => {
    const r = settle(owner, { kind: "none" }, NOW);
    expect(r.pro).toBe(true);
    expect(r.next).toBe(owner);
  });
  it("an empty answer never erases a positive purchase, however many arrive; only the trust bound ends it", () => {
    let c: typeof owner | null = owner;
    for (let d = 0; d < 19; d++) { const r = settle(c, { kind: "empty" }, NOW + d * DAY); expect(r.pro).toBe(true); expect(r.next!.until).toBe(owner.until); c = r.next as typeof owner; }
    expect(settle(c, { kind: "empty" }, NOW + 21 * DAY).pro).toBe(false);
  });
  it("a later active answer clears the empty count and renews", () => {
    const first = settle({ ...owner, emptySince: NOW - DAY }, { kind: "empty" }, NOW).next;
    const back = settle(first, { kind: "active", until: NOW + 35 * DAY, product: MONTHLY_ID }, NOW + DAY);
    expect(back.pro).toBe(true);
    expect(back.next?.emptySince).toBeNull();
  });
  it("a definite inactive answer ends Pro at once", () => {
    const r = settle(owner, { kind: "inactive" }, NOW);
    expect(r.pro).toBe(false);
    expect(r.next?.until).toBe(0);
  });
  it("stops trusting a saved positive once its own period has run out with no answers", () => {
    expect(settle(owner, { kind: "none" }, NOW + 21 * DAY).pro).toBe(false);
  });
  it("keeps the plain number saved by earlier versions, so existing buyers stay Pro", () => {
    expect(cachedPro(String(NOW + DAY), NOW)).toBe(true);
    expect(cachedPro("0", NOW)).toBe(false);
    expect(cachedPro("garbage{", NOW)).toBe(false);
    expect(parseCache(null)).toBeNull();
  });
});

function fake(listActive: () => Promise<unknown>, saved: string | null) {
  const writes: string[] = [];
  let store = saved;
  return { writes, read: async () => store, write: async (t: string) => { writes.push(t); store = t; }, listActive: listActive as () => Promise<never>, now: () => NOW, get saved() { return store; } };
}
describe("the check against the store", () => {
  const positive = JSON.stringify({ until: NOW + 10 * DAY, product: MONTHLY_ID, checked: NOW - DAY, emptySince: null });
  it("a network failure never erases a purchase and writes nothing", async () => {
    const d = fake(async () => { throw new Error("offline"); }, positive);
    expect(await checkEntitlement(d)).toEqual({ pro: true, answered: false });
    expect(d.writes).toHaveLength(0);
  });
  it("an undefined transport result never erases a purchase", async () => {
    const d = fake(async () => undefined, positive);
    expect((await checkEntitlement(d)).pro).toBe(true);
    expect(d.writes).toHaveLength(0);
  });
  it("an empty list keeps Pro and keeps the purchase until its bound", async () => {
    const d = fake(async () => [], positive);
    const r = await checkEntitlement(d);
    expect(r).toEqual({ pro: true, answered: true });
    expect(JSON.parse(d.saved!).until).toBe(JSON.parse(positive).until);
  });
  it("a first launch with a plain old number still shows Pro before any answer", async () => {
    const d = fake(async () => { throw new Error("offline"); }, String(NOW + 5 * DAY));
    expect((await checkEntitlement(d)).pro).toBe(true);
  });
  it("a new buyer is saved, and a person who never bought stays free", async () => {
    const d = fake(async () => [{ productId: ANNUAL_ID, isActive: true }], null);
    expect((await checkEntitlement(d)).pro).toBe(true);
    expect(JSON.parse(d.saved!).until).toBe(NOW + 372 * DAY);
    const free = fake(async () => [], null);
    expect(await checkEntitlement(free)).toEqual({ pro: false, answered: true });
  });
});
