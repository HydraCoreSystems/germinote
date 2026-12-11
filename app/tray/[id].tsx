import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import { cropById } from "../../src/core/crops";
import { long } from "../../src/core/date";
import { expectedGermination } from "../../src/core/garden";
import { useStore } from "../../src/state/Store";
import { Plant, Seedling } from "../../src/ui/art";
import { Button, Card, Field, Pill, Pills, Row, Screen, Section, T } from "../../src/ui/kit";
import { c } from "../../src/ui/theme";

export default function TrayMap() {
  const { id } = useLocalSearchParams<{ id: string }>(), { state, update } = useStore(), router = useRouter(), { width } = useWindowDimensions();
  const tray = state.trays.find((t) => t.id === id);
  const [brush, setBrush] = useState<string | null>(null);
  if (!tray) return <Screen back title="Tray not found"><T>It may have been removed.</T></Screen>;
  const live = state.batches.filter((b) => !["harvested", "lost", "closed", "hydro", "outside"].includes(b.stage));
  // Show long trays standing up, so each cell stays big enough to tap.
  const cols = Math.min(tray.rows, tray.cols) <= 4 ? Math.min(tray.rows, tray.cols) : 6;
  const cell = Math.floor((Math.min(width, 560) - 36 - 24 - (cols - 1) * 6) / cols);
  const tall = tray.cells.length / cols > 5 ? Math.round(cell * 0.74) : cell;
  const used = [...new Set(tray.cells.filter(Boolean))].map((b) => state.batches.find((x) => x.id === b)!).filter(Boolean);
  const paint = (i: number) => update((s) => ({ ...s, trays: s.trays.map((t) => (t.id === tray.id ? { ...t, cells: t.cells.map((v, j) => (j === i ? (v === brush ? null : brush) : v)) } : t)) }));

  return (
    <Screen back title={tray.name} sub={`${tray.cells.length} cells, ${tray.cells.filter(Boolean).length} planted. Pick a batch, then tap cells.`}>
      <Pills>
        {live.map((b) => <Pill key={b.id} label={`${cropById(b.cropId).name} ${b.variety}`} on={brush === b.id} onPress={() => setBrush(b.id)} />)}
        <Pill label="Erase" on={brush === null} onPress={() => setBrush(null)} tone="berry" />
      </Pills>
      {live.length === 0 && <Button label="Start a batch first" onPress={() => router.push("/grow")} />}
      <View style={{ backgroundColor: "#4B4F45", borderRadius: 22, padding: 12, flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {tray.cells.map((v, i) => {
          const b = state.batches.find((x) => x.id === v);
          const stage = !b ? null : b.stage === "sown" ? 0 : b.stage === "germinated" ? 1 : 2;
          return (
            <Pressable key={i} accessibilityLabel={`Cell ${i + 1}${b ? `, ${cropById(b.cropId).name}` : ", empty"}`} onPress={() => paint(i)} style={{ width: cell, height: tall, borderRadius: 12, backgroundColor: b ? "#EBDDC0" : "#6A6458", alignItems: "center", justifyContent: "center", borderWidth: 2.5, borderColor: b ? cropById(b.cropId).tint : "#7C766A" }}>
              {b && stage !== null && <Seedling size={tall - 8} stage={stage} />}
            </Pressable>
          );
        })}
      </View>
      <Section title="In this tray">
        {used.map((b) => {
          const crop = cropById(b.cropId), e = expectedGermination(crop, b.sown);
          return (
            <Card key={b.id} onPress={() => router.push(`/batch/${b.id}`)}>
              <Row><View style={{ width: 8, height: 40, borderRadius: 4, backgroundColor: crop.tint }} /><Plant crop={crop} size={40} /><View style={{ flex: 1 }}><T k="head">{crop.name} {b.variety}</T><T k="small">{tray.cells.filter((x) => x === b.id).length} cells. {b.germinated ? `${b.sprouted} of ${b.seeds} up.` : `Sprouts expected by ${long(e.to)}.`}</T></View></Row>
            </Card>
          );
        })}
      </Section>
      <Field label="Tray name" value={tray.name} onChange={(name) => update((s) => ({ ...s, trays: s.trays.map((t) => (t.id === tray.id ? { ...t, name } : t)) }))} />
      <Button ghost label="Remove tray map" onPress={() => { update((s) => ({ ...s, trays: s.trays.filter((t) => t.id !== tray.id) })); router.replace("/grow"); }} />
    </Screen>
  );
}
