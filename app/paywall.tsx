import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { ANNUAL_ID, LIST_PRICE, MONTHLY_ID } from "../src/core/plan";
import { Plans, buy, loadPlans, manage, restore, storeName } from "../src/services/iap";
import { useStore } from "../src/state/Store";
import { Plant } from "../src/ui/art";
import { Button, Card, Row, Screen, T } from "../src/ui/kit";
import { cropById } from "../src/core/crops";
import { c, season } from "../src/ui/theme";

const GAINS: [string, string][] = [
  ["Never short in May", "Unlimited packets, trays and batches, with garden math that says how many seed to start."],
  ["Harden off without guessing", "A day by day plan that moves when the forecast does."],
  ["Alerts that name the plant", "Wind, heat, rain and disease warnings for what you actually planted."],
  ["Know which seed to buy again", "Germination records by seed house and year."],
  ["More from the water", "Extra hydro systems, saved mixes, drift alerts and the tent diary."],
  ["A season you can keep", "Photo journal, season recap and a printable calendar."],
];

export default function Paywall() {
  const { pro, setPro, today } = useStore(), router = useRouter();
  const [plans, setPlans] = useState<Plans | null>(null), [pick, setPick] = useState<string>(MONTHLY_ID), [message, setMessage] = useState("");
  useEffect(() => { loadPlans().then(setPlans).catch(() => undefined); }, []);
  const price = (id: typeof MONTHLY_ID | typeof ANNUAL_ID) => plans?.[id] ?? LIST_PRICE[id];
  const option = (id: typeof MONTHLY_ID | typeof ANNUAL_ID, name: string, per: string, line: string) => (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: pick === id }} onPress={() => setPick(id)}>
      <Card style={{ borderColor: pick === id ? c.moss : c.line, borderWidth: pick === id ? 2.5 : 1 }}>
        <Row style={{ justifyContent: "space-between" }}><View style={{ flex: 1 }}><T k="head">{name}</T><T k="small">{line}</T></View><View style={{ alignItems: "flex-end" }}><T k="num" color={c.moss}>{price(id)}</T><T k="small">{per}</T></View></Row>
      </Card>
    </Pressable>
  );
  return (
    <Screen back>
      <View style={{ backgroundColor: season(today).sky, borderRadius: 28, paddingVertical: 12 }}>
        <Row gap={0} style={{ justifyContent: "center", alignItems: "flex-end" }}><Plant crop={cropById("lettuce")} size={84} /><Plant crop={cropById("tomato")} size={112} /><Plant crop={cropById("zinnia")} size={84} /></Row>
      </View>
      <View><T k="hero">{pro ? "You have Pro" : "Grow your own starts for five dollars"}</T><T k="quote">{pro ? "Everything is open. Thank you for growing with Germinote." : "One flat of nursery starts costs more than a month of knowing exactly when to grow your own."}</T></View>
      {!pro && <>{option(MONTHLY_ID, "Monthly", "a month", "Start in seed season. Cancel any time.")}{option(ANNUAL_ID, "Annual", "a year", "The whole year, about half the monthly cost.")}
        <Button label={`Start Pro for ${price(pick as typeof MONTHLY_ID)} ${pick === MONTHLY_ID ? "a month" : "a year"}`} onPress={() => { setMessage(""); buy(pick).catch(() => setMessage(`${storeName} could not start the purchase. You were not charged.`)); }} />
      </>}
      {message ? <T color={c.berry}>{message}</T> : null}
      <Card>{GAINS.map(([h, b]) => <View key={h} style={{ paddingVertical: 4 }}><T k="head">{h}</T><T k="small">{b}</T></View>)}</Card>
      <Card tone="moss"><T k="head">Free stays useful</T><T k="small">Sow dates for every crop, the season calendar, 50 seed packets, 3 tray maps, reminders, frost and freeze alerts, rain record and your first hydro system. Nothing you save is ever taken away.</T></Card>
      <Card><T k="head">Private by design</T><T k="small">No account. No ads. Your garden stays on this phone. Only the forecast, soil readings and your purchase use the internet.</T></Card>
      {pro ? <Button ghost label={`Manage in ${storeName}`} onPress={() => void manage()} /> : <Button ghost label="Restore a purchase" onPress={() => restore().then((ok) => { setPro(ok); setMessage(ok ? "Welcome back." : "No active plan was found."); if (ok) router.back(); }).catch(() => setMessage(`${storeName} could not be reached.`))} />}
      <T k="small">Plans renew automatically until canceled in {storeName}. Cancel at least a day before renewal. There is no lifetime plan.</T>
      <Pressable accessibilityRole="link" onPress={() => void Linking.openURL("https://github.com/HydraCoreSystems/germinote/blob/main/docs/privacy.md")}><T k="small" color={c.frost}>Privacy policy</T></Pressable>
    </Screen>
  );
}
