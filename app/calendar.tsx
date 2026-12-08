import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { CROPS, Crop, Kind } from "../src/core/crops";
import { MONTHS, addDays, diffDays, short } from "../src/core/date";
import { successionDates } from "../src/core/garden";
import { Window, sowPlan } from "../src/core/sow";
import { moonPhase } from "../src/core/garden";
import { useStore } from "../src/state/Store";
import { Plant } from "../src/ui/art";
import { Button, Card, Pill, Pills, Row, Screen, T } from "../src/ui/kit";
import { calendarHtml } from "../src/ui/exports";
import { sharePdf } from "../src/services/files";
import { ZipSetup } from "../src/ui/Setup";
import { c } from "../src/ui/theme";
import { useSeason } from "../src/ui/useSeason";

const KEY: [string, string][] = [["Indoors", "#7C9A55"], ["Transplant", "#C98A12"], ["Direct", "#8A6446"], ["Fall", "#A8553C"], ["Harvest", "#CFDDB4"]];

export default function Calendar() {
  const { state, today, pro } = useStore(), s = useSeason(), router = useRouter();
  const [kind, setKind] = useState<Kind | "mine">("vegetable");
  if (!s) return <Screen title="Season"><ZipSetup /></Screen>;
  const start = `${s.year}-02-01`, span = 303;
  const pos = (d: string) => `${Math.max(0, Math.min(100, (diffDays(start, d) / span) * 100))}%` as const;
  const mine = new Set([...state.packets.map((p) => p.cropId), ...state.batches.map((b) => b.cropId), ...state.successions.map((x) => x.cropId)]);
  const list = CROPS.filter((x) => (kind === "mine" ? mine.has(x.id) : x.kind === kind));
  const bar = (w: Window | null, color: string, top: number) => w && <View style={{ position: "absolute", left: pos(w.from), width: `${Math.max(3, (diffDays(w.from, w.to) / span) * 100)}%`, top, height: 7, borderRadius: 4, backgroundColor: color }} />;
  const row = (crop: Crop) => {
    const p = sowPlan(crop, s.spring, s.fall);
    const sx = pro ? state.successions.filter((x) => x.cropId === crop.id).flatMap(successionDates) : [];
    return (
      <Pressable key={crop.id} accessibilityRole="button" onPress={() => router.push(`/crop/${crop.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 5, borderBottomWidth: 1, borderColor: c.line }}>
        <Plant crop={crop} size={34} />
        <T k="small" color={c.ink} style={{ width: 72 }} lines={2}>{crop.name}</T>
        <View style={{ flex: 1, height: 32 }}>
          <View style={{ position: "absolute", left: pos(s.spring.early), width: `${(diffDays(s.spring.early, s.spring.late) / span) * 100}%`, top: 0, bottom: 0, backgroundColor: c.frostSoft }} />
          <View style={{ position: "absolute", left: pos(s.fall.early), width: `${(diffDays(s.fall.early, s.fall.late) / span) * 100}%`, top: 0, bottom: 0, backgroundColor: c.frostSoft }} />
          {bar(p.indoor, KEY[0][1], 1)}{bar(p.transplant, KEY[1][1], 9)}{bar(p.direct, KEY[2][1], 17)}{bar(p.fall, KEY[3][1], 17)}{bar(p.harvest, KEY[4][1], 25)}
          {sx.map((d) => <View key={d} style={{ position: "absolute", left: pos(d), top: 10, width: 8, height: 8, borderRadius: 4, borderWidth: 2, borderColor: c.ink }} />)}
          {today.startsWith(String(s.year)) && <View style={{ position: "absolute", left: pos(today), top: -2, bottom: -2, width: 2, backgroundColor: c.berry }} />}
        </View>
      </Pressable>
    );
  };
  return (
    <Screen title={`${s.year} season`} sub={`Last spring freeze around ${short(s.spring.average)}, first fall freeze around ${short(s.fall.average)}.`}>
      <Pills>{(["vegetable", "herb", "flower", "mine"] as const).map((k) => <Pill key={k} label={k === "mine" ? "My crops" : k === "herb" ? "Herbs" : k === "flower" ? "Flowers" : "Vegetables"} on={kind === k} onPress={() => setKind(k)} />)}</Pills>
      <Row style={{ flexWrap: "wrap" }}>
        {[...KEY, ["Freeze range", c.frostSoft] as [string, string]].map(([n, col]) => <Row key={n} gap={5}><View style={{ width: 12, height: 8, borderRadius: 3, backgroundColor: col }} /><T k="small">{n}</T></Row>)}
      </Row>
      <Card>
        <Row gap={8}><View style={{ width: 114 }} /><Row gap={0} style={{ flex: 1 }}>{MONTHS.slice(1, 11).map((m) => <T key={m} k="small" style={{ flex: 1, textAlign: "center", fontSize: 10 }}>{m[0]}</T>)}</Row></Row>
        {list.length === 0 ? <T>Add seed packets or batches and your own crops collect here.</T> : list.map(row)}
      </Card>
      {pro && state.settings.moon && (
        <Card><T k="head">Moon over the next two weeks</T><T k="small">A traditional guide only. Freeze dates and soil warmth always come first.</T>
          {[0, 4, 7, 11, 14].map((n) => { const d = addDays(today, n), m = moonPhase(d); return <T key={n}>{short(d)}: {m.name}, {m.lit} percent lit</T>; })}
        </Card>
      )}
      <Button ghost label={pro ? "Print or share this calendar (PDF)" : "Printable PDF calendar is in Pro"} onPress={() => (pro ? void sharePdf(calendarHtml(s.year, s.spring, s.fall, list)) : router.push("/paywall"))} />
    </Screen>
  );
}
