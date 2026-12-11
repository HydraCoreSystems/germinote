import { ANNUAL_ID, MONTHLY_ID } from "./plan";

export const SKUS = [MONTHLY_ID, ANNUAL_ID] as const;
export type ActiveSub = { productId: string; isActive: boolean; expirationDateIOS?: number | null };
const DAY = 86400000;

/**
 * Google Play sends no end date, so a positive answer is trusted for one billing period plus a margin.
 * Monthly: 35 days covers a missed renewal check and Play's own grace period.
 * Annual: 372 days covers a full year plus the same margin.
 * Every successful check renews it, and a definite inactive answer ends it at once.
 */
export const trustFor = (productId: string) => (productId === ANNUAL_ID ? 372 : 35) * DAY;
/** The store answered with nothing at all. That is not proof of a lapse, so Pro stays this long before it ends. */
export const EMPTY_GRACE = 2 * DAY;

export type Cache = { until: number; product: string | null; checked: number; emptySince: number | null };
/** What one question to the store came back with. `none` means no answer: the call failed or never returned. */
export type Answer = { kind: "active"; until: number; product: string } | { kind: "inactive" } | { kind: "empty" } | { kind: "none" };

const mine = (id: string) => (SKUS as readonly string[]).includes(id);

/** Reads the store's list of active plans. A missing list is no answer; an empty one is only empty. */
export function classify(subs: ActiveSub[] | null | undefined, now: number): Answer {
  if (!Array.isArray(subs)) return { kind: "none" };
  let best: { until: number; product: string } | null = null, listedInactive = false;
  for (const s of subs) {
    if (!s || !mine(s.productId)) continue;
    if (!s.isActive) { listedInactive = true; continue; }
    const until = s.expirationDateIOS && s.expirationDateIOS > now ? s.expirationDateIOS : now + trustFor(s.productId);
    if (!best || until > best.until) best = { until, product: s.productId };
  }
  if (best) return { kind: "active", ...best };
  return listedInactive ? { kind: "inactive" } : { kind: "empty" };
}

/** The one rule for the saved answer. Returns the new cache and whether Pro is on. */
export function settle(prev: Cache | null, a: Answer, now: number): { next: Cache | null; pro: boolean } {
  const positive = !!prev && prev.until > now;
  if (a.kind === "active") return { next: { until: a.until, product: a.product, checked: now, emptySince: null }, pro: true };
  if (a.kind === "inactive") return { next: { until: 0, product: null, checked: now, emptySince: null }, pro: false };
  if (a.kind === "none") return { next: prev, pro: positive };
  if (!positive) return { next: prev ? { ...prev, checked: now } : null, pro: false };
  const since = prev!.emptySince ?? now;
  if (now - since >= EMPTY_GRACE) return { next: { until: 0, product: null, checked: now, emptySince: null }, pro: false };
  return { next: { ...prev!, checked: now, emptySince: since }, pro: true };
}

/** Reads the saved cache. The plain number written by earlier versions still counts, so existing buyers keep Pro. */
export function parseCache(raw: string | null | undefined): Cache | null {
  if (!raw) return null;
  const n = Number(raw);
  if (Number.isFinite(n)) return n > 0 ? { until: n, product: null, checked: 0, emptySince: null } : null;
  try {
    const j = JSON.parse(raw);
    if (j && typeof j.until === "number" && Number.isFinite(j.until)) return { until: j.until, product: typeof j.product === "string" ? j.product : null, checked: Number(j.checked) || 0, emptySince: typeof j.emptySince === "number" ? j.emptySince : null };
  } catch { /* an unreadable cache is no cache */ }
  return null;
}
export const cachedPro = (raw: string | null | undefined, now: number) => (parseCache(raw)?.until ?? 0) > now;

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
