import { Day, addDays, diffDays } from "./date";
import { HydroSystem, Line, SystemType } from "./types";

export const SYSTEMS: Record<SystemType, { name: string; blurb: string; changeEvery: number; pump: boolean }> = {
  dwc: { name: "Deep water culture", blurb: "Roots hang in aerated solution. Keep the air pump running.", changeEvery: 14, pump: true },
  nft: { name: "Nutrient film", blurb: "A thin stream runs past the roots. A stopped pump is an emergency.", changeEvery: 10, pump: true },
  kratky: { name: "Kratky", blurb: "No pump. The falling water leaves air roots above it.", changeEvery: 28, pump: false },
  ebb: { name: "Ebb and flow", blurb: "The tray floods and drains on a timer.", changeEvery: 14, pump: true },
  drip: { name: "Drip", blurb: "Emitters feed each pot and the runoff returns.", changeEvery: 10, pump: true },
};

type Band = { ec: [number, number]; ph: [number, number]; dli: [number, number]; days: number };
type Target = { name: string; seedling: Band; veg: Band; fruit?: Band };
const b = (ec: [number, number], ph: [number, number], dli: [number, number], days: number): Band => ({ ec, ph, dli, days });
export const TARGETS: Record<string, Target> = {
  lettuce: { name: "Lettuce", seedling: b([0.5, 0.8], [5.5, 6.5], [6, 12], 21), veg: b([0.8, 1.2], [5.5, 6.5], [12, 17], 999) },
  basil: { name: "Basil", seedling: b([0.6, 1.0], [5.5, 6.5], [6, 12], 21), veg: b([1.0, 1.6], [5.5, 6.5], [14, 18], 999) },
  tomato: { name: "Tomato", seedling: b([1.5, 2.0], [5.5, 6.5], [6, 12], 35), veg: b([1.8, 2.5], [5.5, 6.5], [20, 30], 65), fruit: b([2.0, 3.5], [5.5, 6.5], [20, 30], 999) },
  cucumber: { name: "Cucumber", seedling: b([1.0, 1.7], [5.5, 6.0], [6, 12], 21), veg: b([1.7, 2.2], [5.5, 6.0], [15, 25], 45), fruit: b([1.7, 2.5], [5.5, 6.0], [20, 30], 999) },
  pepper: { name: "Pepper", seedling: b([1.0, 1.8], [5.8, 6.6], [6, 12], 42), veg: b([1.8, 2.2], [5.8, 6.6], [20, 30], 80), fruit: b([1.8, 2.8], [5.8, 6.6], [20, 30], 999) },
  strawberry: { name: "Strawberry", seedling: b([0.8, 1.2], [5.5, 6.2], [6, 12], 35), veg: b([1.8, 2.2], [5.5, 6.2], [12, 17], 999) },
  kale: { name: "Kale", seedling: b([0.8, 1.2], [5.5, 6.5], [6, 12], 21), veg: b([1.6, 2.5], [5.5, 6.5], [12, 17], 999) },
  spinach: { name: "Spinach", seedling: b([0.8, 1.2], [5.5, 6.6], [6, 12], 21), veg: b([1.8, 2.3], [5.5, 6.6], [12, 17], 999) },
};
export const targetKey = (cropId: string) => (TARGETS[cropId] ? cropId : "lettuce");

/** Stage and targets follow the plant's age from sowing. */
export function stageFor(cropId: string, sown: Day, today: Day) {
  const t = TARGETS[targetKey(cropId)], age = Math.max(0, diffDays(sown, today));
  const stage = age <= t.seedling.days ? "Seedling" : t.fruit && age > t.veg.days ? "Fruiting" : "Vegetative";
  const band = stage === "Seedling" ? t.seedling : stage === "Fruiting" ? t.fruit! : t.veg;
  return { stage, band, age };
}

export const DEFAULT_LINES: Line[] = [
  { id: "three", name: "Three part, starting rates", parts: [{ name: "Silica", mlPerGal: 2 }, { name: "Cal mag", mlPerGal: 3 }, { name: "Micro", mlPerGal: 7.5 }, { name: "Grow", mlPerGal: 7.5 }, { name: "Bloom", mlPerGal: 3.8 }] },
  { id: "two", name: "Two part, starting rates", parts: [{ name: "Part A", mlPerGal: 10 }, { name: "Part B", mlPerGal: 10 }] },
];

export const GAL_PER_L = 0.264172;
export const toGal = (v: number, unit: "gal" | "L") => (unit === "L" ? v * GAL_PER_L : v);
/** Mixing order is silica first, then cal mag, then the base parts, pH adjuster last. */
export const order = (name: string) => (/silic/i.test(name) ? 0 : /cal/i.test(name) ? 1 : /ph/i.test(name) ? 9 : 5);
export const MIX_LIMITS = { minGal: 0.1, maxGal: 500 };
/** True for a reservoir size the calculator will work with. */
export const goodSize = (gallons: number) => Number.isFinite(gallons) && gallons >= MIX_LIMITS.minGal && gallons <= MIX_LIMITS.maxGal;
/**
 * Nutrient parts only. A pH adjuster is never dosed by the gallon, because the water and the feed decide how much it takes.
 * A saved line that still carries one is skipped here and the screen tells the grower to adjust by meter.
 */
export function mix(line: Line, gallons: number, strength = 1) {
  if (!goodSize(gallons) || !Number.isFinite(strength) || strength <= 0 || strength > 1) return [];
  return [...line.parts].filter((p) => order(p.name) !== 9 && p.mlPerGal > 0).sort((a, b2) => order(a.name) - order(b2.name)).map((p) => ({ name: p.name, ml: Math.round(p.mlPerGal * gallons * strength * 10) / 10 }));
}
export function overshoot(strength: number, labelEc: number, target: [number, number]) {
  const est = Math.round(strength * labelEc * 10) / 10;
  return est > target[1] ? `This mix should land near EC ${est}, above your target of ${target[1]}. Cut the strength to about ${Math.floor((target[1] / labelEc) * 100)} percent.` : null;
}

export function drift(s: HydroSystem, band: { ec: [number, number]; ph: [number, number] }): { title: string; cause: string }[] {
  const last = s.readings[s.readings.length - 1], out: { title: string; cause: string }[] = [];
  if (!last) return out;
  const prev = s.readings[s.readings.length - 2];
  const ec = s.ecTarget ?? band.ec;
  if (last.ec > ec[1]) out.push({ title: `EC high at ${last.ec}`, cause: "The plants are drinking water faster than food. Top up with plain water." });
  if (last.ec < ec[0]) out.push({ title: `EC low at ${last.ec}`, cause: prev && last.topUpGal > 0 ? "Plain water top ups have thinned the mix. Top up with nutrient solution." : "The plants are eating well. Add solution at half to full strength." });
  if (last.ph > band.ph[1]) out.push({ title: `pH high at ${last.ph}`, cause: "Normal as plants feed, or hard top up water. Lower with a little pH down." });
  if (last.ph < band.ph[0]) out.push({ title: `pH low at ${last.ph}`, cause: "Often ammonium uptake or the start of root trouble. Check root smell, then raise gently." });
  return out;
}

export function reservoir(s: HydroSystem, today: Day) {
  const due = addDays(s.lastChange, s.changeEvery);
  const added = s.readings.filter((r) => r.day >= s.lastChange).reduce((n, r) => n + r.topUpGal, 0);
  return { due, days: diffDays(today, due), added: Math.round(added * 10) / 10, replaced: added >= s.gallons };
}

export const waterNote = (f: number) => (f > 75 ? "Too warm. Roots lose oxygen and rot gets a foothold. Chill or shade the reservoir." : f >= 65 && f <= 72 ? "In the sweet spot of 65 to 72 degrees." : f < 65 ? "On the cool side. Growth will slow below 65 degrees." : "Slightly warm. Aim for 65 to 72 degrees.");
export const AIR_GAP = "Kratky air gap rule: once roots have grown into the air, never refill above them. If you must add water, stop below the white air roots.";

/** Daily light integral in mol per square meter, from light at the canopy. */
export const dli = (ppfd: number, hours: number) => Math.round(((ppfd * hours * 3600) / 1e6) * 10) / 10;
/** Rough canopy light from lamp watts and height for a typical LED bar fixture. */
export const estimatePpfd = (watts: number, heightIn: number, sqft: number) => Math.round(((watts * 2.2) / (Math.max(sqft, 1) * 0.0929)) * Math.min(1, 12 / Math.max(heightIn, 6)) * 0.8);

export function vpd(tempF: number, rh: number) {
  const c = ((tempF - 32) * 5) / 9;
  const leaf = c - 2;
  const svp = (t: number) => 0.6108 * Math.exp((17.27 * t) / (t + 237.3));
  return Math.max(0, Math.round((svp(leaf) - svp(c) * (rh / 100)) * 100) / 100);
}
export const VPD_BANDS = { Propagation: [0.4, 0.8], Vegetative: [0.8, 1.2], "Flowering and fruiting": [1.2, 1.6] } as const;
export const vpdBand = (stage: string): keyof typeof VPD_BANDS => (stage === "Seedling" ? "Propagation" : stage === "Fruiting" ? "Flowering and fruiting" : "Vegetative");
export function vpdAdvice(v: number, band: keyof typeof VPD_BANDS) {
  const [lo, hi] = VPD_BANDS[band];
  return v < lo ? "Air is too damp. Run exhaust or warm the space a little." : v > hi ? "Air is too dry. Add humidity or lower the temperature." : "Right in range.";
}

export const WATCH = [
  { what: "Root color and smell", signs: "Healthy roots are white or cream and smell fresh, like rain.", steps: ["Look weekly", "Brown tips from nutrient stain are normal if firm"] },
  { what: "Root rot", signs: "Brown, slimy roots and a sour or swampy smell.", steps: ["Cool the water below 72", "Add more air", "Trim dead roots and change the reservoir", "Clean the system and use a labeled beneficial or peroxide product"] },
  { what: "Algae", signs: "Green film on lids, media or channels.", steps: ["Block every bit of light from the solution", "Wipe surfaces at the next change", "Clean the whole system between crops"] },
  { what: "Fungus gnats", signs: "Small black flies over damp media.", steps: ["Let the top of the media dry", "Yellow sticky traps", "Apply BTI to the solution", "Labeled drench as a last step"] },
  { what: "Aphids", signs: "Soft clusters on new growth, sticky leaves.", steps: ["Pinch or rinse them off", "Release lacewings or ladybugs", "Insecticidal soap", "Labeled horticultural oil"] },
  { what: "Spider mites", signs: "Fine stippling and thin webs under leaves.", steps: ["Raise humidity and rinse undersides", "Release predatory mites", "Insecticidal soap every few days", "Labeled miticide"] },
  { what: "Thrips", signs: "Silver scars and black specks on leaves.", steps: ["Blue sticky traps", "Prune damaged leaves", "Predatory mites", "Spinosad as labeled"] },
];
export const kratkyGap = (s: HydroSystem) => s.type === "kratky";
