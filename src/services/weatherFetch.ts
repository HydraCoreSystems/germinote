/** The only network code besides the store. National Weather Service and, for soil, USDA SCAN. */
import soilStations from "../../assets/data/soil-stations.json";
import { Site, SoilRow, nearest } from "../core/climate";
import { addDays, toDay } from "../core/date";
import { Weather, dailyFrom, parseGrid, parseHourly, parseObs } from "../core/weather";

const headers = { "User-Agent": "Germinote/1.0 (com.gatheringmoss.germinote)", Accept: "application/geo+json" };
export const STALE_MS = 3 * 3600 * 1000;

async function json(url: string) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 20000);
  try {
    const r = await fetch(url, { headers, signal: abort.signal });
    if (!r.ok) throw new Error(`Weather service answered ${r.status}`);
    return await r.json();
  } finally { clearTimeout(timer); }
}

export async function fetchWeather(site: Site): Promise<Weather> {
  const point = (await json(`https://api.weather.gov/points/${site.lat.toFixed(4)},${site.lon.toFixed(4)}`)).properties;
  const [hourly, grid, stations] = await Promise.all([json(point.forecastHourly), json(point.forecastGridData), json(point.observationStations)]);
  const hours = parseHourly(hourly);
  const id = stations.features?.[0]?.properties?.stationIdentifier;
  const local = (iso: string) => toDay(new Date(iso));
  let obs: Weather["obs"] = [];
  if (id) {
    try {
      /* the service returns a page at a time, so follow its next link until the week is complete */
      let url: string | null = `https://api.weather.gov/stations/${id}/observations?start=${addDays(toDay(new Date()), -7)}T00:00:00Z&limit=500`;
      for (let page = 0; url && page < 6; page++) {
        const body = await json(url);
        obs = obs.concat(parseObs(body, local));
        url = typeof body?.pagination?.next === "string" ? body.pagination.next : null;
      }
    } catch { /* the forecast is still useful without the record */ }
  }
  return { zip: site.zip, fetched: Date.now(), hours: hours.slice(0, 48), days: dailyFrom(hours, parseGrid(grid, local)), obs };
}

export type Soil = { f: number; station: string; miles: number; day: string; zip?: string };
export async function fetchSoil(site: Site): Promise<Soil | null> {
  const n = nearest(soilStations as unknown as SoilRow[], site.lat, site.lon);
  if (!n || n.miles > 60) return null;
  const today = toDay(new Date());
  const data = await json(`https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?stationTriplets=${n.row[0]}&elements=STO:-4&duration=DAILY&beginDate=${addDays(today, -5)}&endDate=${today}`);
  const values: { date: string; value: number | null }[] = data?.[0]?.data?.[0]?.values ?? [];
  const last = values.filter((v) => v.value != null).pop();
  return last ? { f: Math.round(last.value!), station: n.row[1], miles: Math.round(n.miles), day: last.date.slice(0, 10), zip: site.zip } : null;
}
