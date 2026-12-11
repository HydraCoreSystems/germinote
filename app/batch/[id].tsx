import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { Image, View } from "react-native";
import { closeBatch, graduate, story } from "../../src/core/bridge";
import { cropById } from "../../src/core/crops";
import { diffDays, long, short } from "../../src/core/date";
import { DAMPING_CHECKLIST, TRANSPLANT_CHECKLIST, actualDays, environment, expectedGermination, hardeningSchedule } from "../../src/core/garden";
import { targetKey } from "../../src/core/hydro";
import { isLive } from "../../src/core/plan";
import { Batch } from "../../src/core/types";
import { gddSince, gddWanted } from "../../src/core/weather";
import { uid, useStore } from "../../src/state/Store";
import { pickPhoto } from "../../src/services/files";
import { Plant } from "../../src/ui/art";
import { Button, Card, Check, Field, Pill, Pills, Pro, Row, Screen, Section, Stat, T } from "../../src/ui/kit";
import { c } from "../../src/ui/theme";
import { STAGE_LABEL } from "../grow";

export default function BatchPage() {
  const { id } = useLocalSearchParams<{ id: string }>(), { state, update, today, weather } = useStore(), router = useRouter();
  const b = state.batches.find((x) => x.id === id);
  const [sprouted, setSprouted] = useState(""), [note, setNote] = useState(""), [closeNote, setCloseNote] = useState("");
  if (!b) return <Screen back title="Batch not found"><T>It may have been removed.</T></Screen>;
  const crop = cropById(b.cropId), e = expectedGermination(crop, b.sown), env = environment(crop, b.stage), days = actualDays(b);
  const set = (patch: Partial<Batch>) => update((s) => ({ ...s, batches: s.batches.map((x) => (x.id === b.id ? { ...x, ...patch } : x)) }));
  const toggle = (item: string) => set({ checks: b.checks.includes(item) ? b.checks.filter((x) => x !== item) : [...b.checks, item] });
  const done = !isLive(b);
  const gdd = gddSince(state.journal, b.outside ?? b.sown, crop);
  const photo = async (camera: boolean) => { const uri = await pickPhoto(camera); if (uri) set({ photos: [{ id: uid(), uri, day: today, caption: STAGE_LABEL[b.stage] }, ...b.photos] }); };

  return (
    <Screen back>
      <Row><Plant crop={crop} size={96} bg={c.card} /><View style={{ flex: 1 }}><T k="title">{crop.name} {b.variety}</T><T k="small">{STAGE_LABEL[b.stage]}. {diffDays(b.sown, today)} days since sowing.</T></View></Row>

      {b.stage === "sown" && (
        <Card tone="moss">
          <T k="head">Sprouts expected {short(e.from)} to {short(e.to)}</T>
          <Row><Field label={`How many of ${b.seeds} came up`} value={sprouted} onChange={setSprouted} numeric /></Row>
          <Button label="Record germination today" disabled={!sprouted} onPress={() => set({ stage: "germinated", germinated: today, sprouted: Math.min(b.seeds, parseInt(sprouted, 10) || 0) })} />
        </Card>
      )}
      {b.germinated && (
        <Card><Row><Stat value={`${days}`} label={`days to sprout, expected ${crop.germDays[0]} to ${crop.germDays[1]}`} color={c.moss} /><Stat value={`${Math.round(((b.sprouted ?? 0) / b.seeds) * 100)}%`} label={`${b.sprouted} of ${b.seeds} up`} color={c.moss} /></Row></Card>
      )}

      {!done && b.stage !== "hydro" && (
        <Section title="Move it along">
          <Pills>
            {b.stage === "germinated" && <Pill label="Potted up today" onPress={() => set({ stage: "potted", potted: today, potSize: "4 inch pots" })} />}
            {["germinated", "potted"].includes(b.stage) && <Pill label="Start hardening off" onPress={() => set({ stage: "hardening", hardenStart: today })} />}
            {b.stage !== "outside" && <Pill label="Planted in a bed" onPress={() => set({ stage: "outside", outside: today, where: "bed", waterEvery: 3, lastWatered: today })} />}
            {b.stage !== "outside" && <Pill label="Planted in containers" onPress={() => set({ stage: "outside", outside: today, where: "container", waterEvery: 1, lastWatered: today })} />}
            <Pill label="Watered today" onPress={() => set({ lastWatered: today })} />
          </Pills>
        </Section>
      )}

      {!done && b.stage !== "hydro" && b.stage !== "outside" && (
        <Section title="Growing conditions">
          <Card><T k="label">Light</T><T>{env.light}</T><T k="label">Warmth</T><T>{env.heat}</T><T k="label">Humidity and air</T><T>{env.air}</T></Card>
          <Card><T k="head">Damping off prevention</T>{DAMPING_CHECKLIST.map((x) => <Check key={x} text={x} on={b.checks.includes(x)} onPress={() => toggle(x)} />)}</Card>
        </Section>
      )}

      {b.stage === "hardening" && b.hardenStart && (
        <Section title="Hardening off, day by day">
          <Pro feature="hardening">
            <Card>
              {hardeningSchedule(crop, b.hardenStart, weather?.days ?? []).map((d) => (
                <Row key={d.day} style={{ paddingVertical: 6, borderBottomWidth: 1, borderColor: c.line }}>
                  <T k="num" color={d.held ? c.berry : c.moss} style={{ width: 52 }}>{d.held ? "In" : d.hours === 24 ? "24" : d.hours}</T>
                  <View style={{ flex: 1 }}><T k="head">{long(d.day)}: {d.where}</T><T k="small">{d.held || d.hours === 24 ? d.note : `${d.hours} ${d.hours === 1 ? "hour" : "hours"} outside. ${d.note}`}</T></View>
                </Row>
              ))}
            </Card>
          </Pro>
          <Card><T k="head">Transplant day checklist</T>{TRANSPLANT_CHECKLIST.map((x) => <Check key={x} text={x} on={b.checks.includes(x)} onPress={() => toggle(x)} />)}</Card>
        </Section>
      )}

      {(b.stage === "potted" || b.stage === "germinated") && <Card><T k="head">Transplant day checklist</T>{TRANSPLANT_CHECKLIST.map((x) => <Check key={x} text={x} on={b.checks.includes(x)} onPress={() => toggle(x)} />)}</Card>}

      <Card><T k="label">Heat gathered</T><T>{gdd.total} degree days over {gdd.days} recorded days. This crop wants about {gddWanted(crop)} to mature.</T></Card>

      {!done && b.stage !== "hydro" && (
        <Section title="Reminders for this batch">
          <Card>
            <T k="label">Water every</T>
            <Pills>{[0, 1, 2, 3, 5, 7].map((n) => <Pill key={n} label={n === 0 ? "Off" : `${n} ${n === 1 ? "day" : "days"}`} on={b.waterEvery === n} onPress={() => set({ waterEvery: n })} />)}</Pills>
            <T k="label">Weather alert sensitivity</T>
            <Pills>{([[-1, "Relaxed"], [0, "Normal"], [1, "Cautious"]] as const).map(([v, l]) => <Pill key={l} label={l} on={b.sensitivity === v} onPress={() => set({ sensitivity: v })} />)}</Pills>
            {b.where !== "indoors" && <Check text="Under a roof (rain never counts as watering)" on={b.covered} onPress={() => set({ covered: !b.covered })} />}
          </Card>
        </Section>
      )}

      {!done && b.stage !== "hydro" && (
        <Section title="Move into hydro">
          {state.systems.length === 0 ? <Button ghost label="Set up a hydro system first" onPress={() => router.push("/hydro")} /> : (
            <Card tone="frost"><T>Its variety, packet, sowing date, germination record and photos go with it.</T>
              <Pills>{state.systems.map((x) => <Pill key={x.id} tone="frost" label={`Graduate to ${x.name}`} onPress={() => { update((s) => graduate(s, b.id, x.id)); router.push(`/hydro/${x.id}`); }} />)}</Pills>
              {targetKey(b.cropId) !== b.cropId && <T k="small">No published hydro targets are built in for {crop.name}, so lettuce targets are used. Set your own EC target on the system.</T>}
            </Card>
          )}
        </Section>
      )}

      <Section title="Journal">
        {b.photos.map((p) => <View key={p.id}><Image source={{ uri: p.uri }} style={{ width: "100%", height: 200, borderRadius: 18 }} /><T k="small">{short(p.day)}, {p.caption}</T></View>)}
        <Pro feature="journal">
          <Pills><Pill label="Take a photo" onPress={() => void photo(true)} /><Pill label="Add from phone" onPress={() => void photo(false)} /></Pills>
          <Row><Field label="Note" value={note} onChange={setNote} placeholder="What you saw" /></Row>
          <Button ghost label="Add note" disabled={!note.trim()} onPress={() => { set({ notes: [...b.notes, { day: today, text: note.trim() }] }); setNote(""); }} />
        </Pro>
        <Card>{story(state, b).map((x, i) => <T key={i}><T k="head">{short(x.day)}  </T>{x.text}</T>)}</Card>
      </Section>
      {!done && (
        <Section title="Close this batch">
          <Card>
            <T k="small">Closing is free on every plan. The whole record stays, and the batch stops counting toward the free limit so you can start another.</T>
            <Row><Field label="Note" value={closeNote} onChange={setCloseNote} placeholder="What came of it" /></Row>
            <Pills>
              <Pill label="Harvested" onPress={() => update((s) => closeBatch(s, b.id, "harvested", today, closeNote.trim()))} />
              <Pill label="Lost" onPress={() => update((s) => closeBatch(s, b.id, "lost", today, closeNote.trim()))} />
              <Pill label="Close without harvest" onPress={() => update((s) => closeBatch(s, b.id, "closed", today, closeNote.trim()))} />
            </Pills>
          </Card>
        </Section>
      )}
      <Button ghost label="Remove batch" onPress={() => { update((s) => ({ ...s, batches: s.batches.filter((x) => x.id !== b.id), trays: s.trays.map((t) => ({ ...t, cells: t.cells.map((v) => (v === b.id ? null : v)) })), systems: s.systems.map((x) => (x.batchId === b.id ? { ...x, batchId: null } : x)) })); router.replace("/grow"); }} />
    </Screen>
  );
}
