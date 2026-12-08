import { useRouter } from "expo-router";
import React, { useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { BandChart } from "../../src/ui/Chart";
import { newSystem } from "../../src/core/bridge";
import { short } from "../../src/core/date";
import { SYSTEMS, TARGETS, reservoir, stageFor, toGal } from "../../src/core/hydro";
import { FREE_SYSTEMS, PRICE_LINE, gate } from "../../src/core/plan";
import { SystemType } from "../../src/core/types";
import { uid, useStore } from "../../src/state/Store";
import { Reservoir } from "../../src/ui/art";
import { Button, Card, Field, Pill, Pills, Row, Screen, Stat, T } from "../../src/ui/kit";
import { c } from "../../src/ui/theme";

export default function Hydro() {
  const { state, update, pro, today } = useStore(), router = useRouter();
  const [adding, setAdding] = useState(false), { width } = useWindowDimensions();
  const [type, setType] = useState<SystemType>("dwc"), [size, setSize] = useState("5"), [crop, setCrop] = useState("lettuce");
  const can = gate(pro, state.systems.length, FREE_SYSTEMS), unit = state.settings.units;
  const save = () => {
    const id = uid();
    update((s) => ({ ...s, systems: [...s.systems, newSystem(id, type, Math.round(toGal(parseFloat(size) || 1, unit) * 10) / 10, crop, today)] }));
    setAdding(false);
    router.push(`/hydro/${id}`);
  };
  return (
    <Screen title="Hydro" sub="Mix it, log it, and know what the water is telling you.">
      {state.systems.length === 0 && !adding && <Card><Row><Reservoir size={110} /><View style={{ flex: 1 }}><T k="head">No system yet</T><T k="small">Your first system is free. A seedling from your trays can move straight into it.</T></View></Row></Card>}
      {state.systems.map((x) => {
        const batch = state.batches.find((b) => b.id === x.batchId);
        const st = stageFor(x.cropId, batch?.sown ?? x.lastChange, today), res = reservoir(x, today), last = x.readings[x.readings.length - 1], band = x.ecTarget ?? st.band.ec;
        const bad = (v: number | undefined, r: [number, number]) => (v != null && (v < r[0] || v > r[1]) ? c.berry : c.frost);
        return (
          <Card key={x.id} onPress={() => router.push(`/hydro/${x.id}`)}>
            <Row><Reservoir size={92} /><View style={{ flex: 1 }}><T k="title">{x.name}</T><T k="small">{TARGETS[x.cropId].name} {batch?.variety ?? ""}. {st.stage}, day {st.age}. {x.gallons} gal.</T></View></Row>
            <Row><Stat value={last ? String(last.ec) : "Log"} label={`EC, want ${band[0]} to ${band[1]}`} color={bad(last?.ec, band)} /><Stat value={last ? String(last.ph) : "Log"} label={`pH, want ${st.band.ph[0]} to ${st.band.ph[1]}`} color={bad(last?.ph, st.band.ph)} /></Row>
            <Row><Stat value={last?.waterF != null ? `${last.waterF}°` : "Log"} label="water temp" color={last?.waterF != null && last.waterF > 75 ? c.berry : c.frost} /><Stat value={String(Math.max(0, res.days))} label={res.days <= 0 ? "change the reservoir now" : `days to change, ${short(res.due)}`} color={res.days <= 1 ? c.berry : c.moss} /></Row>
            {x.readings.length > 1 && <><T k="label">EC against target</T><BandChart label="EC" width={Math.min(width, 560) - 66} band={band} points={x.readings.map((p) => ({ day: p.day, v: p.ec }))} /></>}
          </Card>
        );
      })}
      {!adding && <Button label={can ? "Add a system" : "More systems with Pro"} onPress={() => (can ? setAdding(true) : router.push("/paywall"))} />}
      {!can && <T k="small">Your system stays fully usable. More systems come with Pro, {PRICE_LINE}.</T>}
      {adding && (
        <Card>
          <T k="label">Type</T><Pills>{(Object.keys(SYSTEMS) as SystemType[]).map((k) => <Pill key={k} label={SYSTEMS[k].name} on={type === k} onPress={() => setType(k)} />)}</Pills>
          <T k="small">{SYSTEMS[type].blurb}</T>
          <T k="label">Crop</T><Pills>{Object.entries(TARGETS).map(([k, v]) => <Pill key={k} label={v.name} on={crop === k} onPress={() => setCrop(k)} />)}</Pills>
          <Field label={`Reservoir size (${unit === "L" ? "liters" : "gallons"})`} value={size} onChange={setSize} numeric />
          <Button label="Save system" onPress={save} /><Button ghost label="Cancel" onPress={() => setAdding(false)} />
        </Card>
      )}
      <Card tone="frost" onPress={() => router.push("/hydro/guide")}><T k="head">Calculators and root health</T><T k="small">Nutrient mix, VPD, light targets, and what to do about rot, algae and pests.</T></Card>
    </Screen>
  );
}
