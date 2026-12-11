import { useRouter } from "expo-router";
import React, { useState } from "react";
import { CROPS, cropById } from "../src/core/crops";
import { newBatch } from "../src/core/defaults";
import { short } from "../src/core/date";
import { FREE_BATCHES, FREE_TRAYS, canStartBatch, gate, isLive } from "../src/core/plan";
import { uid, useStore } from "../src/state/Store";
import { Plant, Seedling } from "../src/ui/art";
import { Button, Card, DayStepper, Field, Pill, Pills, Row, Screen, Section, T } from "../src/ui/kit";
import { c } from "../src/ui/theme";
import { View } from "react-native";

export const STAGE_LABEL = { sown: "Sown", germinated: "Seedlings", potted: "Potted up", hardening: "Hardening off", outside: "Outside", hydro: "In hydro", harvested: "Harvested", lost: "Lost", closed: "Closed" };

export default function Grow() {
  const { state, update, pro, today, line } = useStore(), router = useRouter();
  const [adding, setAdding] = useState(false);
  const [cropId, setCrop] = useState("tomato"), [variety, setVariety] = useState(""), [seeds, setSeeds] = useState("12"), [sown, setSown] = useState(today), [packetId, setPacket] = useState<string | null>(null);
  const live = state.batches.filter(isLive);
  const canBatch = canStartBatch(pro, state.batches), canTray = gate(pro, state.trays.length, FREE_TRAYS);
  const packets = state.packets.filter((p) => p.cropId === cropId);

  const save = () => {
    const n = Math.max(1, parseInt(seeds, 10) || 1);
    const id = uid();
    update((s) => ({ ...s, batches: [newBatch(id, cropId, variety.trim(), packetId, sown, n), ...s.batches], packets: s.packets.map((p) => (p.id === packetId ? { ...p, qty: Math.max(0, p.qty - n) } : p)) }));
    setAdding(false); setVariety(""); setPacket(null);
    router.push(`/batch/${id}`);
  };
  const addTray = (rows: number, cols: number) => {
    if (!canTray) return router.push("/paywall");
    const id = uid();
    update((s) => ({ ...s, trays: [...s.trays, { id, name: `Tray ${s.trays.length + 1}`, rows, cols, cells: Array(rows * cols).fill(null) }] }));
    router.push(`/tray/${id}`);
  };

  return (
    <Screen title="Grow" sub="Packets, trays and every batch you have going.">
      <Card tone="moss" onPress={() => router.push("/seeds")}><Row style={{ justifyContent: "space-between" }}><T k="head">Seed library</T><T k="num" color={c.moss}>{state.packets.length}</T></Row><T k="small">Packets, seed age and germination tests.</T></Card>

      <Section title="Tray maps">
        {state.trays.map((t) => (
          <Card key={t.id} onPress={() => router.push(`/tray/${t.id}`)}>
            <Row style={{ justifyContent: "space-between" }}><T k="head">{t.name}</T><T k="small">{t.cells.filter(Boolean).length} of {t.cells.length} cells</T></Row>
          </Card>
        ))}
        <Pills><Pill label="New 18 cell" onPress={() => addTray(3, 6)} /><Pill label="New 32 cell" onPress={() => addTray(4, 8)} /><Pill label="New 72 cell" onPress={() => addTray(6, 12)} /></Pills>
        {!canTray && <T k="small">The free plan holds {FREE_TRAYS} tray maps. Your trays stay. {line}.</T>}
      </Section>

      <Section title="Batches">
        {!adding && <Button label={canBatch ? "Start a batch" : "More batches with Pro"} onPress={() => (canBatch ? (setSown(today), setAdding(true)) : router.push("/paywall"))} />}
        {!canBatch && <T k="small">The free plan runs {FREE_BATCHES} batches at once. To make room, open a batch and close it as harvested, lost or finished. Closing is free and keeps its whole record. {line}.</T>}
        {adding && (
          <Card>
            <T k="label">Crop</T>
            <Pills>{CROPS.map((x) => <Pill key={x.id} label={x.name} on={x.id === cropId} onPress={() => { setCrop(x.id); setPacket(null); }} />)}</Pills>
            {packets.length > 0 && <><T k="label">From packet</T><Pills>{packets.map((p) => <Pill key={p.id} label={`${p.variety} ${p.year}`} on={p.id === packetId} onPress={() => { setPacket(p.id); setVariety(p.variety); }} />)}</Pills></>}
            <Row><Field label="Variety" value={variety} onChange={setVariety} placeholder="Brandywine" /><Field label="Seeds sown" value={seeds} onChange={setSeeds} numeric /></Row>
            <DayStepper label="Sown on" day={sown} onChange={setSown} />
            <Button label="Save batch" onPress={save} /><Button ghost label="Cancel" onPress={() => setAdding(false)} />
          </Card>
        )}
        {live.length === 0 && !adding && <Card><Row><Seedling size={72} stage={0} /><View style={{ flex: 1 }}><T k="head">Nothing sown yet</T><T k="small">Start a batch and Germinote tells you when to expect sprouts, when to water and when to pot up.</T></View></Row></Card>}
        {state.batches.map((b) => (
          <Card key={b.id} onPress={() => router.push(`/batch/${b.id}`)}>
            <Row><Plant crop={cropById(b.cropId)} size={48} bg={c.paper} /><View style={{ flex: 1 }}><T k="head">{cropById(b.cropId).name} {b.variety}</T><T k="small">{STAGE_LABEL[b.stage]}. Sown {short(b.sown)}, {b.seeds} seed.</T></View></Row>
          </Card>
        ))}
      </Section>
    </Screen>
  );
}
