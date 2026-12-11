import { ActiveSub, Answer, classify, parseCache, settle } from "./entitlement";

export type Deps = {
  read: () => Promise<string | null>;
  write: (text: string) => Promise<void>;
  /** The store's list of active plans. May throw, or return nothing, when the store cannot be reached. */
  listActive: () => Promise<ActiveSub[] | null | undefined>;
  now: () => number;
};

/**
 * One check of the store. A failed or empty answer never removes a saved purchase on its own.
 * `answered` is false only when the store gave no answer at all.
 */
export async function checkEntitlement(d: Deps): Promise<{ pro: boolean; answered: boolean }> {
  const now = d.now();
  let answer: Answer;
  try { answer = classify(await d.listActive(), now); } catch { answer = { kind: "none" }; }
  const prev = parseCache(await d.read().catch(() => null));
  const { next, pro } = settle(prev, answer, now);
  if (next && next !== prev) await d.write(JSON.stringify(next)).catch(() => undefined);
  return { pro, answered: answer.kind !== "none" };
}
