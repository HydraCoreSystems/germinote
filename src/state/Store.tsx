import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { emptyState } from "../core/defaults";
import { Plans, planLine } from "../core/pricing";
import { bootstrap } from "../core/bootstrap";
import { toDay } from "../core/date";
import { State } from "../core/types";
import { Weather, updateJournal } from "../core/weather";
import { STATE_KEY, WEATHER_KEY, registerBackground } from "../services/background";
import { loadPlans, startIap, storeName } from "../services/iap";
import { Permission, permission, reschedule } from "../services/notify";
import { STALE_MS, Soil, fetchSoil, fetchWeather } from "../services/weatherFetch";

type Ctx = {
  ready: boolean; state: State; update: (fn: (s: State) => State) => void; pro: boolean; setPro: (p: boolean) => void;
  perm: Permission; checkPerm: () => void; plans: Plans | null; plansFailed: boolean; reloadPlans: () => void; line: string;
  recovery: string[] | null; copyKept: boolean | null; siteStop: string | null; saveError: string | null; dismissRecovery: () => void; weather: Weather | null; soil: Soil | null; weatherError: string | null; refresh: (force?: boolean) => Promise<void>; today: string;
};
const SOIL_KEY = "germinote.soil.v1";
export const StoreContext = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(StoreContext);
export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(emptyState);
  const [ready, setReady] = useState(false);
  const [pro, setPro] = useState(false);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [soil, setSoil] = useState<Soil | null>(null);
  const [weatherError, setError] = useState<string | null>(null);
  const [plans, setPlans] = useState<Plans | null>(null), [plansFailed, setPlansFailed] = useState(false);
  const [recovery, setRecovery] = useState<string[] | null>(null);
  const [copyKept, setCopyKept] = useState<boolean | null>(null), [siteStop, setSiteStop] = useState<string | null>(null), [saveError, setSaveError] = useState<string | null>(null);
  const reloadPlans = useCallback(() => { setPlansFailed(false); loadPlans().then((p) => { setPlans(p); setPlansFailed(false); }).catch(() => setPlansFailed(true)); }, []);
  const [perm, setPerm] = useState<Permission>("unknown");
  const checkPerm = useCallback(() => { permission().then(setPerm).catch(() => undefined); }, []);
  const [today, setToday] = useState(() => toDay(new Date()));
  const live = useRef({ state, weather, pro: false, busy: false, readable: true });
  live.current.state = state;
  live.current.weather = weather;
  live.current.pro = pro;

  useEffect(() => {
    (async () => {
      const b = await bootstrap({ get: (k) => AsyncStorage.getItem(k), set: (k, v) => AsyncStorage.setItem(k, v), remove: (k) => AsyncStorage.removeItem(k) }, { state: STATE_KEY, weather: WEATHER_KEY, soil: SOIL_KEY }, Date.now());
      live.current.readable = b.readable; /* storage itself failed: never write over data that could not be read */
      setState(b.state); setWeather(b.weather); setSoil(b.soil); setRecovery(b.recovery); setCopyKept(b.copyKept); setSiteStop(b.siteStop);
      if (!b.readable) setSaveError("Germinote could not safely read or copy your saved garden, so it will not save anything new. Nothing on this phone was changed. Free some storage, then close and open the app.");
      setReady(true);
    })();
    void registerBackground();
    checkPerm();
    reloadPlans();
    return startIap(setPro);
  }, []);

  useEffect(() => {
    if (!ready || !live.current.readable) return;
    AsyncStorage.setItem(STATE_KEY, JSON.stringify(state)).then(() => setSaveError(null)).catch(() => setSaveError("Your latest changes could not be saved on this phone. Storage may be full. Free some space, then make the change again."));
  }, [state, ready]);

  const refresh = useCallback(async (force = false) => {
    const { state: s, weather: w } = live.current;
    if (!s.site || live.current.busy) return;
    if (!force && w && w.zip === s.site.zip && Date.now() - w.fetched < STALE_MS) return;
    live.current.busy = true;
    try {
      const next = await fetchWeather(s.site);
      if (live.current.state.site?.zip !== s.site.zip) return;
      setWeather(next);
      setError(null);
      await AsyncStorage.setItem(WEATHER_KEY, JSON.stringify(next));
      setState((p) => ({ ...p, journal: updateJournal(p.journal, next, toDay(new Date())) }));
      if (live.current.pro) fetchSoil(s.site).then((v) => { setSoil(v); return AsyncStorage.setItem(SOIL_KEY, JSON.stringify(v)); }).catch(() => undefined);
    } catch {
      setError("The forecast could not be reached. Showing the last one saved.");
    } finally { live.current.busy = false; }
  }, []);

  /* a changed ZIP clears the old place's forecast and soil at once, before any network answer */
  useEffect(() => {
    if (!ready) return;
    const zip = state.site?.zip;
    setWeather((w) => (w && w.zip !== zip ? null : w));
    setSoil((v) => (v && v.zip !== zip ? null : v));
    void refresh();
  }, [ready, state.site?.zip, refresh]);
  /* soil is a Pro reading: fetched only for Pro, and again when Pro turns on or the ZIP changes */
  useEffect(() => {
    const site = state.site;
    if (!ready || !pro || !site || (soil && soil.zip === site.zip)) return;
    fetchSoil(site).then((v) => { if (live.current.state.site?.zip !== site.zip) return; setSoil(v); if (v) void AsyncStorage.setItem(SOIL_KEY, JSON.stringify(v)); }).catch(() => undefined);
  }, [ready, pro, state.site?.zip]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") { setToday(toDay(new Date())); checkPerm(); void refresh(); } });
    return () => sub.remove();
  }, [refresh, checkPerm]);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => void reschedule(state, weather, pro).catch(() => undefined), 1500);
    return () => clearTimeout(t);
  }, [state.batches, state.settings.notify, weather, pro, ready]);

  const update = useCallback((fn: (s: State) => State) => setState(fn), []);
  const unlock = useCallback((p: boolean) => setPro(p), []);
  const dismissRecovery = useCallback(() => setRecovery(null), []);
  return <StoreContext.Provider value={{ plans, plansFailed, reloadPlans, line: planLine(plans, storeName), recovery, copyKept, siteStop, saveError, dismissRecovery, perm, checkPerm, ready, state, update, pro, setPro: unlock, weather, soil, weatherError, refresh, today }}>{children}</StoreContext.Provider>;
}
