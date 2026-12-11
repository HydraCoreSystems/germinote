import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ANNUAL_ID, MONTHLY_ID } from "./plan";
import { canBuy, planLine } from "./pricing";

describe("prices come only from the store", () => {
  it("shows another currency exactly as the store sent it", () => {
    expect(planLine({ [MONTHLY_ID]: "€4,49", [ANNUAL_ID]: "€27,99" })).toBe("Pro is €4,49 a month or €27,99 a year");
    expect(planLine({ [MONTHLY_ID]: "CA$6.49", [ANNUAL_ID]: "CA$39.99" })).toBe("Pro is CA$6.49 a month or CA$39.99 a year");
  });
  it("names only the plan the store sent when one is missing", () => {
    expect(planLine({ [MONTHLY_ID]: "$4.99" })).toBe("Pro is $4.99 a month");
    expect(planLine({ [ANNUAL_ID]: "$29.99" })).toBe("Pro is $29.99 a year");
    expect(canBuy({ [MONTHLY_ID]: "$4.99" }, ANNUAL_ID)).toBe(false);
    expect(canBuy({ [MONTHLY_ID]: "$4.99" }, MONTHLY_ID)).toBe(true);
  });
  it("states no amount at all when the store failed or has not answered", () => {
    expect(planLine(null)).toBe("Pro prices are shown in Google Play");
    expect(planLine({})).not.toMatch(/\d/);
    expect(canBuy(null, MONTHLY_ID)).toBe(false);
    expect(canBuy({}, ANNUAL_ID)).toBe(false);
  });
  it("has no price typed anywhere in the app source", () => {
    const files = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(n) && !n.includes(".test.") ? [p] : []; });
    const hits: string[] = [];
    for (const f of [...files("src"), ...files("app")]) {
      const text = readFileSync(f, "utf8");
      for (const m of text.matchAll(/[$€£]\s?\d|\b\d+(?:\.\d+)?\s?(?:dollars|bucks)\b|five dollars|half the monthly/gi)) hits.push(`${f}: ${m[0]}`);
    }
    expect(hits).toEqual([]);
  });
});
