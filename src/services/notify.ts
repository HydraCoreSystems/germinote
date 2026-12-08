/** Local reminders only. Nothing is pushed from any server. */
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { addDays, toDay } from "../core/date";
import { reminders } from "../core/garden";
import { State } from "../core/types";
import { Weather, alerts, rainTotals } from "../core/weather";

if (Platform.OS !== "web") Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });

const SENT = "germinote.sent.v1";

export async function allowNotifications(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  if (Platform.OS === "android") await Notifications.setNotificationChannelAsync("garden", { name: "Garden reminders and frost alerts", importance: Notifications.AndroidImportance.HIGH });
  return (await Notifications.requestPermissionsAsync()).granted;
}

const at = (day: string, hour: number) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), hour);

export async function reschedule(state: State, weather: Weather | null, pro: boolean): Promise<void> {
  if (Platform.OS === "web" || !state.settings.notify) return;
  const today = toDay(new Date()), now = Date.now();
  await Notifications.cancelAllScheduledNotificationsAsync();
  const send = (title: string, body: string, date: Date) =>
    Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: date.getTime(), channelId: "garden" } });
  // An alert found after 4 PM goes out once, right away. Rescheduling never repeats it.
  const sent: string[] = JSON.parse((await AsyncStorage.getItem(SENT)) ?? "[]");
  for (const a of alerts(state.batches, weather, today).filter((x) => x.protective || pro).slice(0, 8)) {
    const when = at(today, 16), body = `${a.action} ${a.by}.`, key = `${today}:${a.id}`;
    if (when.getTime() > now) await send(a.title, body, when);
    else if (!sent.includes(key)) { await send(a.title, body, new Date(now + 5000)); sent.push(key); }
  }
  await AsyncStorage.setItem(SENT, JSON.stringify(sent.slice(-60)));
  const rain = rainTotals(state.journal, state.gauges, today);
  for (const r of reminders(state.batches, today, { inches48: rain.h48 }).filter((x) => x.due >= today && x.due <= addDays(today, 14)).slice(0, 30)) if (at(r.due, 8).getTime() > now) await send(r.title, r.why, at(r.due, 8));
  if (state.batches.some((x) => x.stage === "hardening") && at(today, 18).getTime() > now) await send("Bring your seedlings in", "Check tonight's low before leaving anything out.", at(today, 18));
}
