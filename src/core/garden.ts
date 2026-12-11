import { Crop, cropById } from "./crops";
import { Day, addDays, diffDays, short } from "./date";
import { Batch, GermTest, Packet, Succession } from "./types";

export const germPercent = (t: { seeds: number; sprouted: number }) => (t.seeds > 0 ? Math.round((Math.min(t.sprouted, t.seeds) / t.seeds) * 100) : 0);

export function packetFlags(p: Packet, year: number): string[] {
  const c = cropById(p.cropId), out: string[] = [];
  const age = year - p.year;
  if (age >= c.viability) out.push(`Old seed: test before sowing (good for about ${c.viability} ${c.viability === 1 ? "year" : "years"})`);
  if (p.qty <= 10) out.push("Low stock");
  return out;
}

export const latestTest = (tests: GermTest[], packetId: string) => tests.filter((t) => t.packetId === packetId).sort((a, b) => b.day.localeCompare(a.day))[0] ?? null;

export function seedsToStart(plants: number, percent: number) {
  const rate = Math.max(1, Math.min(100, percent)) / 100;
  const base = Math.ceil(plants / rate - 1e-9);
  const spare = Math.ceil(plants * 0.15 - 1e-9);
  return { seeds: base + spare, why: [`${plants} plants wanted divided by ${Math.round(rate * 100)} percent germination is ${base} seed.`, `Add ${spare} spare (15 percent) for weak seedlings and losses.`, `Start ${base + spare} seed.`] };
}

/**
 * Plants that fit a bed, one method everywhere: a square grid at the crop's spacing, whole plants only.
 * It is an estimate. Edges, paths and trellises change the real number.
 */
export const squareFootCount = (c: Crop, widthFt: number, lengthFt: number) => {
  if (!(widthFt > 0) || !(lengthFt > 0) || !(c.spacing > 0)) return 0;
  return Math.floor((widthFt * 12) / c.spacing + 1e-9) * Math.floor((lengthFt * 12) / c.spacing + 1e-9);
};
/** Square feet each plant takes at its spacing, for showing the crop. */
export const sqFtPerPlant = (c: Crop) => Math.round(((c.spacing * c.spacing) / 144) * 10) / 10;

export function supplies(plants: number, cellsPerTray: number, seeds: number, potInches: number) {
  const trays = Math.ceil(seeds / cellsPerTray);
  const cellQt = trays * (cellsPerTray >= 72 ? 2.2 : cellsPerTray >= 50 ? 2.8 : 3.4);
  const potQt = plants * Math.pow(potInches / 4, 3) * 0.75;
  // One 10 by 20 tray covers about 1.4 square feet; a pot covers its own footprint.
  const shelfSqFt = Math.max(trays * 1.4, (plants * potInches * potInches) / 144);
  return { trays, pots: plants, soilQuarts: Math.ceil(cellQt + potQt), shelfSqFt: Math.ceil(shelfSqFt), shelves: Math.ceil(shelfSqFt / 8) };
}

export const successionDates = (s: Succession): Day[] => Array.from({ length: s.times }, (_, i) => addDays(s.first, i * s.everyDays));

export function expectedGermination(c: Crop, sown: Day) { return { from: addDays(sown, c.germDays[0]), to: addDays(sown, c.germDays[1]) }; }

export const actualDays = (b: Batch) => (b.germinated ? diffDays(b.sown, b.germinated) : null);

export function performance(batches: Batch[], packets: Packet[]) {
  const groups = new Map<string, { house: string; year: number; seeds: number; sprouted: number; batches: number }>();
  for (const b of batches) {
    if (b.sprouted == null) continue;
    const p = packets.find((x) => x.id === b.packetId);
    const house = p?.house || "Unlisted source", year = p?.year ?? +b.sown.slice(0, 4);
    const g = groups.get(`${house}|${year}`) ?? { house, year, seeds: 0, sprouted: 0, batches: 0 };
    g.seeds += b.seeds; g.sprouted += Math.min(b.sprouted, b.seeds); g.batches++;
    groups.set(`${house}|${year}`, g);
  }
  return [...groups.values()].map((g) => ({ ...g, percent: germPercent(g) })).sort((a, b) => b.percent - a.percent);
}

export const DAMPING_CHECKLIST = ["Clean or new cells and a sterile seed mix", "Water from below and let the surface dry a little", "Take the dome off as soon as seedlings show", "Run a small fan on low for airflow", "Keep the mix warm, not soggy", "Pull any collapsed seedling and its soil at once"];
export const TRANSPLANT_CHECKLIST = ["Hardening off finished", "No freeze in the forecast for a week", "Bed or container prepared and watered", "Labels ready", "Plant in the evening or on a cloudy day", "Water in well and shade for two days if hot"];

export function environment(c: Crop, stage: Batch["stage"]) {
  const sprouting = stage === "sown";
  return {
    light: sprouting ? "Light off or on, either is fine until sprouts show. Lettuce and petunia need light to sprout." : `${c.kind === "flower" || c.motif === "fruit" ? "16" : "14"} hours a day, lamp 2 to 4 inches above the leaves for fluorescent, follow the maker's height for LED.`,
    heat: sprouting ? `Hold the mix at ${c.germTemp[0]} to ${c.germTemp[1]} degrees. ${c.germTemp[0] >= 70 ? "Use a heat mat." : "Room temperature is usually enough."}` : "Take the heat mat away. Cooler air, around 60 to 70 degrees, grows sturdier stems.",
    air: sprouting ? "A dome holds humidity until the first sprout, then it comes off." : "Aim for 40 to 60 percent humidity with a gentle fan a few hours a day.",
  };
}

export type Reminder = { batchId: string; kind: "germination" | "water" | "pot" | "harden" | "feed" | "harvest"; due: Day; title: string; why: string };

export function reminders(batches: Batch[], today: Day, rain: { inches48: number } = { inches48: 0 }): Reminder[] {
  const out: Reminder[] = [];
  for (const b of batches) {
    if (b.stage === "harvested" || b.stage === "lost" || b.stage === "closed" || b.stage === "hydro") continue;
    const c = cropById(b.cropId), name = `${c.name} ${b.variety}`.trim();
    if (b.stage === "sown") {
      const e = expectedGermination(c, b.sown);
      out.push({ batchId: b.id, kind: "germination", due: e.from, title: `Check ${name} for sprouts`, why: `Expected ${short(e.from)} to ${short(e.to)}.` });
    }
    if (b.waterEvery > 0) {
      let due = addDays(b.lastWatered ?? b.sown, b.waterEvery);
      let why = `Every ${b.waterEvery} ${b.waterEvery === 1 ? "day" : "days"} for this batch.`;
      // Rain only counts for plants standing in it. A roof means the forecast never cancels water.
      if (b.where !== "indoors" && !b.covered && rain.inches48 >= 0.25) {
        const push = rain.inches48 >= 1 ? 3 : rain.inches48 >= 0.5 ? 2 : 1;
        due = addDays(today > due ? today : due, push);
        why = `${rain.inches48.toFixed(2)} inches of rain fell in the last two days, so watering moved back ${push} ${push === 1 ? "day" : "days"}.`;
      }
      out.push({ batchId: b.id, kind: "water", due, title: `Water ${name}`, why });
    }
    if (b.stage === "germinated" && b.germinated && c.indoor) {
      out.push({ batchId: b.id, kind: "pot", due: addDays(b.germinated, 18), title: `Pot up ${name}`, why: "True leaves are usually out by now." });
      out.push({ batchId: b.id, kind: "feed", due: addDays(b.germinated, 14), title: `Feed ${name} at quarter strength`, why: "Seed mix has little food in it." });
    }
    if (b.outside) out.push({ batchId: b.id, kind: "harvest", due: addDays(c.maturityFrom === "seed" ? b.sown : b.outside, c.maturity[0]), title: `Start checking ${name} for harvest`, why: `${c.maturity[0]} to ${c.maturity[1]} days to maturity.` });
  }
  return out.sort((a, b) => a.due.localeCompare(b.due));
}

export type HardenDay = { day: Day; n: number; hours: number; where: string; held: boolean; note: string; unchecked?: boolean };
/** windMph is the sustained wind; gustMph is the strongest gust. hoursKnown is how many hours of the local day the forecast covers. */
export type DayForecast = { day: Day; low: number; high: number; windMph: number; gustMph?: number; hoursKnown?: number; rain: number };

/** One row per day. A harsh forecast holds the plants at the previous step and adds a day. */
export function hardeningSchedule(c: Crop, start: Day, forecast: DayForecast[]): HardenDay[] {
  const steps: [number, string][] = c.tender === "tender"
    ? [[1, "Full shade, out of wind"], [2, "Shade"], [3, "Shade with an hour of morning sun"], [4, "Morning sun"], [5, "Morning sun"], [6, "Half day sun"], [8, "Sun with afternoon shade"], [10, "Full sun"], [12, "Full sun and breeze"], [24, "Stays out overnight"]]
    : c.tender === "half"
    ? [[2, "Shade"], [3, "Morning sun"], [5, "Morning sun"], [6, "Half day sun"], [8, "Full sun"], [11, "Full sun"], [24, "Stays out overnight"]]
    : [[3, "Morning sun"], [5, "Half day sun"], [8, "Full sun"], [11, "Full sun"], [24, "Stays out overnight"]];
  const floor = c.tender === "tender" ? 50 : c.tender === "half" ? 40 : 32;
  const out: HardenDay[] = [];
  let i = 0, day = start;
  while (i < steps.length) {
    const f = forecast.find((x) => x.day === day);
    const [hours, where] = steps[i];
    let note = "Bring them in before dusk.", held = false;
    if (hours === 24) note = "First night out. Check the low at bedtime.";
    if (f) {
      const overnight = hours === 24 && f.low < floor;
      const hot = f.high >= c.heatMax;
      const harsh = f.windMph >= 25 || f.high < floor || overnight || f.rain >= 1 || hot;
      /* a harsh day always holds the plants in; there is no cap that could push them out into it */
      if (harsh) {
        held = true;
        note = f.windMph >= 25 ? `Wind near ${Math.round(f.windMph)} mph. Keep them sheltered today.` : overnight ? `Low of ${Math.round(f.low)} is too cold to leave them out. Bring them in tonight.` : hot ? `High of ${Math.round(f.high)} is too hot to start sun hours. Keep them in shade or indoors.` : f.rain >= 1 ? `Heavy rain forecast. Keep them under cover.` : `High of only ${Math.round(f.high)}. Hold today.`;
      }
    }
    const unchecked = !f && !held;
    if (unchecked) note = `The forecast does not reach this day. Check the weather first. ${note}`;
    out.push({ day, n: out.length + 1, hours: held ? 0 : hours, where: held ? "Hold indoors" : where, held, note, unchecked });
    if (!held) i++;
    day = addDays(day, 1);
  }
  return out;
}

export function moonPhase(day: Day): { name: string; lit: number; age: number } {
  const known = Date.UTC(2000, 0, 6, 18, 14) / 86400000;
  const now = Date.parse(`${day}T12:00:00Z`) / 86400000;
  const age = (((now - known) % 29.530588) + 29.530588) % 29.530588;
  const names = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
  return { name: names[Math.floor(((age + 1.845) % 29.530588) / 3.691)], lit: Math.round(((1 - Math.cos((2 * Math.PI * age) / 29.530588)) / 2) * 100), age };
}
