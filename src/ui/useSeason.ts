import { useMemo } from "react";
import { Range, frostRange } from "../core/climate";
import { useStore } from "../state/Store";

/** The spring and fall freeze ranges for the season being planned, with the grower's offsets when on Pro. */
export function useSeason(): { year: number; spring: Range; fall: Range } | null {
  const { state, today } = useStore();
  return useMemo(() => {
    if (!state.site) return null;
    const offsets = state.offsets; /* saved offsets keep applying after Pro lapses */
    let year = +today.slice(0, 4);
    const lastFall = frostRange(state.site, year, "fall", "freeze", offsets)!;
    if (today > lastFall.late) year += 1;
    return { year, spring: frostRange(state.site, year, "spring", "freeze", offsets)!, fall: frostRange(state.site, year, "fall", "freeze", offsets)! };
  }, [state.site, state.offsets, today]);
}
