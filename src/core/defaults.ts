import { DEFAULT_LINES } from "./hydro";
import { Batch, State } from "./types";

export const emptyState = (): State => ({ v: 1, site: null, offsets: [], packets: [], tests: [], batches: [], trays: [], successions: [], gauges: [], journal: [], systems: [], lines: DEFAULT_LINES, probe: null, settings: { units: "gal", moon: false, notify: false, chillCrop: "Apple", chillNeed: 800 } });

export const newBatch = (id: string, cropId: string, variety: string, packetId: string | null, sown: string, seeds: number): Batch => ({ id, cropId, variety, packetId, sown, seeds, stage: "sown", germinated: null, sprouted: null, potted: null, potSize: "", hardenStart: null, outside: null, where: "indoors", covered: false, waterEvery: 2, sensitivity: 0, lastWatered: sown, checks: [], harvested: null, harvestNote: "", photos: [], notes: [], systemId: null });

/** Reads saved data without ever throwing it away: unknown or missing pieces fall back to empty. */
export function readState(text: string | null): State {
  const base = emptyState();
  if (!text) return base;
  const raw = JSON.parse(text) as Partial<State>;
  return { ...base, ...raw, settings: { ...base.settings, ...raw.settings }, lines: raw.lines?.length ? raw.lines : base.lines, v: 1 };
}
