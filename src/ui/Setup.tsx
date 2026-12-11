import React, { useState } from "react";
import zips from "../../assets/data/zips.json";
import zones from "../../assets/data/zones.json";
import stations from "../../assets/data/stations.json";
import { StationRow, buildSite } from "../core/climate";
import { useStore } from "../state/Store";
import { Button, Card, Field, T } from "./kit";
import { c } from "./theme";

export function ZipSetup({ done }: { done?: () => void }) {
  const { state, update } = useStore();
  const [zip, setZip] = useState(state.site?.zip ?? "");
  const [error, setError] = useState("");
  const save = () => {
    const z = (zips as unknown as Record<string, [number, number, string]>)[zip.trim()];
    const built = z && buildSite(zip.trim(), z[2], z[0], z[1], (zones as Record<string, string>)[zip.trim()] ?? null, stations as unknown as StationRow[]);
    if (!/^\d{5}$/.test(zip.trim())) { setError("Germinote needs a five digit United States ZIP code. Forecasts, freeze dates and soil readings come from United States sources, so other countries are not supported yet."); return; }
    if (!built) { setError("That ZIP code is not in the United States table. Check it, or try a neighboring ZIP. Germinote works only in the United States for now."); return; }
    if (built.error !== undefined) { setError(built.error); return; }
    setError("");
    update((s) => ({ ...s, site: built.site }));
    done?.();
  };
  return (
    <Card>
      <T k="head">Where do you grow?</T>
      <T k="small" color={c.frost}>Germinote works in the United States for now. Freeze dates, forecasts and soil readings come from United States sources.</T>
      <T k="small">Your ZIP code stays on this phone. It picks your freeze dates, your zone and your forecast.</T>
      <Field label="ZIP code" value={zip} onChange={setZip} numeric placeholder="Five digit US ZIP, like 46802" />
      {error ? <T color={c.berry}>{error}</T> : null}
      <Button label="Set my dates" onPress={save} disabled={zip.trim().length !== 5} />
    </Card>
  );
}
