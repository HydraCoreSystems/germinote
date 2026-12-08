import { Crop } from "../core/crops";
import { short } from "../core/date";
import { Range } from "../core/climate";
import { story } from "../core/bridge";
import { performance } from "../core/garden";
import { Window, sowPlan } from "../core/sow";
import { State } from "../core/types";
import { forecastMisses, rainTotals } from "../core/weather";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const page = (title: string, body: string) => `<html><head><meta charset="utf-8"><style>body{font-family:Georgia,serif;color:#223027;margin:28px}h1{margin:0 0 4px}table{width:100%;border-collapse:collapse;font-size:11px}td,th{border-bottom:1px solid #ccc;padding:4px;text-align:left}li{margin:3px 0}</style></head><body><h1>${title}</h1>${body}<p style="font-size:10px;color:#777">Made with Germinote by Gathering Moss</p></body></html>`;
const w = (x: Window | null) => (x ? `${short(x.from)} to ${short(x.to)}` : "");

export function calendarHtml(year: number, spring: Range, fall: Range, crops: Crop[]) {
  const rows = crops.map((c) => { const p = sowPlan(c, spring, fall); return `<tr><td>${c.name}</td><td>${w(p.indoor)}</td><td>${w(p.transplant)}</td><td>${w(p.direct)}</td><td>${w(p.fall)}</td></tr>`; }).join("");
  return page(`${year} season calendar`, `<p>Last spring freeze ${short(spring.early)} / ${short(spring.average)} / ${short(spring.late)}. First fall freeze ${short(fall.early)} / ${short(fall.average)} / ${short(fall.late)}.</p><table><tr><th>Crop</th><th>Sow indoors</th><th>Transplant</th><th>Direct sow</th><th>Fall sow</th></tr>${rows}</table>`);
}

export function recapHtml(s: State, today: string) {
  const year = today.slice(0, 4), batches = s.batches.filter((b) => b.sown.startsWith(year));
  const rain = rainTotals(s.journal, s.gauges, today);
  const list = batches.map((b) => `<h3>${esc(b.variety || b.cropId)}</h3><ul>${story(s, b).map((e) => `<li>${short(e.day)}: ${esc(e.text)}</li>`).join("")}</ul>`).join("");
  const perf = performance(batches, s.packets).map((g) => `<li>${esc(g.house)} ${g.year}: ${g.percent} percent over ${g.seeds} seed</li>`).join("");
  return page(`${year} season recap`, `<p>${batches.length} batches. ${rain.season} inches of rain recorded over ${rain.days} days. ${forecastMisses(s.journal).length} nights when the forecast missed by 5 degrees or more.</p><h2>Seed performance</h2><ul>${perf}</ul>${list}`);
}
