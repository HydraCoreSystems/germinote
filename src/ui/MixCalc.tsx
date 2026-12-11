import React, { useState } from "react";
import { short } from "../core/date";
import { MIX_LIMITS, goodSize, mix, overshoot, toGal } from "../core/hydro";
import { HydroSystem, Line } from "../core/types";
import { uid, useStore } from "../state/Store";
import { Button, Card, Field, Pill, Pills, Pro, Row, T } from "./kit";

/** Full reservoir math is free. Saved lines, top ups, warnings and the log are Pro. */
export function MixCalc({ system, target }: { system?: HydroSystem; target?: [number, number] }) {
  const { state, update, pro, today } = useStore(), unit = state.settings.units;
  const [lineId, setLine] = useState(system?.lineId ?? "two");
  const [size, setSize] = useState(String(system ? (unit === "L" ? Math.round(system.gallons * 3.785) : system.gallons) : 5));
  const [strength, setStrength] = useState(50), [topUp, setTopUp] = useState(""), [labelEc, setLabel] = useState("2.4");
  const [custom, setCustom] = useState<{ name: string; parts: string } | null>(null);
  const line = state.lines.find((l) => l.id === lineId) ?? state.lines[0];
  const gallons = toGal(parseFloat(topUp || size) || 0, unit);
  const doses = mix(line, gallons, strength / 100);
  const warn = target && overshoot(strength / 100, parseFloat(labelEc) || 0, target);
  const saveLine = () => {
    const parts = custom!.parts.split(",").map((p) => { const m = p.trim().match(/^(.*\S)\s+([\d.]+)$/); return m ? { name: m[1], mlPerGal: +m[2] } : null; }).filter(Boolean) as Line["parts"];
    if (!parts.length) return;
    const l = { id: uid(), name: custom!.name.trim() || "My line", parts };
    update((s) => ({ ...s, lines: [...s.lines, l] })); setLine(l.id); setCustom(null);
  };
  return (
    <>
      <Card>
        <Pills>{state.lines.map((l) => <Pill key={l.id} label={l.name} on={l.id === line.id} onPress={() => setLine(l.id)} />)}</Pills>
        <Row><Field label={`Reservoir (${unit})`} value={size} onChange={setSize} numeric />{pro && <Field label={`Top up only (${unit})`} value={topUp} onChange={setTopUp} numeric />}</Row>
        <Pills>{[25, 50, 75, 100].map((p) => <Pill key={p} label={`${p}% strength`} on={strength === p} onPress={() => setStrength(p)} />)}</Pills>
        <T k="label">Add in this order, stirring between each</T>
        {!goodSize(gallons) && <T color="#A83E32">Enter a reservoir size between {MIX_LIMITS.minGal} and {MIX_LIMITS.maxGal} gallons ({Math.round(MIX_LIMITS.minGal * 3.785 * 10) / 10} to {Math.round(MIX_LIMITS.maxGal * 3.785)} liters).</T>}
        {doses.map((d, i) => <Row key={d.name} style={{ justifyContent: "space-between" }}><T>{i + 1}. {d.name}</T><T k="num">{d.ml} ml</T></Row>)}
        <T k="small">Starting rates only. Check them against your bottle labels. For pH, add the adjuster a few drops at a time, stir, wait ten minutes and read the meter again. It is never measured by the gallon.</T>
      </Card>
      <Pro feature="mixing">
        {target && <Card><Field label="EC your line makes at full strength" value={labelEc} onChange={setLabel} numeric />{warn ? <T color="#A83E32">{warn}</T> : <T k="small">This strength stays within your target of {target[0]} to {target[1]}.</T>}</Card>}
        {custom ? (
          <Card><Field label="Line name" value={custom.name} onChange={(name) => setCustom({ ...custom, name })} /><Field label="Parts with ml per gallon" value={custom.parts} onChange={(parts) => setCustom({ ...custom, parts })} placeholder="Micro 5, Grow 5, Bloom 2.5" /><Button label="Save line" onPress={saveLine} /></Card>
        ) : <Button ghost label="Save my own nutrient line" onPress={() => setCustom({ name: "", parts: "" })} />}
        {system && goodSize(gallons) && <Button label="Log this mix" onPress={() => update((s) => ({ ...s, systems: s.systems.map((y) => (y.id === system.id ? { ...y, lineId: line.id, mixes: [...y.mixes, { id: uid(), day: today, gallons: Math.round(gallons * 10) / 10, text: doses.map((d) => `${d.name} ${d.ml}`).join(", ") }] } : y)) }))} />}
      </Pro>
      {/* saved records stay readable on every plan; only new Pro work is gated */}
      {system && system.mixes.length > 0 && <Card><T k="label">Saved mixes</T>{system.mixes.slice(-4).reverse().map((m) => <T key={m.id} k="small">{short(m.day)}, {m.gallons} gal: {m.text}</T>)}</Card>}
    </>
  );
}
