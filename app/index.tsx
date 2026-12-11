import { useRouter } from "expo-router";
import React from "react";
import { View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CROPS, cropById } from "../src/core/crops";
import { addDays, diffDays, long, short } from "../src/core/date";
import { reminders } from "../src/core/garden";
import { upcoming } from "../src/core/sow";
import { alerts, nextCold, rainTotals } from "../src/core/weather";
import { useStore } from "../src/state/Store";
import { allowNotifications } from "../src/services/notify";
import { Plant, Scene } from "../src/ui/art";
import { Card, PlanPill, Row, Screen, Section, Stat, T } from "../src/ui/kit";
import { ZipSetup } from "../src/ui/Setup";
import { c, season } from "../src/ui/theme";
import { useSeason } from "../src/ui/useSeason";

export default function Home() {
  const { state, weather, weatherError, today, update, pro, perm, checkPerm, recovery, copyKept, siteStop, dismissRecovery } = useStore();
  const router = useRouter(), inset = useSafeAreaInsets(), { width } = useWindowDimensions(), s = useSeason();
  const look = season(today);
  const w = Math.min(width, 560);

  const header = (
    <View>
      <Scene season={look} width={width} height={188 + inset.top} />
      <View style={{ position: "absolute", left: 18, right: 18, top: inset.top + 10 }}>
        <Row style={{ justifyContent: "space-between" }}><T k="label" color={look.ink}>{look.name}</T><PlanPill /></Row>
        <T k="hero" color={look.ink} style={{ marginTop: 4 }}>Germinote</T>
        {state.site && <T k="small" color={look.ink}>{state.site.place}{state.site.zone ? `, zone ${state.site.zone}` : ""}</T>}
      </View>
    </View>
  );
  if (!s) return <Screen header={header}>{recovery && <Card tone="sun" onPress={dismissRecovery}><T k="head">Some saved data could not be read</T><T>{recovery.join(", ")} could not be read. {copyKept ? "An untouched copy of everything was set aside on this phone, and the rest of your garden loaded normally." : "A copy could not be saved, so nothing was changed or overwritten on this phone. The rest of your garden loaded for viewing only."} Tap to dismiss.</T></Card>}
{siteStop && <Card tone="sun"><T k="head">Your saved place needs a new ZIP code</T><T>{siteStop}</T></Card>}
<ZipSetup /><T k="quote">What to sow, when to sow it, how it is doing, and what comes next.</T></Screen>;

  const target = s.spring.average >= today ? { day: s.spring.average, label: "until the usual last spring freeze", late: `Half of years still freeze after this date, and 1 in 10 years it comes after ${short(s.spring.late)}` } : { day: s.fall.average, label: "until the usual first fall freeze", late: `Half of years freeze before this date, and 1 in 10 years it comes before ${short(s.fall.early)}` };
  const days = Math.max(0, diffDays(today, target.day));
  const mine = new Set([...state.packets.map((p) => p.cropId), ...state.batches.map((b) => b.cropId)]);
  const all = upcoming(CROPS, s.spring, s.fall, today, 150);
  const wanted = mine.size ? all.filter((t) => mine.has(t.crop.id)) : all;
  const tasks = wanted.filter((t, i) => wanted.findIndex((x) => x.crop.id === t.crop.id) === i).slice(0, 4);
  const rain = rainTotals(state.journal, state.gauges, today);
  const warn = alerts(state.batches, weather, today).filter((a) => a.protective || pro).slice(0, 3);
  const due = reminders(state.batches, today, { inches48: rain.h48 }).filter((r) => r.due <= addDays(today, 3)).slice(0, 4);
  const cold = nextCold(weather, today);
  const tonight = weather?.days.find((d) => d.day >= today);

  return (
    <Screen header={header}>
      {recovery && <Card tone="sun" onPress={dismissRecovery}><T k="head">Some saved data could not be read</T><T>{recovery.join(", ")} could not be read. {copyKept ? "An untouched copy of everything was set aside on this phone, and the rest of your garden loaded normally." : "A copy could not be saved, so nothing was changed or overwritten on this phone. The rest of your garden loaded for viewing only."} Tap to dismiss.</T></Card>}
      <Card style={{ marginTop: -34 }}>
        <Row gap={14}>
          <T k="big" color={c.moss} style={{ fontSize: 58, lineHeight: 62 }}>{days}</T>
          <View style={{ flex: 1 }}><T k="head">days {target.label}</T><T k="small">{long(target.day)}. {target.late}.</T></View>
        </Row>
      </Card>

      {warn.map((a) => (
        <Card key={a.id} tone="berry" onPress={() => a.batchId && router.push(`/batch/${a.batchId}`)}>
          <T k="head" color={c.berry}>{a.title}</T><T>{a.risk} {a.action}</T><T k="label" color={c.berry}>{a.by}</T>
        </Card>
      ))}

      {(state.batches.length > 0 || state.packets.length > 0) && (!state.settings.notify || perm === "denied") && (
        <Card tone="sun" onPress={async () => { const p = await allowNotifications(); checkPerm(); if (p === "granted") update((x) => ({ ...x, settings: { ...x.settings, notify: true } })); }}>
          <T k="head">{perm === "denied" ? "Alerts are blocked in phone settings" : "Turn on frost alerts"}</T>
          <T k="small">{perm === "denied" ? "Tap to open settings and allow notifications. Frost alerts stay free." : "Free. A reminder on this phone when your plants are at risk, and the morning each sowing window opens."}</T>
        </Card>
      )}

      <Card tone="frost" onPress={() => router.push("/weather")}>
        {weather && tonight ? (
          <Row>
            <Stat value={`${tonight.low}°`} label="overnight low" color={c.frost} />
            <Stat value={`${tonight.rain.toFixed(2)}"`} label="rain today" color={c.frost} />
            <Stat value={cold ? short(cold.day) : "None"} label={cold ? `next ${cold.kind} risk` : "frost in 7 days"} color={cold ? c.berry : c.frost} />
          </Row>
        ) : <T>{weatherError ?? "Fetching your forecast."} Tap for weather.</T>}
      </Card>

      <Section title="Sowing countdowns">
        <Row style={{ flexWrap: "wrap", alignItems: "stretch" }}>
          {tasks.map((t) => (
            <View key={t.crop.id + t.action} style={{ width: (w - 46) / 2 }}>
              <Card onPress={() => router.push(`/crop/${t.crop.id}`)}>
                <Row style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                  <Plant crop={t.crop} size={62} bg={c.paper} />
                  <View style={{ alignItems: "flex-end" }}><T k="num" color={t.open ? c.moss : c.ink}>{t.days}</T><T k="small">{t.open ? "days left" : "days away"}</T></View>
                </Row>
                <T k="head" lines={1}>{t.crop.name}</T>
                <T k="small" color={t.open ? c.moss : c.soft} lines={1}>{t.action}{t.open ? " now" : ` ${short(t.window.from)}`}</T>
              </Card>
            </View>
          ))}
        </Row>
      </Section>

      <Section title="Next up in your garden">
        {due.length === 0 && <Card onPress={() => router.push("/grow")}><T>Nothing due. Start a batch and your reminders appear here.</T></Card>}
        {due.map((r) => {
          const b = state.batches.find((x) => x.id === r.batchId)!;
          return (
            <Card key={r.batchId + r.kind} onPress={() => router.push(`/batch/${r.batchId}`)}>
              <Row><Plant crop={cropById(b.cropId)} size={44} bg={c.paper} /><View style={{ flex: 1 }}><T k="head">{r.title}</T><T k="small">{r.due <= today ? "Due today" : `Due ${short(r.due)}`}. {r.why}</T></View></Row>
            </Card>
          );
        })}
      </Section>
    </Screen>
  );
}
