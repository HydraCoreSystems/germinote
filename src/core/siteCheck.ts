import stationsJson from "../../assets/data/stations.json";
import zipsJson from "../../assets/data/zips.json";
import zonesJson from "../../assets/data/zones.json";
import { Site, SiteResult, StationRow, buildSite } from "./climate";

const zips = zipsJson as unknown as Record<string, [number, number, string]>;
const zones = zonesJson as Record<string, string>;

/**
 * Runs the same station rules as setup on a place saved by an earlier version, so a saved
 * San Juan, Hilo or military ZIP stops plainly instead of keeping a wrong station.
 * A good place is rebuilt from the table, which also brings it up to the current dates.
 */
export function revalidateSite(site: Site, stations: StationRow[] = stationsJson as unknown as StationRow[]): SiteResult {
  const z = zips[site.zip];
  if (!z) return { error: `The saved ZIP code ${site.zip} is not in the United States table, so Germinote cannot check its freeze dates. Enter your ZIP code again.` };
  return buildSite(site.zip, z[2], z[0], z[1], zones[site.zip] ?? null, stations);
}
