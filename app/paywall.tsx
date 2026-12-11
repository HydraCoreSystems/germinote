import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { ANNUAL_ID, MONTHLY_ID } from "../src/core/plan";
import { canBuy } from "../src/core/pricing";
import { buy, manage, restore, storeName } from "../src/services/iap";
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
  const { pro, setPro, today, plans, plansFailed, reloadPlans } = useStore(), router = useRouter();
  const [pick, setPick] = useState<string>(MONTHLY_ID), [message, setMessage] = useState("");
  useEffect(() => { if (!plans) reloadPlans(); }, []);
  /* only what the store sent. A plan with no store price shows no amount and cannot be bought. */
  const price = (id: string) => plans?.[id] ?? "";
  const ready = canBuy(plans, pick);
  const option = (id: typeof MONTHLY_ID | typeof ANNUAL_ID, name: string, per: string, line: string) => (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: pick === id }} onPress={() => setPick(id)}>
      <Card style={{ borderColor: pick === id ? c.moss : c.line, borderWidth: pick === id ? 2.5 : 1 }}>
        <Row style={{ justifyContent: "space-between" }}><View style={{ flex: 1 }}><T k="head">{name}</T><T k="small">{line}</T></View><View style={{ alignItems: "flex-end" }}><T k="num" color={c.moss}>{price(id) || "Not available"}</T>{price(id) ? <T k="small">{per}</T> : null}</View></Row>
      </Card>
    </Pressable>
  );
  return (
    <Screen back>
      <View style={{ backgroundColor: season(today).sky, borderRadius: 28, paddingVertical: 12 }}>
        <Row gap={0} style={{ justifyContent: "center", alignItems: "flex-end" }}><Plant crop={cropById("lettuce")} size={84} /><Plant crop={cropById("tomato")} size={112} /><Plant crop={cropById("zinnia")} size={84} /></Row>
      </View>
      <View><T k="hero">{pro ? "You have Pro" : "Grow your own starts"}</T><T k="quote">{pro ? "Everything is open. Thank you for growing with Germinote." : "Know exactly when to start, when to harden off and when the cold is coming for the plants you actually have."}</T></View>
      {!pro && <>{option(MONTHLY_ID, "Monthly", "a month", "Start in seed season. Cancel any time.")}{option(ANNUAL_ID, "Annual", "a year", "One payment for the whole year.")}
        <Button label={ready ? `Start Pro for ${price(pick)} ${pick === MONTHLY_ID ? "a month" : "a year"}` : `${storeName} has not sent this price`} disabled={!ready} onPress={() => { setMessage(""); buy(pick).catch(() => setMessage(`${storeName} could not start the purchase. You were not charged.`)); }} />
        {!ready && <T k="small">{plansFailed ? `${storeName} could not be reached, so nothing can be bought right now.` : `Waiting for ${storeName}.`}</T>}
        {plansFailed && <Button ghost label="Try again" onPress={reloadPlans} />}
      </>}
      {message ? <T color={c.berry}>{message}</T> : null}
      <Card>{GAINS.map(([h, b]) => <View key={h} style={{ paddingVertical: 4 }}><T k="head">{h}</T><T k="small">{b}</T></View>)}</Card>
      <Card tone="moss"><T k="head">Free stays useful</T><T k="small">Sow dates for every crop, the season calendar, 50 seed packets, 3 tray maps, reminders, frost and freeze alerts, rain record and your first hydro system. Nothing you save is ever taken away.</T></Card>
      <Card><T k="head">Private by design</T><T k="small">No account. No ads. Your garden stays on this phone. Only the forecast, soil readings and your purchase use the internet.</T></Card>
      {pro ? <Button ghost label={`Manage in ${storeName}`} onPress={() => void manage()} /> : <Button ghost label="Restore a purchase" onPress={() => restore().then((r) => { if (r === "found") { setPro(true); setMessage("Welcome back."); router.back(); } else setMessage(r === "none" ? "No active plan was found for this account." : `${storeName} could not be reached. Nothing changed.`); }).catch(() => setMessage(`${storeName} could not be reached. Nothing changed.`))} />}
      <T k="small">Plans renew automatically until canceled in {storeName}. Cancel at least a day before renewal. There is no lifetime plan.</T>
      <Pressable accessibilityRole="link" onPress={() => void Linking.openURL("https://gatheringmoss.shop/pages/germinote-privacy-policy")}><T k="small" color={c.frost}>Privacy policy</T></Pressable>
    </Screen>
  );
}
