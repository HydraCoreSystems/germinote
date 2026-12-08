import React from "react";
import Svg, { Circle, Path, Rect, Text as S } from "react-native-svg";
import { short } from "../core/date";
import { c, font } from "./theme";

/** Readings against the target band. */
export function BandChart({ points, band, width, label }: { points: { day: string; v: number }[]; band: [number, number]; width: number; label: string }) {
  const h = 132, last = points.slice(-14);
  const all = [...last.map((p) => p.v), ...band];
  const lo = Math.min(...all) - 0.3, hi = Math.max(...all) + 0.3;
  const y = (v: number) => 12 + (1 - (v - lo) / (hi - lo)) * (h - 36);
  const x = (i: number) => 30 + (last.length < 2 ? 0 : (i / (last.length - 1)) * (width - 46));
  return (
    <Svg width={width} height={h} accessibilityLabel={`${label} readings against target ${band[0]} to ${band[1]}`}>
      <Rect x={30} y={y(band[1])} width={width - 46} height={Math.max(2, y(band[0]) - y(band[1]))} fill={c.mossSoft} rx={6} />
      {band.map((v) => <S key={v} x={0} y={y(v) + 4} fontSize={11} fill={c.soft} fontFamily={font.medium}>{v}</S>)}
      {last.length > 1 && <Path d={last.map((p, i) => `${i ? "L" : "M"}${x(i)} ${y(p.v)}`).join(" ")} stroke={c.frost} strokeWidth={2.5} fill="none" strokeLinejoin="round" />}
      {last.map((p, i) => <Circle key={i} cx={x(i)} cy={y(p.v)} r={4} fill={p.v < band[0] || p.v > band[1] ? c.berry : c.frost} />)}
      {last.length > 0 && <><S x={30} y={h - 6} fontSize={11} fill={c.soft} fontFamily={font.body}>{short(last[0].day)}</S><S x={width - 16} y={h - 6} fontSize={11} fill={c.soft} textAnchor="end" fontFamily={font.body}>{short(last[last.length - 1].day)}</S></>}
    </Svg>
  );
}
