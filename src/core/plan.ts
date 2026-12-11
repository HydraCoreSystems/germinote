/** The free tier and what Pro opens. Saved work is never removed or hidden by a gate. */
export const FREE_PACKETS = 50;
export const FREE_TRAYS = 3;
/** NOT RULED BY PHIL. Placeholder chosen by the builder. Replace this one constant with the ruled number. */
export const FREE_BATCHES = 6;
export const FREE_SYSTEMS = 1;

export const MONTHLY_ID = "com.gatheringmoss.germinote.monthly";
export const ANNUAL_ID = "com.gatheringmoss.germinote.annual";

export type Feature = "records" | "hardening" | "succession" | "math" | "companions" | "journal" | "microclimate" | "moon"
  | "alerts" | "disease" | "soil" | "chill" | "sharpen" | "weatherJournal" | "mixing" | "drift" | "topups" | "dli" | "tent" | "findings" | "history";

export const FEATURE_PITCH: Record<Feature, string> = {
  records: "Germination records show which seed house and which year actually came up for you.",
  hardening: "The hardening off builder writes each day for you and moves it when the forecast turns.",
  succession: "Succession plans keep the harvest coming instead of arriving all at once.",
  math: "Garden math tells you how many seed to start so you are not short in May.",
  companions: "Companion notes help you lay out a bed.",
  journal: "The journal keeps photos and notes, then writes your season recap and a calendar you can print.",
  microclimate: "Microclimate offsets move every date to match your own yard.",
  moon: "The moon view adds phases beside your dates.",
  alerts: "The full alert engine watches wind, heat, rain and disease for what you actually planted.",
  disease: "Disease pressure flags warn of blight and mildew weather with the moves that counter it.",
  soil: "Soil temperature tells you when the ground is truly ready.",
  chill: "Chill hours show whether your fruit trees have had enough winter.",
  sharpen: "In season sharpening reads this year, not just the thirty year average.",
  weatherJournal: "The weather journal keeps forecast against actual, year over year.",
  mixing: "Saved nutrient lines, top up math, overshoot warnings and a mixing log.",
  drift: "Drift alerts name the likely cause before roots suffer.",
  topups: "Top up accounting shows when the reservoir needs a full change.",
  dli: "Light integral estimates tell you if your lamp is enough.",
  tent: "The tent diary flags patterns and tells you what to change.",
  findings: "The findings log remembers what you saw and what worked.",
  history: "Full history follows every plant from seed to harvest.",
};

export const gate = (pro: boolean, count: number, limit: number) => pro || count < limit;

/** A batch is live until it is closed. Closing never deletes anything. */
export const isLive = (b: { stage: string }) => b.stage !== "harvested" && b.stage !== "lost" && b.stage !== "closed";
export const liveCount = (batches: { stage: string }[]) => batches.filter(isLive).length;
/** True when a free grower may start another batch. Closing a batch frees the room. */
export const canStartBatch = (pro: boolean, batches: { stage: string }[]) => gate(pro, liveCount(batches), FREE_BATCHES);
