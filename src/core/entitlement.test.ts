import { describe, expect, it } from "vitest";
import { baseOffer, entitledUntil, toAcknowledge } from "./entitlement";

const phase = (micros: string, price: string) => ({ priceAmountMicros: micros, formattedPrice: price });
describe("store answers", () => {
  it("unlocks only our active products", () => {
    expect(entitledUntil([{ productId: "com.gatheringmoss.germinote.monthly", isActive: true }], 1000)).toBeGreaterThan(1000);
    expect(entitledUntil([{ productId: "other", isActive: true }], 1000)).toBe(0);
    expect(entitledUntil([{ productId: "com.gatheringmoss.germinote.annual", isActive: false }], 1000)).toBe(0);
  });
  it("never picks a trial offer", () => {
    expect(baseOffer([{ offerTokenAndroid: "t", pricingPhasesAndroid: { pricingPhaseList: [phase("0", "Free"), phase("4990000", "$4.99")] } }, { offerTokenAndroid: "p", pricingPhasesAndroid: { pricingPhaseList: [phase("4990000", "$4.99")] } }])).toEqual({ token: "p", price: "$4.99" });
  });
  it("acknowledges only paid unacknowledged plans", () => {
    expect(toAcknowledge([{ productId: "com.gatheringmoss.germinote.monthly", purchaseState: "pending", isAcknowledgedAndroid: false }])).toHaveLength(0);
  });
});
