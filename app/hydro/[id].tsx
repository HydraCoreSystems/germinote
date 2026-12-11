import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { harvest } from "../../src/core/bridge";
import { cropById } from "../../src/core/crops";
import { short } from "../../src/core/date";
import { AIR_GAP, SYSTEMS, TARGETS, WATCH, dli, drift, estimatePpfd, reservoir, stageFor, vpd, vpdAdvice, vpdBand, waterNote } from "../../src/core/hydro";
import { HydroSystem } from "../../src/core/types";
import { uid, useStore } from "../../src/state/Store";
import { BandChart } from "../../src/ui/Chart";
import { Button, Card, Field, Pill, Pills, Pro, Row, Screen, Section, Stat, T } from "../../src/ui/kit";
import { MixCalc } from "../../src/ui/MixCalc";
import { Plant } from "../../src/ui/art";
import { c } from "../../src/ui/theme";

const clock = (h: number) => `${h % 12 || 12} ${h % 24 < 12 ? "AM" : "PM"}`;

export default function System() {
  const { id } = useLocalSearchParams<{ id: string }>(), { state, update, today, pro, line } = useStore(), router = useRouter(), { width } = useWindowDimensions();
  const x = state.systems.find((s) => s.id === id);
  const [r, setR] = useState({ ec: "", ph: "", water: "", top: "" }), [lamp, setLamp] = useState({ watts: "", height: "12", area: "4" }), [air, setAir] = useState({ t: "", rh: "" }), [seen, setSeen] = useState("");
  if (!x) return <Screen back title="System not found"><T>It may have been removed.</T></Screen>;
  const batch = state.batches.find((b) => b.id === x.batchId);
  const st = stageFor(x.cropId, batch?.sown ?? x.lastChange, today), band = x.ecTarget ?? st.band.ec, res = reservoir(x, today);
  const set = (patch: Partial<HydroSystem>) => update((s) => ({ ...s, systems: s.systems.map((y) => (y.id === x.id ? { ...y, ...patch } : y)) }));
  const light = dli(x.ppfd, x.lightHours), issues = drift(x, st.band), last = x.readings[x.readings.length - 1];
  const readings = x.readings;
  const w = Math.min(width, 560) - 36 - 30;
  const log = () => {
    set({ readings: [...x.readings, { id: uid(), day: today, ec: parseFloat(r.ec), ph: parseFloat(r.ph), waterF: r.water ? parseFloat(r.water) : null, topUpGal: parseFloat(r.top) || 0 }] });
    setR({ ec: "", ph: "", water: "", top: "" });
  };
  const num = (v: string) => Number.isFinite(parseFloat(v));
  return (
    <Screen back title={x.name} sub={`${SYSTEMS[x.type].name}, ${x.gallons} gallons.`}>
      <Card tone="moss">
        <Row><Plant crop={cropById(x.cropId)} size={56} bg={c.card} /><View style={{ flex: 1 }}><T k="head">{TARGETS[x.cropId].name} {batch?.variety ?? ""}</T><T k="small">{st.stage}, day {st.age} from {batch ? "sowing" : "the last change"}.</T></View></Row>
        <Row><Stat value={`${band[0]} to ${band[1]}`} label="EC target" /><Stat value={`${st.band.ph[0]} to ${st.band.ph[1]}`} label="pH target" /></Row>
        {batch && <Pills><Pill label="Open seed to harvest record" onPress={() => router.push(`/batch/${batch.id}`)} /><Pill label="Harvested" onPress={() => update((s) => harvest(s, batch.id, today, "Harvested from hydro"))} /></Pills>}
      </Card>

      <Card tone={res.days <= 1 ? "berry" : "frost"}>
        <Row><T k="big">{Math.max(0, res.days)}</T><View style={{ flex: 1 }}><T k="head">days to reservoir change</T><T k="small">Due {short(res.due)}.</T></View></Row>
        {pro ? <T k="small">{res.added} {res.added === 1 ? "gallon" : "gallons"} topped up since the last change.{res.replaced ? " You have replaced a full reservoir's worth. Change it now." : ""}</T> : <T k="small">Top up accounting is in Pro. {line}.</T>}
        {x.type === "kratky" && <T k="small">{AIR_GAP}</T>}
        <Button ghost label="I changed the reservoir today" onPress={() => set({ lastChange: today })} />
      </Card>

      {issues.length > 0 && <Pro feature="drift">{issues.map((i) => <Card key={i.title} tone="berry"><T k="head" color={c.berry}>{i.title}</T><T>{i.cause}</T></Card>)}</Pro>}

      <Section title="EC">
        <Card><BandChart label="EC" width={w} band={band} points={readings.map((p) => ({ day: p.day, v: p.ec }))} /></Card>
      </Section>
      <Section title="pH">
        <Card><BandChart label="pH" width={w} band={st.band.ph} points={readings.map((p) => ({ day: p.day, v: p.ph }))} /></Card>
        {last?.waterF != null && <Card tone={last.waterF > 75 ? "berry" : undefined}><T>Water {last.waterF} degrees. {waterNote(last.waterF)}</T></Card>}
      </Section>
      <Card>
        <T k="head">Log a reading</T>
        <Row><Field label="EC" value={r.ec} onChange={(ec) => setR({ ...r, ec })} numeric /><Field label="pH" value={r.ph} onChange={(ph) => setR({ ...r, ph })} numeric /></Row>
        <Row><Field label="Water temp F" value={r.water} onChange={(water) => setR({ ...r, water })} numeric /><Field label="Topped up (gal)" value={r.top} onChange={(top) => setR({ ...r, top })} numeric /></Row>
        <Button label="Save reading" disabled={!num(r.ec) || !num(r.ph)} onPress={log} />
      </Card>

      <Section title="Nutrient mix"><MixCalc system={x} target={band} /></Section>

      <Section title="Timers (Germinote reminds, it does not switch anything)">
        <Card>
          <T k="head">Lights on {clock(x.lightOn)}, off {clock(x.lightOn + x.lightHours)}</T>
          {SYSTEMS[x.type].pump ? <T>{x.type === "dwc" ? "Air pump runs all the time." : x.type === "nft" ? "Water pump runs all the time." : `Pump on ${x.pumpOnMin} minutes, off ${x.pumpOffMin} minutes.`}</T> : <T>No pump needed.</T>}
          <T k="label">Light hours</T><Pills>{[12, 14, 16, 18].map((h) => <Pill key={h} label={`${h} hours`} on={x.lightHours === h} onPress={() => set({ lightHours: h })} />)}</Pills>
          <T k="small">This crop and stage wants {st.band.dli[0]} to {st.band.dli[1]} mol of light a day.</T>
        </Card>
        <Pro feature="dli">
          <Card tone={light < st.band.dli[0] || light > st.band.dli[1] ? "sun" : "moss"}>
            <Row><T k="big">{light}</T><T style={{ flex: 1 }}>estimated daily light. {light < st.band.dli[0] ? "Below target: add hours or lower the lamp." : light > st.band.dli[1] ? "Above target: raise the lamp or trim hours." : "On target."}</T></Row>
            <Row><Field label="Lamp watts" value={lamp.watts} onChange={(watts) => setLamp({ ...lamp, watts })} numeric /><Field label="Height in." value={lamp.height} onChange={(height) => setLamp({ ...lamp, height })} numeric /><Field label="Sq feet" value={lamp.area} onChange={(area) => setLamp({ ...lamp, area })} numeric /></Row>
            <Button ghost label="Estimate from my lamp" disabled={!num(lamp.watts)} onPress={() => set({ ppfd: estimatePpfd(+lamp.watts, +lamp.height || 12, +lamp.area || 4) })} />
            <T k="small">A rough estimate for LED bar lamps. A light meter beats it.</T>
          </Card>
        </Pro>
      </Section>

      <Section title="Tent diary">
        <Card>
          <Row><Field label="Air temp F" value={air.t} onChange={(t) => setAir({ ...air, t })} numeric /><Field label="Humidity %" value={air.rh} onChange={(rh) => setAir({ ...air, rh })} numeric /></Row>
          {num(air.t) && num(air.rh) && <T>VPD {vpd(+air.t, +air.rh)} kPa. {vpdAdvice(vpd(+air.t, +air.rh), vpdBand(st.stage))}</T>}
          {pro && <Button ghost label="Save to diary" disabled={!num(air.t) || !num(air.rh)} onPress={() => { set({ tent: [...x.tent, { id: uid(), day: today, tempF: +air.t, rh: +air.rh }] }); setAir({ t: "", rh: "" }); }} />}
        </Card>
        <Pro feature="tent" keep={x.tent.slice(-6).reverse().map((e) => <T key={e.id} k="small">{short(e.day)}: {e.tempF} degrees, {e.rh} percent, VPD {vpd(e.tempF, e.rh)}.</T>)}>
          {x.tent.slice(-6).reverse().map((e) => <T key={e.id} k="small">{short(e.day)}: {e.tempF} degrees, {e.rh} percent, VPD {vpd(e.tempF, e.rh)}. {vpdAdvice(vpd(e.tempF, e.rh), vpdBand(st.stage))}</T>)}
          {x.tent.slice(-5).filter((e) => vpd(e.tempF, e.rh) > 1.6).length >= 3 && <Card tone="sun"><T>Pattern: most recent entries are too dry. Slow the exhaust fan or add a humidifier.</T></Card>}
          {x.tent.slice(-5).filter((e) => vpd(e.tempF, e.rh) < 0.4).length >= 3 && <Card tone="sun"><T>Pattern: most recent entries are too damp. Add exhaust, especially at lights off.</T></Card>}
        </Pro>
      </Section>

      <Section title="Findings log">
        <Pro feature="findings" keep={x.findings.slice().reverse().map((f) => <T key={f.id} k="small">{short(f.day)}: {f.what}. {f.note}</T>)}>
          <Pills>{WATCH.map((k) => <Pill key={k.what} label={k.what} onPress={() => set({ findings: [...x.findings, { id: uid(), day: today, what: k.what, note: seen }] })} />)}</Pills>
          <Field label="Note to save with it" value={seen} onChange={setSeen} />
          {x.findings.slice().reverse().map((f) => <T key={f.id} k="small">{short(f.day)}: {f.what}. {f.note}</T>)}
        </Pro>
      </Section>
      <Button ghost label="Remove system" onPress={() => { update((s) => ({ ...s, systems: s.systems.filter((y) => y.id !== x.id), batches: s.batches.map((b) => (b.systemId === x.id && b.stage === "hydro" ? { ...b, stage: "potted", systemId: null } : b)) })); router.replace("/hydro"); }} />
    </Screen>
  );
}
