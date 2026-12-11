import React, { useState } from "react";
import { View } from "react-native";
import { CROPS, cropById } from "../src/core/crops";
import { short } from "../src/core/date";
import { germPercent, latestTest, packetFlags, performance } from "../src/core/garden";
import { FREE_PACKETS, gate } from "../src/core/plan";
import { uid, useStore } from "../src/state/Store";
import { Plant, Seedling } from "../src/ui/art";
import { Button, Card, Field, Pill, Pills, Pro, Row, Screen, Section, T } from "../src/ui/kit";
import { c } from "../src/ui/theme";
import { useRouter } from "expo-router";

export default function Seeds() {
  const { state, update, pro, today, line } = useStore(), router = useRouter(), year = +today.slice(0, 4);
  const [adding, setAdding] = useState(false), [open, setOpen] = useState<string | null>(null);
  const [f, setF] = useState({ cropId: "tomato", variety: "", house: "", year: String(year), qty: "25", storage: "Cool dry jar" });
  const [t, setT] = useState({ seeds: "10", sprouted: "" });
  const can = gate(pro, state.packets.length, FREE_PACKETS);
  const save = () => {
    update((s) => ({ ...s, packets: [{ id: uid(), cropId: f.cropId, variety: f.variety.trim(), house: f.house.trim(), year: parseInt(f.year, 10) || year, qty: parseInt(f.qty, 10) || 0, storage: f.storage.trim() }, ...s.packets] }));
    setAdding(false); setF({ ...f, variety: "" });
  };
  const perf = performance(state.batches, state.packets);
  return (
    <Screen back title="Seed library" sub={`${state.packets.length} packets${pro ? "" : ` of ${FREE_PACKETS} on the free plan`}.`}>
      {!adding && <Button label={can ? "Add a packet" : "More packets with Pro"} onPress={() => (can ? setAdding(true) : router.push("/paywall"))} />}
      {!can && <T k="small">Your {FREE_PACKETS} packets stay as they are. {line}.</T>}
      {adding && (
        <Card>
          <Pills>{CROPS.map((x) => <Pill key={x.id} label={x.name} on={x.id === f.cropId} onPress={() => setF({ ...f, cropId: x.id })} />)}</Pills>
          <Row><Field label="Variety" value={f.variety} onChange={(variety) => setF({ ...f, variety })} /><Field label="Seed house" value={f.house} onChange={(house) => setF({ ...f, house })} /></Row>
          <Row><Field label="Packed for year" value={f.year} onChange={(v) => setF({ ...f, year: v })} numeric /><Field label="Seeds" value={f.qty} onChange={(qty) => setF({ ...f, qty })} numeric /></Row>
          <Field label="Storage" value={f.storage} onChange={(storage) => setF({ ...f, storage })} />
          <Button label="Save packet" onPress={save} /><Button ghost label="Cancel" onPress={() => setAdding(false)} />
        </Card>
      )}
      {state.packets.length === 0 && !adding && <Card><Row><Seedling size={72} stage={0} /><View style={{ flex: 1 }}><T k="head">Your seed tin is empty</T><T k="small">Add the packets you have and Germinote flags the old and the nearly gone.</T></View></Row></Card>}
      {state.packets.map((p) => {
        const crop = cropById(p.cropId), flags = packetFlags(p, year), last = latestTest(state.tests, p.id);
        return (
          <Card key={p.id} onPress={() => setOpen(open === p.id ? null : p.id)}>
            <Row><Plant crop={crop} size={46} bg={c.paper} /><View style={{ flex: 1 }}><T k="head">{crop.name} {p.variety}</T><T k="small">{p.house || "No seed house"}, {p.year}. {p.storage}.</T></View><View style={{ alignItems: "flex-end" }}><T k="num">{p.qty}</T><T k="small">seed</T></View></Row>
            {flags.map((x) => <T key={x} k="small" color={c.berry}>{x}</T>)}
            {last && <T k="small" color={c.moss}>Tested {germPercent(last)} percent on {short(last.day)}.</T>}
            {open === p.id && (
              <View style={{ gap: 8 }}>
                <T k="label">Germination test</T>
                <Row><Field label="Seeds tested" value={t.seeds} onChange={(seeds) => setT({ ...t, seeds })} numeric /><Field label="Sprouted" value={t.sprouted} onChange={(sprouted) => setT({ ...t, sprouted })} numeric /></Row>
                <Button label={t.sprouted ? `Save: ${germPercent({ seeds: +t.seeds, sprouted: +t.sprouted })} percent` : "Save test"} disabled={!t.sprouted} onPress={() => { update((s) => ({ ...s, tests: [...s.tests, { id: uid(), packetId: p.id, day: today, seeds: +t.seeds || 0, sprouted: +t.sprouted || 0 }] })); setT({ seeds: "10", sprouted: "" }); }} />
                <Button ghost label="Remove packet" onPress={() => update((s) => ({ ...s, packets: s.packets.filter((x) => x.id !== p.id) }))} />
              </View>
            )}
          </Card>
        );
      })}
      <Section title="Performance by source and year">
        <Pro feature="records" keep={<>{state.batches.filter((b) => b.germinated).map((b) => <T key={b.id} k="small">{cropById(b.cropId).name} {b.variety}: expected {cropById(b.cropId).germDays[0]} to {cropById(b.cropId).germDays[1]} days, took {Math.round((Date.parse(b.germinated!) - Date.parse(b.sown)) / 86400000)}.{b.notes[0] ? ` ${b.notes[0].text}` : ""}</T>)}</>}>
          <Card>{perf.length === 0 ? <T>Record germination on your batches and the results collect here.</T> : perf.map((g) => <Row key={`${g.house}${g.year}`} style={{ justifyContent: "space-between" }}><T>{g.house}, {g.year} ({g.seeds} seed)</T><T k="num" color={c.moss}>{g.percent}%</T></Row>)}</Card>
          {state.batches.filter((b) => b.germinated).map((b) => <T key={b.id} k="small">{cropById(b.cropId).name} {b.variety}: expected {cropById(b.cropId).germDays[0]} to {cropById(b.cropId).germDays[1]} days, took {Math.round((Date.parse(b.germinated!) - Date.parse(b.sown)) / 86400000)}.{b.notes[0] ? ` ${b.notes[0].text}` : ""}</T>)}
        </Pro>
      </Section>
    </Screen>
  );
}
