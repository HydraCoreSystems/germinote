/** Prices come only from the store. Nothing in this app states an amount the store did not send. */
import { ANNUAL_ID, MONTHLY_ID } from "./plan";

export type Plans = Record<string, string>;

/** "Pro is <monthly price> a month or <annual price> a year", built from what the store sent. Missing plans are left out. */
export function planLine(plans: Plans | null | undefined, store = "Google Play"): string {
  const m = plans?.[MONTHLY_ID], a = plans?.[ANNUAL_ID];
  if (m && a) return `Pro is ${m} a month or ${a} a year`;
  if (m) return `Pro is ${m} a month`;
  if (a) return `Pro is ${a} a year`;
  return `Pro prices are shown in ${store}`;
}

export const canBuy = (plans: Plans | null | undefined, id: string) => !!plans?.[id];
