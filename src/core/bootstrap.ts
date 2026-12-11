import { revalidateSite } from "./siteCheck";
import { loadSoil, loadState, loadWeather, SoilCache } from "./safe";
import { State } from "./types";
import { Weather } from "./weather";
import { emptyState } from "./defaults";

export type Io = { get: (key: string) => Promise<string | null>; set: (key: string, value: string) => Promise<void>; remove: (key: string) => Promise<void> };
export type Keys = { state: string; weather: string; soil: string };
export type Booted = { state: State; weather: Weather | null; soil: SoilCache | null; recovery: string[] | null; readable: boolean;
  /** true when an untouched copy of unreadable bytes was really written; false when that write failed; null when nothing needed copying */
  copyKept: boolean | null;
  /** set when a saved place no longer passes the station rules; the site is cleared and this says why */
  siteStop: string | null };

/**
 * Reads the garden, then the forecast, then the soil reading, each on its own.
 * A bad forecast or soil cache is deleted and never touches the garden.
 * Unreadable garden bytes are copied aside untouched before anything is written.
 */
export async function bootstrap(io: Io, keys: Keys, now: number): Promise<Booted> {
  let state = emptyState(), recovery: string[] | null = null, readable = true, copyKept: boolean | null = null, siteStop: string | null = null;
  try {
    const r = loadState(await io.get(keys.state));
    state = r.state;
    if (r.quarantine) {
      recovery = r.dropped;
      /* a copy is claimed only when the write really finished. If it did not, nothing is ever written over the original. */
      try { await io.set(`germinote.quarantine.${now}`, r.quarantine); copyKept = (await io.get(`germinote.quarantine.${now}`)) === r.quarantine; } catch { copyKept = false; }
      if (!copyKept) readable = false;
    }
    if (state.site) {
      const v = revalidateSite(state.site);
      if (v.error !== undefined) { siteStop = v.error; state = { ...state, site: null }; } else state = { ...state, site: v.site };
    }
  } catch { readable = false; }
  const zip = state.site?.zip;
  let weather: Weather | null = null, soil: SoilCache | null = null;
  try { weather = loadWeather(await io.get(keys.weather)); if (!weather) await io.remove(keys.weather).catch(() => undefined); else weather = { ...weather, zip: weather.zip ?? zip }; } catch { weather = null; }
  try { soil = loadSoil(await io.get(keys.soil)); if (!soil) await io.remove(keys.soil).catch(() => undefined); else soil = { ...soil, zip: soil.zip ?? zip }; } catch { soil = null; }
  return { state, weather, soil, recovery, readable, copyKept, siteStop };
}
