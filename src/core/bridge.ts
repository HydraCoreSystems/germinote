/** The bridge: a seedling from the planner moves into a hydro system and keeps its whole record. */
import { cropById } from "./crops";
import { Day } from "./date";
import { SYSTEMS, targetKey } from "./hydro";
import { Batch, HydroSystem, State, SystemType } from "./types";

export function newSystem(id: string, type: SystemType, gallons: number, cropId: string, today: Day, name = SYSTEMS[type].name): HydroSystem {
  return { id, name, type, gallons, cropId: targetKey(cropId), batchId: null, lastChange: today, changeEvery: SYSTEMS[type].changeEvery, ecTarget: null, lineId: "two", lightOn: 6, lightHours: 16, ppfd: 220, pumpOnMin: 15, pumpOffMin: 45, readings: [], findings: [], tent: [], mixes: [] };
}

export function graduate(s: State, batchId: string, systemId: string): State {
  const batch = s.batches.find((b) => b.id === batchId);
  if (!batch) return s;
  return {
    ...s,
    batches: s.batches.map((b): Batch => (b.id === batchId ? { ...b, stage: "hydro", systemId, where: "indoors", waterEvery: 0 } : b)),
    systems: s.systems.map((x) => (x.id === systemId ? { ...x, batchId, cropId: targetKey(batch.cropId) } : x)),
    trays: s.trays.map((t) => ({ ...t, cells: t.cells.map((c) => (c === batchId ? null : c)) })),
  };
}

export function harvest(s: State, batchId: string, day: Day, note: string): State {
  return { ...s, batches: s.batches.map((b) => (b.id === batchId ? { ...b, stage: "harvested", harvested: day, harvestNote: note, waterEvery: 0 } : b)), systems: s.systems.map((x) => (x.batchId === batchId ? { ...x, batchId: null } : x)) };
}

/** Closing is free for everyone and keeps the whole record. Harvested, lost and closed batches stop counting toward any limit. */
export function closeBatch(s: State, batchId: string, outcome: "harvested" | "lost" | "closed", day: Day, note: string): State {
  return { ...s, batches: s.batches.map((b): Batch => (b.id === batchId ? { ...b, stage: outcome, harvested: day, harvestNote: note, waterEvery: 0 } : b)), systems: s.systems.map((x) => (x.batchId === batchId ? { ...x, batchId: null } : x)), trays: s.trays.map((t) => ({ ...t, cells: t.cells.map((v) => (v === batchId ? null : v)) })) };
}

export function story(s: State, b: Batch): { day: Day; text: string }[] {
  const p = s.packets.find((x) => x.id === b.packetId), c = cropById(b.cropId);
  const sys = s.systems.find((x) => x.id === b.systemId);
  const out = [{ day: b.sown, text: `Sown: ${b.seeds} seed of ${c.name} ${b.variety}${p ? ` from ${p.house}, ${p.year} packet` : ""}` }];
  if (b.germinated) out.push({ day: b.germinated, text: `Germinated: ${b.sprouted ?? 0} of ${b.seeds}` });
  if (b.potted) out.push({ day: b.potted, text: `Potted up into ${b.potSize || "larger pots"}` });
  if (b.hardenStart) out.push({ day: b.hardenStart, text: "Hardening off began" });
  if (b.outside) out.push({ day: b.outside, text: `Moved outside to the ${b.where}` });
  if (sys) out.push({ day: sys.lastChange, text: `Growing in ${sys.name}` });
  if (b.harvested) out.push({ day: b.harvested, text: `${b.stage === "lost" ? "Lost" : b.stage === "closed" ? "Closed" : "Harvest"}: ${b.harvestNote || "done"}` });
  for (const n of b.notes) out.push({ day: n.day, text: n.text });
  return out.sort((x, y) => x.day.localeCompare(y.day));
}
