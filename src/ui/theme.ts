/** One palette, every color with one job. Warm paper, never stark white. */
export const c = {
  paper: "#F3ECDC", card: "#FBF6E9", line: "#E3D8BF",
  ink: "#223027", soft: "#6B6F5E",
  moss: "#3F6B45", mossSoft: "#DCE6CF",      // action and growth
  frost: "#3E6C8A", frostSoft: "#D8E5EA",    // weather and water
  berry: "#A83E32", berrySoft: "#F2D9CF",    // risk
  sun: "#C98A12", sunSoft: "#F6E6BC",        // plan and Pro
};
export const font = { display: "Fraunces_600SemiBold", serif: "Fraunces_500Medium", italic: "Fraunces_400Regular_Italic", body: "Inter_400Regular", medium: "Inter_500Medium", bold: "Inter_600SemiBold" };
export type Season = { name: string; sky: string; far: string; near: string; ground: string; ink: string };
export function season(day: string): Season {
  const m = +day.slice(5, 7);
  if (m === 12 || m <= 2) return { name: "Winter planning", sky: "#CBD9DC", far: "#9DB0A8", near: "#5F7A68", ground: "#EDE7D8", ink: "#223027" };
  if (m <= 5) return { name: "Spring sowing", sky: "#F4E3C4", far: "#B9CB93", near: "#6F9453", ground: "#8A6A45", ink: "#223027" };
  if (m <= 8) return { name: "High summer", sky: "#F7DCA0", far: "#9DB86B", near: "#4F7A3F", ground: "#7A5A38", ink: "#223027" };
  return { name: "Autumn harvest", sky: "#F0CFA6", far: "#C99A55", near: "#9A5B34", ground: "#6B4A32", ink: "#2B261F" };
}
