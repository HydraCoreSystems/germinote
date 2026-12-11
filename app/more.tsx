import { useRouter } from "expo-router";
import React, { useState } from "react";
import { CROPS, cropById } from "../src/core/crops";
import { short } from "../src/core/date";
import { seedsToStart, squareFootCount, successionDates, supplies } from "../src/core/garden";
import { germPercent, latestTest } from "../src/core/garden";
import { sharePdf } from "../src/services/files";
import { allowNotifications } from "../src/services/notify";
import { uid, useStore } from "../src/state/Store";
import { recapHtml } from "../src/ui/exports";
import { Button, Card, Check, DayStepper, Field, Pill, Pills, Pro, Row, Screen, Section, Stat, T } from "../src/ui/kit";
import { ZipSetup } from "../src/ui/Setup";
import { c } from "../src/ui/theme";

export default function More() {
  const { state, update, today, pro, line } = useStore(), router = useRouter();
  const [open, setOpen] = useState("");
  const [cropId, setCrop] = useState("tomato"), [plants, setPlants] = useState("12"), [percent, setPercent] = useState(""), [wide, setWide] = useState("4"), [long_, setLong] = useState("8");
  const [cells, setCells] = useState(72), [pot, setPot] = useState("4"), [first, setFirst] = useState(today), [every, setEvery] = useState("14"), [times, setTimes] = useState("4");
  const [off, setOff] = useState({ label: "", days: "", reason: "" });
  const crop = cropById(cropId);
  const tested = state.packets.filter((p) => p.cropId === cropId).map((p) => latestTest(state.tests, p.id)).find(Boolean);
  const rate = parseFloat(percent) || (tested ? germPercent(tested) : 80);
  const math = seedsToStart(parseInt(plants, 10) || 0, rate);
  const kit = supplies(parseInt(plants, 10) || 0, cells, math.seeds, parseFloat(pot) || 4);
  const head = (key: string, title: string, line: string) => <Card onPress={() => setOpen(open === key ? "" : key)}><T k="head">{title}</T><T k="small">{line}</T></Card>;
  const cropPicker = <Pills>{CROPS.map((x) => <Pill key={x.id} label={x.name} on={x.id === cropId} onPress={() => setCrop(x.id)} />)}</Pills>;

  return (
    <Screen title="More">
      <Card tone="frost" onPress={() => router.push("/weather")}><T k="head">Weather</T><T k="small">Forecast, rain, soil, disease flags, chill hours and the weather journal.</T></Card>
      {head("crops", "Crop guide", `${CROPS.length} vegetables, herbs and flowers with full dates.`)}
      {open === "crops" && <Pills>{CROPS.map((x) => <Pill key={x.id} label={x.name} onPress={() => router.push(`/crop/${x.id}`)} />)}</Pills>}

      {head("math", "Garden math and supplies", "How many seed, how many per bed, how much soil and shelf.")}
      {open === "math" && <Pro feature="math"><Card>
        {cropPicker}
        <Row><Field label="Plants wanted" value={plants} onChange={setPlants} numeric /><Field label="Germination %" value={percent} onChange={setPercent} numeric placeholder={String(rate)} /></Row>
        <T k="big" color={c.moss}>{math.seeds} seed</T>{math.why.map((w) => <T key={w} k="small">{w}</T>)}
        <T k="small">{percent ? "Using the percentage you typed." : tested ? "Using your latest germination test." : "Using a typical 80 percent. Test a packet for a better number."}</T>
        <Row><Field label="Bed width ft" value={wide} onChange={setWide} numeric /><Field label="Bed length ft" value={long_} onChange={setLong} numeric /></Row>
        <T>That bed holds about {squareFootCount(crop, +wide || 0, +long_ || 0)} {crop.name.toLowerCase()} plants. Estimate: whole plants on a square grid at {crop.spacing} inch spacing, with no room taken for paths or edges.</T>
        <Pills>{[32, 50, 72].map((n) => <Pill key={n} label={`${n} cell trays`} on={cells === n} onPress={() => setCells(n)} />)}</Pills>
        <Field label="Pot up size, inches" value={pot} onChange={setPot} numeric />
        <Row><Stat value={String(kit.trays)} label="trays" /><Stat value={String(kit.pots)} label="pots" /><Stat value={`${kit.soilQuarts} qt`} label="soil mix" /><Stat value={String(kit.shelves)} label="2 by 4 ft shelves" /></Row>
      </Card></Pro>}

      {head("succession", "Succession sowing", "Spread the harvest. Dates join your season calendar.")}
      {open === "succession" && <Pro feature="succession" keep={<Card>{state.successions.map((x) => <Row key={x.id} style={{ justifyContent: "space-between" }}><T style={{ flex: 1 }}>{cropById(x.cropId).name}: {successionDates(x).map(short).join(", ")}</T><Pill label="Remove" onPress={() => update((s) => ({ ...s, successions: s.successions.filter((y) => y.id !== x.id) }))} /></Row>)}</Card>}><Card>
        {cropPicker}
        <DayStepper label="First sowing" day={first} onChange={setFirst} />
        <Row><Field label="Days between" value={every} onChange={setEvery} numeric /><Field label="Sowings" value={times} onChange={setTimes} numeric /></Row>
        <Button label="Add plan" onPress={() => update((s) => ({ ...s, successions: [...s.successions, { id: uid(), cropId, first, everyDays: Math.max(1, +every || 14), times: Math.min(20, Math.max(1, +times || 1)) }] }))} />
        {state.successions.map((x) => <Row key={x.id} style={{ justifyContent: "space-between" }}><T style={{ flex: 1 }}>{cropById(x.cropId).name}: {successionDates(x).map(short).join(", ")}</T><Pill label="Remove" onPress={() => update((s) => ({ ...s, successions: s.successions.filter((y) => y.id !== x.id) }))} /></Row>)}
      </Card></Pro>}

      {head("recap", "Season recap", "Everything you recorded, ready to print or share.")}
      {open === "recap" && <Pro feature="journal"><Button label="Make my season recap (PDF)" onPress={() => void sharePdf(recapHtml(state, today))} /></Pro>}

      {head("micro", "My microclimate", "Move every date to match your yard, and keep the reason.")}
      {open === "micro" && <Pro feature="microclimate" keep={<Card>{state.offsets.map((o) => <Row key={o.id} style={{ justifyContent: "space-between" }}><T style={{ flex: 1 }}>{o.label}: {Math.abs(o.days)} days {o.days >= 0 ? "colder" : "warmer"}. {o.reason}</T><Pill label="Remove" onPress={() => update((s) => ({ ...s, offsets: s.offsets.filter((y) => y.id !== o.id) }))} /></Row>)}</Card>}><Card>
        {state.offsets.map((o) => <Row key={o.id} style={{ justifyContent: "space-between" }}><T style={{ flex: 1 }}>{o.label}: {Math.abs(o.days)} days {o.days >= 0 ? "colder" : "warmer"}. {o.reason}</T><Pill label="Remove" onPress={() => update((s) => ({ ...s, offsets: s.offsets.filter((y) => y.id !== o.id) }))} /></Row>)}
        <Field label="Spot" value={off.label} onChange={(label) => setOff({ ...off, label })} placeholder="Low back corner" />
        <Field label="Why" value={off.reason} onChange={(reason) => setOff({ ...off, reason })} placeholder="Frost settles there" />
        <Field label="Days" value={off.days} onChange={(days) => setOff({ ...off, days })} numeric />
        <Pills>{(["colder", "warmer"] as const).map((k) => <Pill key={k} label={`Add as ${k}`} onPress={() => { const n = Math.min(30, Math.abs(parseInt(off.days, 10) || 0)); if (!n) return; update((s) => ({ ...s, offsets: [...s.offsets, { id: uid(), label: off.label || "My yard", reason: off.reason, days: k === "colder" ? n : -n }] })); setOff({ label: "", days: "", reason: "" }); }} />)}</Pills>
      </Card></Pro>}

      <Section title="Settings">
        <ZipSetup />
        {state.site && <T k="small">Freeze dates from NOAA 1991 to 2020 normals, station {state.site.station}, {state.site.stationMiles} miles away{state.site.stationElevFt != null ? `, ${state.site.stationElevFt.toLocaleString("en-US")} feet up` : ""}. Zone from the 2023 USDA Plant Hardiness Zone Map.</T>}
        <Card>
          <Check text="Reminders and frost alerts on this phone" on={state.settings.notify} onPress={async () => { const next = !state.settings.notify && (await allowNotifications()) === "granted"; update((s) => ({ ...s, settings: { ...s.settings, notify: next } })); }} />
          <Check text={pro ? "Show moon phases (traditional, never overrides freeze dates)" : `Moon phase view is in Pro. ${line}`} on={pro && state.settings.moon} onPress={() => (pro ? update((s) => ({ ...s, settings: { ...s.settings, moon: !s.settings.moon } })) : router.push("/paywall"))} />
          <Check text="Measure reservoirs in liters" on={state.settings.units === "L"} onPress={() => update((s) => ({ ...s, settings: { ...s.settings, units: s.settings.units === "L" ? "gal" : "L" } }))} />
        </Card>
        <Button ghost label={pro ? "Your plan: Pro" : "Your plan: Free. See Pro"} onPress={() => router.push("/paywall")} />
      </Section>
    </Screen>
  );
}
