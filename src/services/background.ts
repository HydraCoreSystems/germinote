/** Refreshes the forecast a few times a day so frost alerts do not wait for the app to be opened. */
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";
import { cachedPro } from "../core/entitlement";
import { loadState } from "../core/safe";
import { reschedule } from "./notify";
import { fetchWeather } from "./weatherFetch";

const TASK = "germinote-weather";
export const STATE_KEY = "germinote.v1";
export const WEATHER_KEY = "germinote.weather.v1";
export const PRO_KEY = "germinote.entitlement.v1";

if (Platform.OS !== "web") {
  TaskManager.defineTask(TASK, async () => {
    try {
      const loaded = loadState(await AsyncStorage.getItem(STATE_KEY));
      /* unreadable garden bytes: change nothing, the app opens a recovery notice */
      if (loaded.dropped.length) return BackgroundTask.BackgroundTaskResult.Success;
      const state = loaded.state;
      if (!state.site) return BackgroundTask.BackgroundTaskResult.Success;
      const weather = await fetchWeather(state.site);
      await AsyncStorage.setItem(WEATHER_KEY, JSON.stringify(weather));
      await reschedule(state, weather, cachedPro(await AsyncStorage.getItem(PRO_KEY), Date.now()));
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch { return BackgroundTask.BackgroundTaskResult.Failed; }
  });
}

export async function registerBackground(): Promise<void> {
  if (Platform.OS === "web") return;
  try { await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 360 }); } catch { /* the app still refreshes when opened */ }
}
