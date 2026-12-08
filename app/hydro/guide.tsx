import React, { useState } from "react";
import { TARGETS, VPD_BANDS, WATCH, vpd } from "../../src/core/hydro";
import { Card, Field, Row, Screen, Section, T } from "../../src/ui/kit";
import { MixCalc } from "../../src/ui/MixCalc";

export default function Guide() {
  const [t, setT] = useState("75"), [rh, setRh] = useState("60");
  return (
    <Screen back title="Hydro bench">
      <Section title="Nutrient mix"><MixCalc /></Section>
      <Section title="VPD">
        <Card>
          <Row><Field label="Air temp F" value={t} onChange={setT} numeric /><Field label="Humidity %" value={rh} onChange={setRh} numeric /></Row>
          <T k="big">{vpd(+t || 0, +rh || 0)} kPa</T>
          {Object.entries(VPD_BANDS).map(([k, v]) => <T key={k} k="small">{k}: {v[0]} to {v[1]}</T>)}
        </Card>
      </Section>
      <Section title="Targets by crop">
        {Object.values(TARGETS).map((x) => <Card key={x.name}><T k="head">{x.name}</T>{([["Seedling", x.seedling], ["Growing", x.veg], ["Fruiting", x.fruit]] as const).map(([n, b]) => b && <T key={n} k="small">{n}: EC {b.ec[0]} to {b.ec[1]}, pH {b.ph[0]} to {b.ph[1]}, light {b.dli[0]} to {b.dli[1]}</T>)}</Card>)}
        <T k="small">Water 65 to 72 degrees. Above 75 invites root rot.</T>
      </Section>
      <Section title="Root health and pest watch (gentlest step first)">
        {WATCH.map((w) => <Card key={w.what}><T k="head">{w.what}</T><T>{w.signs}</T>{w.steps.map((s, i) => <T key={s} k="small">{i + 1}. {s}</T>)}</Card>)}
      </Section>
    </Screen>
  );
}
