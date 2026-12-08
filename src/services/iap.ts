/** The only file that touches the store. An entitlement exists only because the store said so. */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState, Platform } from "react-native";
import { ActiveSub, SKUS, baseOffer, entitledUntil, toAcknowledge } from "../core/entitlement";

const KEY = "germinote.entitlement.v1";
type Iap = typeof import("expo-iap");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const iap = (): Iap => require("expo-iap") as Iap;
const onPlay = Platform.OS === "android";
export const storeName = onPlay ? "Google Play" : "the App Store";

export type Plans = Record<string, string>;

async function ask(): Promise<boolean> {
  if (onPlay) {
    try {
      for (const purchase of toAcknowledge(await iap().getAvailablePurchases())) await iap().finishTransaction({ purchase, isConsumable: false });
    } catch { /* tried again next check */ }
  }
  const until = entitledUntil((await iap().getActiveSubscriptions([...SKUS])) as unknown as ActiveSub[], Date.now());
  await AsyncStorage.setItem(KEY, String(until));
  return until > 0;
}

export function startIap(onChange: (pro: boolean) => void): () => void {
  let live = true;
  AsyncStorage.getItem(KEY).then((v) => live && Number(v) > Date.now() && onChange(true)).catch(() => undefined);
  const sync = () => ask().then((p) => live && onChange(p)).catch(() => undefined);
  const updated = iap().purchaseUpdatedListener((purchase) => { iap().finishTransaction({ purchase, isConsumable: false }).catch(() => undefined).then(sync); });
  const failed = iap().purchaseErrorListener(() => undefined);
  const awake = AppState.addEventListener("change", (s) => { if (s === "active") sync(); });
  iap().initConnection().then(sync).catch(() => undefined);
  return () => { live = false; updated.remove(); failed.remove(); awake.remove(); iap().endConnection().catch(() => undefined); };
}

type Product = { id: string; displayPrice: string; subscriptionOffers?: Parameters<typeof baseOffer>[0] };
async function fetchProducts(): Promise<Product[]> {
  await iap().initConnection();
  return ((await iap().fetchProducts({ skus: [...SKUS], type: "subs" })) ?? []) as unknown as Product[];
}

export async function loadPlans(): Promise<Plans> {
  const out: Plans = {};
  for (const p of await fetchProducts()) {
    const price = onPlay ? baseOffer(p.subscriptionOffers)?.price : p.displayPrice;
    if (price) out[p.id] = price;
  }
  if (!Object.keys(out).length) throw new Error("No plan can be bought yet");
  return out;
}

export async function buy(sku: string): Promise<void> {
  if (!onPlay) { await iap().requestPurchase({ request: { apple: { sku } }, type: "subs" }); return; }
  const offer = baseOffer((await fetchProducts()).find((p) => p.id === sku)?.subscriptionOffers);
  if (!offer) throw new Error("Google Play sent no offer for this plan");
  await iap().requestPurchase({ request: { google: { skus: [sku], subscriptionOffers: [{ sku, offerToken: offer.token }] } }, type: "subs" });
}

export async function restore(): Promise<boolean> { await iap().restorePurchases(); return ask(); }
export async function manage(): Promise<void> { await iap().deepLinkToSubscriptions(onPlay ? { packageNameAndroid: "com.gatheringmoss.germinote" } : {}); }
