import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { emptyState, readState } from "../core/defaults";
import { toDay } from "../core/date";
import { State } from "../core/types";
import { Weather, updateJournal } from "../core/weather";
import { PRO_KEY, STATE_KEY, WEATHER_KEY, registerBackground } from "../services/background";
import { startIap } from "../services/iap";
import { Permission, permission, reschedule } from "../services/notify";
import { STALE_MS, Soil, fetchSoil, fetchWeather } from "../services/weatherFetch";

type Ctx = {
  ready: boolean; state: State; update: (fn: (s: State) => State) => void; pro: boolean; setPro: (p: boolean) => void;
  perm: Permission; checkPerm: () => void; weather: Weather | null; soil: Soil | null; weatherError: string | null; refresh: (force?: boolean) => Promise<void>; today: string;
};
const C = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(C);
export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(emptyState);
  const [ready, setReady] = useState(false);
  const [pro, setPro] = useState(false);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [soil, setSoil] = useState<Soil | null>(null);
  const [weatherError, setError] = useState<string | null>(null);
  const [perm, setPerm] = useState<Permission>("unknown");
  const checkPerm = useCallback(() => { permission().then(setPerm).catch(() => undefined); }, []);
  const [today, setToday] = useState(() => toDay(new Date()));
  const live = useRef({ state, weather, busy: false, readable: true });
  live.current.state = state;
  live.current.weather = weather;

  useEffect(() => {
    (async () => {
      try {
        setState(readState(await AsyncStorage.getItem(STATE_KEY)));
        const w = await AsyncStorage.getItem(WEATHER_KEY);
        if (w) setWeather(JSON.parse(w));
        const so = await AsyncStorage.getItem("germinote.soil.v1");
        if (so) setSoil(JSON.parse(so));
      } catch { live.current.readable = false; /* never write over data that could not be read */ }
      setReady(true);
    })();
    void registerBackground();
    checkPerm();
    return startIap(setPro);
  }, []);

  useEffect(() => { if (ready && live.current.readable) void AsyncStorage.setItem(STATE_KEY, JSON.stringify(state)); }, [state, ready]);

  const refresh = useCallback(async (force = false) => {
    const { state: s, weather: w } = live.current;
    if (!s.site || live.current.busy) return;
    if (!force && w && Date.now() - w.fetched < STALE_MS) return;
    live.current.busy = true;
    try {
      const next = await fetchWeather(s.site);
      setWeather(next);
      setError(null);
      await AsyncStorage.setItem(WEATHER_KEY, JSON.stringify(next));
      setState((p) => ({ ...p, journal: updateJournal(p.journal, next, toDay(new Date())) }));
      fetchSoil(s.site).then((v) => { setSoil(v); return AsyncStorage.setItem("germinote.soil.v1", JSON.stringify(v)); }).catch(() => undefined);
    } catch {
      setError("The forecast could not be reached. Showing the last one saved.");
    } finally { live.current.busy = false; }
  }, []);

  useEffect(() => { if (ready) void refresh(); }, [ready, state.site?.zip, refresh]);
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
  const unlock = useCallback((p: boolean) => { setPro(p); if (!p) void AsyncStorage.setItem(PRO_KEY, "0"); }, []);
  return <C.Provider value={{ perm, checkPerm, ready, state, update, pro, setPro: unlock, weather, soil, weatherError, refresh, today }}>{children}</C.Provider>;
}
