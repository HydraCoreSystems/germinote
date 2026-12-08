import { ANNUAL_ID, MONTHLY_ID } from "./plan";

export const SKUS = [MONTHLY_ID, ANNUAL_ID] as const;
export type ActiveSub = { productId: string; isActive: boolean; expirationDateIOS?: number | null };
const DAY = 86400000;

/** Google Play gives no end date, so an active plan counts for three days and is renewed at each check. */
export function entitledUntil(subs: ActiveSub[], now: number): number {
  let until = 0;
  for (const s of subs) {
    if (!s.isActive || !(SKUS as readonly string[]).includes(s.productId)) continue;
    until = Math.max(until, s.expirationDateIOS && s.expirationDateIOS > 0 ? s.expirationDateIOS : now + 3 * DAY);
  }
  return until > now ? until : 0;
}

export type Phase = { priceAmountMicros: string; formattedPrice: string };
export type PlayOffer = { offerTokenAndroid?: string | null; pricingPhasesAndroid?: { pricingPhaseList: Phase[] } | null };

/** The plain paid base plan, never a free trial, with the price that buy() will charge. */
export function baseOffer(offers: PlayOffer[] | null | undefined) {
  const paid = (offers ?? []).filter((o) => {
    const ph = o.pricingPhasesAndroid?.pricingPhaseList ?? [];
    return !!o.offerTokenAndroid && ph.length > 0 && ph.every((p) => Number(p.priceAmountMicros) > 0);
  });
  const pick = paid.find((o) => o.pricingPhasesAndroid!.pricingPhaseList.length === 1) ?? paid[0];
  if (!pick) return null;
  const ph = pick.pricingPhasesAndroid!.pricingPhaseList;
  return { token: pick.offerTokenAndroid!, price: ph[ph.length - 1].formattedPrice };
}

export const toAcknowledge = <T extends { productId: string; purchaseState?: string | null; isAcknowledgedAndroid?: boolean | null }>(list: T[]) =>
  list.filter((p) => (SKUS as readonly string[]).includes(p.productId) && p.purchaseState === "purchased" && p.isAcknowledgedAndroid === false);
