import { DEFAULT_LINES } from "./hydro";
import { Batch, State } from "./types";

export const emptyState = (): State => ({ v: 1, site: null, offsets: [], packets: [], tests: [], batches: [], trays: [], successions: [], gauges: [], journal: [], systems: [], lines: DEFAULT_LINES, probe: null, settings: { units: "gal", moon: false, notify: false, chillCrop: "Apple", chillNeed: 800 } });

export const newBatch = (id: string, cropId: string, variety: string, packetId: string | null, sown: string, seeds: number): Batch => ({ id, cropId, variety, packetId, sown, seeds, stage: "sown", germinated: null, sprouted: null, potted: null, potSize: "", hardenStart: null, outside: null, where: "indoors", covered: false, waterEvery: 2, sensitivity: 0, lastWatered: sown, checks: [], harvested: null, harvestNote: "", photos: [], notes: [], systemId: null });
