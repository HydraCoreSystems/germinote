import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";
import { COMPANIONS, cropById } from "../../src/core/crops";
import { diffDays, short } from "../../src/core/date";
import { environment } from "../../src/core/garden";
import { Window, sowPlan } from "../../src/core/sow";
import { useStore } from "../../src/state/Store";
import { Plant } from "../../src/ui/art";
import { Button, Card, Pro, Row, Screen, Section, Stat, T } from "../../src/ui/kit";
import { c, season } from "../../src/ui/theme";
import { useSeason } from "../../src/ui/useSeason";

export default function CropPage() {
  const { id } = useLocalSearchParams<{ id: string }>(), { today } = useStore(), s = useSeason(), router = useRouter();
  const crop = cropById(String(id)), p = s && sowPlan(crop, s.spring, s.fall), env = environment(crop, "sown"), grown = environment(crop, "germinated"), mates = COMPANIONS[crop.id], look = season(today);
  const when = (label: string, w: Window | null, color: string) => w && (
    <Card key={label}>
      <Row><View style={{ width: 8, alignSelf: "stretch", borderRadius: 4, backgroundColor: color }} /><View style={{ flex: 1 }}><T k="label">{label}</T><T k="title">{short(w.from)} to {short(w.to)}</T></View>
        <View style={{ alignItems: "flex-end" }}><T k="num" color={color}>{w.to < today ? "Past" : w.from <= today ? "Now" : diffDays(today, w.from)}</T><T k="small">{w.from > today ? "days" : ""}</T></View></Row>
    </Card>
  );
  return (
    <Screen back>
      <View style={{ backgroundColor: look.sky, borderRadius: 28, alignItems: "center", paddingVertical: 14 }}>
        <Plant crop={crop} size={188} bg={c.card} />
      </View>
      <View><T k="hero">{crop.name}</T><T k="quote">{crop.note}</T></View>
      <Card><Row><Stat value={`${crop.germDays[0]} to ${crop.germDays[1]}`} label="days to sprout" color={c.moss} /><Stat value={`${crop.maturity[0]} to ${crop.maturity[1]}`} label={`days from ${crop.maturityFrom === "transplant" ? "transplant" : "sowing"}`} color={c.moss} /></Row></Card>
      {p ? <>
        {when("Sow indoors", p.indoor, "#5E7F3C")}{when("Transplant", p.transplant, c.sun)}{when("Direct sow", p.direct, "#8A6446")}{when("Fall sowing", p.fall, c.berry)}{when("Harvest from", p.harvest, c.moss)}
      </> : <Button label="Set your ZIP code to see dates" onPress={() => router.replace("/")} />}
      <Section title="Sowing">
        <Card><Row><Stat value={`${crop.depth}"`} label="sow depth" /><Stat value={`${crop.spacing}"`} label="spacing" /><Stat value={String(crop.perSqFt < 1 ? `1 per ${Math.round(1 / crop.perSqFt)}` : crop.perSqFt)} label={crop.perSqFt < 1 ? "square feet" : "per square foot"} /></Row></Card>
        <Card tone="sun"><T k="label">Germination warmth</T><T>{env.heat}</T></Card>
        <Card><T k="label">Light after sprouting</T><T>{grown.light}</T><T k="label">Air</T><T>{grown.air}</T></Card>
        <Card><Row><Stat value={`${crop.viability} yr`} label="seed stays good" /><Stat value={crop.tender === "tender" ? "Tender" : crop.tender === "half" ? "Half hardy" : "Hardy"} label="cold" /><Stat value={`${crop.gddBase}°`} label="growth starts" /></Row></Card>
      </Section>
      {mates && <Section title="Neighbors (traditional guidance)">
        <Pro feature="companions"><Card><T><T k="head">Good with </T>{mates.good.join(", ")}.</T><T><T k="head">Keep apart from </T>{mates.avoid.join(", ")}.</T><T k="small">{mates.why} Gardening tradition, not proven research.</T></Card></Pro>
      </Section>}
    </Screen>
  );
}
