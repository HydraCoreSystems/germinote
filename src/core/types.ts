import { Day } from "./date";
import { Offset, Site } from "./climate";

export type Packet = { id: string; cropId: string; variety: string; house: string; year: number; qty: number; storage: string };
export type GermTest = { id: string; packetId: string; day: Day; seeds: number; sprouted: number };
export type Stage = "sown" | "germinated" | "potted" | "hardening" | "outside" | "hydro" | "harvested" | "lost" | "closed";
export type Photo = { id: string; uri: string; day: Day; caption: string };
export type Batch = {
  id: string; cropId: string; variety: string; packetId: string | null; sown: Day; seeds: number; stage: Stage;
  germinated: Day | null; sprouted: number | null; potted: Day | null; potSize: string; hardenStart: Day | null; outside: Day | null;
  where: "indoors" | "bed" | "container"; covered: boolean;
  /** Per batch reminder tuning. 0 turns that reminder off. */
  waterEvery: number; sensitivity: -1 | 0 | 1; lastWatered: Day | null; checks: string[];
  harvested: Day | null; harvestNote: string; photos: Photo[]; notes: { day: Day; text: string }[]; systemId: string | null;
};
export type Tray = { id: string; name: string; rows: number; cols: number; cells: (string | null)[] };
export type Succession = { id: string; cropId: string; first: Day; everyDays: number; times: number };
export type RainGauge = { day: Day; inches: number };
export type SystemType = "dwc" | "nft" | "kratky" | "ebb" | "drip";
export type HydroReading = { id: string; day: Day; ec: number; ph: number; waterF: number | null; topUpGal: number };
export type Finding = { id: string; day: Day; what: string; note: string };
export type TentEntry = { id: string; day: Day; tempF: number; rh: number };
export type MixLog = { id: string; day: Day; gallons: number; text: string };
export type Line = { id: string; name: string; parts: { name: string; mlPerGal: number }[] };
export type HydroSystem = {
  id: string; name: string; type: SystemType; gallons: number; cropId: string; batchId: string | null;
  lastChange: Day; changeEvery: number; ecTarget: [number, number] | null; lineId: string;
  lightOn: number; lightHours: number; ppfd: number; pumpOnMin: number; pumpOffMin: number;
  readings: HydroReading[]; findings: Finding[]; tent: TentEntry[]; mixes: MixLog[];
};
export type JournalDay = { day: Day; forecastLow: number | null; actualLow: number | null; actualHigh: number | null; rain: number | null; chill: number; note: string };
export type Settings = { units: "gal" | "L"; moon: boolean; notify: boolean; chillCrop: string; chillNeed: number };
export type State = {
  v: 1; site: Site | null; offsets: Offset[]; packets: Packet[]; tests: GermTest[]; batches: Batch[]; trays: Tray[];
  successions: Succession[]; gauges: RainGauge[]; journal: JournalDay[]; systems: HydroSystem[]; lines: Line[]; probe: { day: Day; f: number } | null; settings: Settings;
};
