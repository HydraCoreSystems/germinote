/** Local reminders only. Nothing is pushed from any server. */
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Linking, Platform } from "react-native";
import { frostRange } from "../core/climate";
import { toDay } from "../core/date";
import { plan } from "../core/notices";
import { State } from "../core/types";
import { Weather } from "../core/weather";

if (Platform.OS !== "web") Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });

const SENT = "germinote.sent.v1";

export type Permission = "granted" | "denied" | "unknown";

async function channel() {
  if (Platform.OS === "android") await Notifications.setNotificationChannelAsync("garden", { name: "Garden reminders and frost alerts", importance: Notifications.AndroidImportance.HIGH });
}

export async function permission(): Promise<Permission> {
  if (Platform.OS === "web") return "unknown";
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? "granted" : p.canAskAgain ? "unknown" : "denied";
}

/** Asks once. When the phone will not ask again, the grower is sent to the app's settings page. */
export async function allowNotifications(): Promise<Permission> {
  if (Platform.OS === "web") return "unknown";
  await channel();
  const now = await Notifications.getPermissionsAsync();
  if (now.granted) return "granted";
  if (!now.canAskAgain) { await Linking.openSettings(); return "denied"; }
  return (await Notifications.requestPermissionsAsync()).granted ? "granted" : "denied";
}

export async function reschedule(state: State, weather: Weather | null, pro: boolean): Promise<number> {
  if (Platform.OS === "web") return 0;
  /* turning notices off, or losing permission, must cancel what was already scheduled before anything else */
  if (!state.settings.notify || (await permission()) !== "granted") { await Notifications.cancelAllScheduledNotificationsAsync(); return 0; }
  await channel();
  const today = toDay(new Date()), now = Date.now();
  const year = +today.slice(0, 4);
  let spring = null, fall = null;
  if (state.site) {
    const off = state.offsets;
    let y = year;
    const thisFall = frostRange(state.site, y, "fall", "freeze", off);
    if (thisFall && today > thisFall.late) y += 1;
    spring = frostRange(state.site, y, "spring", "freeze", off); fall = frostRange(state.site, y, "fall", "freeze", off);
  }
  let sent: string[] = [];
  try { const v = JSON.parse((await AsyncStorage.getItem(SENT)) ?? "[]"); if (Array.isArray(v)) sent = v.filter((k) => typeof k === "string"); } catch { /* a damaged list only means a reminder may repeat once */ }
  const list = plan({ state, weather, pro, today, now, sent, spring, fall });
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const n of list) {
    await Notifications.scheduleNotificationAsync({ content: { title: n.title, body: n.body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: "garden" } });
    if (n.kind === "frost" && n.at < now + 60000) sent.push(n.key);
  }
  await AsyncStorage.setItem(SENT, JSON.stringify(sent.slice(-80)));
  return list.length;
}
