import React, { useState } from "react";
import { View } from "react-native";
import { CHILL_CROPS } from "../src/core/crops";
import { freezeOdds } from "../src/core/climate";
import { long, short, weekday } from "../src/core/date";
import { alerts, chillTotal, confidence, coldKind, diseaseFlags, forecastMisses, nextCold, rainTotals, soilEstimate, gddSince } from "../src/core/weather";
import { useStore } from "../src/state/Store";
import { Button, Card, Field, Pill, Pills, Pro, Row, Screen, Section, Stat, T } from "../src/ui/kit";
import { c } from "../src/ui/theme";
import { useSeason } from "../src/ui/useSeason";

const ageWords = (ms: number) => { const m = Math.max(0, Math.round(ms / 60000)); return m < 60 ? `${m} minutes ago` : m < 2880 ? `${Math.round(m / 60)} hours ago` : `${Math.round(m / 1440)} days ago`; };

export default function WeatherPage() {
  const { state, update, weather, soil, weatherError, refresh, today, pro } = useStore(), s = useSeason();
  const [gauge, setGauge] = useState(""), [probe, setProbe] = useState(""), [note, setNote] = useState("");
  const rain = rainTotals(state.journal, state.gauges, today), cold = nextCold(weather, today);
  const all = alerts(state.batches, weather, today), shown = all.filter((a) => pro || a.protective);
  const flags = weather ? diseaseFlags(weather.hours) : [];
  const probed = state.probe && state.probe.day >= today.slice(0, 8) + "01" ? state.probe : null;
  const estimate = soilEstimate(state.journal, weather);
  const season = gddSince(state.journal, `${today.slice(0, 4)}-01-01`, { gddBase: 50, gddCeil: 86 });
  const chill = chillTotal(state.journal, today);
  const odds = s && today < s.spring.late ? freezeOdds(s.spring) : null;
  return (
    <Screen back title="Weather" sub={weather ? `National Weather Service. Fetched ${new Date(weather.fetched).toLocaleDateString([], { month: "short", day: "numeric" })} at ${new Date(weather.fetched).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}, ${ageWords(Date.now() - weather.fetched)}.` : "National Weather Service."}>
      {!state.site && <T>Set your ZIP code on the Today screen to get a forecast.</T>}
      {weatherError && <Card tone="sun"><T>{weatherError}</T></Card>}
      <Button ghost label="Refresh forecast" onPress={() => void refresh(true)} />
      <Card tone="frost">
        <Row><Stat value={weather?.days[0] ? `${weather.days[0].low}°` : "None"} label="overnight low" color={c.frost} /><Stat value={cold ? short(cold.day) : "None"} label={cold ? `next ${cold.kind}, ${cold.low}°` : "frost or freeze in sight"} color={cold ? c.berry : c.frost} /></Row>
      </Card>
      {shown.map((a) => <Card key={a.id} tone="berry"><T k="head" color={c.berry}>{a.title}</T><T>{a.risk} {a.action}</T><T k="label">{a.by}</T></Card>)}
      {!pro && <Pro feature="alerts">{null}</Pro>}

      <Section title="Seven days">
        <Card>{weather?.days.map((d, i) => (
          <Row key={d.day} style={{ paddingVertical: 6, borderBottomWidth: 1, borderColor: c.line }}>
            <View style={{ width: 92 }}><T k="head">{d.day === today ? "Today" : `${weekday(d.day)} ${short(d.day).split(" ")[1]}`}</T><T k="small">{confidence(i)}{d.hoursKnown != null && d.hoursKnown < 20 ? `, ${d.hoursKnown} hours of this day` : ""}</T></View>
            <View style={{ flex: 1 }}><T k="num" color={coldKind(d.low) ? c.berry : c.ink}>{d.low}°</T><T k="small">{coldKind(d.low) ?? "low"}, high {d.high}°</T></View>
            <View style={{ width: 120 }}><T>{d.rain.toFixed(2)}" rain</T><T k="small">Wind {d.windMph} mph{d.gustMph != null ? `, gusts to ${d.gustMph}` : ""}. {d.sky}</T></View>
          </Row>
        )) ?? <T>No forecast yet.</T>}</Card>
        <T k="small">Days five to seven are a rough outline. Do not move tender plants on them alone.</T>
      </Section>

      <Section title="Next 48 hours">
        <Card>{weather?.hours.filter((_, i) => i % 3 === 0).map((h) => <Row key={h.time} style={{ justifyContent: "space-between" }}><T k="small">{weekday(h.day)} {new Date(h.time).toLocaleTimeString([], { hour: "numeric" })}</T><T>{Math.round(h.tempF)}°</T><T k="small">{h.pop}% rain, {h.windMph} mph</T></Row>) ?? <T>No forecast yet.</T>}</Card>
      </Section>

      <Section title="Rain record">
        <Card>
          <Row><Stat value={`${rain.h24}"`} label="today" color={c.frost} /><Stat value={`${rain.d7}"`} label="last 7 days" color={c.frost} /><Stat value={`${rain.season}"`} label="this year" color={c.frost} /></Row>
          <T k="small">From the nearest weather station, an estimate for your yard. {rain.days} days recorded this year. Your gauge reading replaces it.</T>
          <Row><Field label="My gauge today (inches)" value={gauge} onChange={setGauge} numeric /></Row>
          <Button ghost label="Save gauge reading" disabled={!gauge} onPress={() => { update((x) => ({ ...x, gauges: [...x.gauges.filter((g) => g.day !== today), { day: today, inches: parseFloat(gauge) || 0 }] })); setGauge(""); }} />
        </Card>
      </Section>

      <Section title="Soil temperature">
        <Pro feature="soil" keep={probed ? <Card><T k="big">{probed.f}°</T><T k="small">Your probe, {short(probed.day)}.</T></Card> : null}>
          <Card>
            {probed ? <><T k="big">{probed.f}°</T><T k="small">Your probe, {short(probed.day)}.</T></> : soil ? <><T k="big">{soil.f}°</T><T k="small">Measured 4 inches down at {soil.station}, a USDA soil climate station {soil.miles} miles away, {short(soil.day)}.</T></> : <><T k="big">{estimate != null ? `${estimate}°` : "None"}</T><T k="small">Estimate only, modeled from recent air temperatures. No soil station is close enough or none answered.</T></>}
            <Row><Field label="My probe reading F" value={probe} onChange={setProbe} numeric /></Row>
            <Button ghost label="Use my reading" disabled={!probe} onPress={() => { update((x) => ({ ...x, probe: { day: today, f: parseFloat(probe) } })); setProbe(""); }} />
          </Card>
        </Pro>
      </Section>

      <Section title="Disease pressure">
        <Pro feature="disease">
          {flags.length === 0 && <Card><T>No blight or mildew weather in the next two days.</T></Card>}
          {flags.map((f) => <Card key={f.name} tone="sun"><T k="head">{f.name}</T><T>{f.detail}</T>{f.moves.map((m) => <T key={m} k="small">{m}.</T>)}</Card>)}
        </Pro>
      </Section>

      <Section title="Heat gathered">
        <Card><T k="big">{season.total}</T><T k="small">Growing degree days since January 1 (base 50, ceiling 86), from {season.days} recorded days. Each batch counts its own crop's numbers.</T></Card>
        <T k="small">Pest timing, a rough guide: many pests wake on heat. Start checking for aphids near 150, cabbage worms near 200 and squash bugs near 600.</T>
      </Section>

      {odds && <Section title="Spring freeze odds">
        <Card>
          {odds.map((o) => <Row key={o.chance} style={{ justifyContent: "space-between" }}><T>{long(o.day)}</T><T k="num" color={c.frost}>{o.chance} in 100</T></Row>)}
          <T k="small">From NOAA 1991 to 2020 normals at 32 degrees: the chance that a freeze still comes after each date. These three dates are all the record gives. Nothing is estimated between or beyond them.</T>
        </Card>
      </Section>}

      <Section title="Chill hours">
        <Pro feature="chill">
          <Card>
            <T k="big">{chill}</T><T>of {state.settings.chillNeed} hours for {state.settings.chillCrop}, counted from October 1 between 32 and 45 degrees.</T>
            <Pills>{CHILL_CROPS.map(([n, v]) => <Pill key={n} label={n} on={state.settings.chillCrop === n} onPress={() => update((x) => ({ ...x, settings: { ...x.settings, chillCrop: n, chillNeed: v } }))} />)}</Pills>
            <T k="small">Only hours recorded while Germinote was installed are counted. Check your variety's tag.</T>
          </Card>
        </Pro>
      </Section>

      <Section title="Weather journal">
        <Pro feature="weatherJournal" keep={<Card><T k="small">{forecastMisses(state.journal).length} nights when the forecast low missed by 5 degrees or more.</T>{state.journal.slice(-14).reverse().map((j) => <T key={j.day} k="small">{short(j.day)}: forecast {j.forecastLow ?? "none"}, actual {j.actualLow ?? "none"}. {j.note}</T>)}</Card>}>
          <Row><Field label="What you saw today" value={note} onChange={setNote} /></Row>
          <Button ghost label="Save observation" disabled={!note.trim()} onPress={() => { update((x) => { const j = x.journal.find((d) => d.day === today) ?? { day: today, forecastLow: null, actualLow: null, actualHigh: null, rain: null, chill: 0, note: "" }; return { ...x, journal: [...x.journal.filter((d) => d.day !== today), { ...j, note: note.trim() }].sort((a, b) => a.day.localeCompare(b.day)) }; }); setNote(""); }} />
          <Card>
            <T k="small">{forecastMisses(state.journal).length} nights when the forecast low missed by 5 degrees or more.</T>
            {state.journal.slice(-14).reverse().map((j) => <T key={j.day} k="small">{short(j.day)}: forecast {j.forecastLow ?? "none"}, actual {j.actualLow ?? "none"}. {j.note}</T>)}
            {[...new Set(state.journal.filter((j) => j.actualLow != null && j.actualLow <= 32 && j.day.slice(5) < "07-01").map((j) => j.day.slice(0, 4)))].map((y) => <T key={y} k="small">{y}: last spring freeze on record {short(state.journal.filter((j) => j.day.startsWith(y) && j.day.slice(5) < "07-01" && j.actualLow != null && j.actualLow <= 32).pop()!.day)}.</T>)}
          </Card>
        </Pro>
      </Section>
    </Screen>
  );
}
