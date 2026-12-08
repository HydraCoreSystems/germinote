/** Original botanical art, drawn for Germinote. One style: flat gouache shapes, a darker rib line, soft highlight. */
import React from "react";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { Crop } from "../core/crops";
import { Season } from "./theme";

const LEAF = "#5C8A4E", LEAF_D = "#3C6238", LEAF_L = "#86AE6B", SOIL = "#8A6446", STEM = "#4E7A42";

function Leaf({ x, y, a, s = 1, fill = LEAF }: { x: number; y: number; a: number; s?: number; fill?: string }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
      <Path d="M0 0 C 8 -12 26 -14 40 0 C 26 14 8 12 0 0 Z" fill={fill} />
      <Path d="M0 0 C 14 -2 26 -2 38 0" stroke={LEAF_D} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      <Path d="M12 -1 L18 -7 M20 -1 L27 -7 M16 0 L23 6" stroke={LEAF_D} strokeWidth={0.8} fill="none" strokeLinecap="round" opacity={0.7} />
    </G>
  );
}
const Shine = ({ x, y, r = 5 }: { x: number; y: number; r?: number }) => <Ellipse cx={x} cy={y} rx={r * 0.6} ry={r} fill="#FFF7E6" opacity={0.45} transform={`rotate(35 ${x} ${y})`} />;
const Stem = ({ d, w = 3 }: { d: string; w?: number }) => <Path d={d} stroke={STEM} strokeWidth={w} fill="none" strokeLinecap="round" />;
const Calyx = ({ x, y }: { x: number; y: number }) => <Path d={`M${x} ${y - 6} l3 5 8 -2 -6 6 4 6 -9 -4 -9 4 4 -6 -6 -6 8 2 Z`} fill={LEAF_D} />;

function Bloom({ x, y, r, color, petals = 12 }: { x: number; y: number; r: number; color: string; petals?: number }) {
  return (
    <G>
      {Array.from({ length: petals }, (_, i) => <Ellipse key={i} cx={x} cy={y - r * 0.62} rx={r * 0.24} ry={r * 0.48} fill={color} transform={`rotate(${(360 / petals) * i} ${x} ${y})`} />)}
      {Array.from({ length: petals }, (_, i) => <Ellipse key={`i${i}`} cx={x} cy={y - r * 0.36} rx={r * 0.14} ry={r * 0.28} fill="#FFF2D0" opacity={0.35} transform={`rotate(${(360 / petals) * i + 15} ${x} ${y})`} />)}
      <Circle cx={x} cy={y} r={r * 0.3} fill="#6E4A22" />
      <Circle cx={x - r * 0.07} cy={y - r * 0.08} r={r * 0.12} fill="#E3B23C" />
    </G>
  );
}

function drawing(crop: Pick<Crop, "id" | "motif" | "tint">) {
  const t = crop.tint;
  switch (crop.id) {
    case "pepper": return <><Stem d="M50 8 C 50 18 54 22 52 30" w={5} /><Leaf x={52} y={22} a={-18} s={0.8} /><Path d="M32 32 C 40 24 47 32 52 31 C 60 24 76 30 75 46 C 74 66 68 88 58 86 C 54 85 53 80 50 82 C 46 88 34 90 29 72 C 23 52 22 40 32 32 Z" fill={t} /><Path d="M52 32 C 48 48 48 66 50 80" stroke="#9A5A18" strokeWidth={1.5} fill="none" opacity={0.6} /><Shine x={35} y={48} r={11} /></>;
    case "eggplant": return <><Stem d="M62 8 C 60 14 58 16 58 22" w={5} /><Path d="M58 20 C 74 26 76 50 64 70 C 52 90 24 94 22 74 C 20 58 38 52 44 40 C 48 30 48 20 58 20 Z" fill={t} /><Calyx x={58} y={24} /><Shine x={33} y={70} r={10} /></>;
    case "cucumber": return <><Leaf x={48} y={30} a={-150} s={1.1} fill={LEAF_L} /><Path d="M18 78 C 14 68 56 24 76 20 C 88 18 86 32 78 40 C 60 60 28 90 18 78 Z" fill={t} />{[[34, 68], [46, 56], [58, 46], [68, 34], [40, 70], [62, 36]].map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={1.6} fill="#BFD49A" />)}<Bloom x={80} y={22} r={11} color="#E7B928" petals={5} /></>;
    case "pumpkin": case "winter-squash": case "muskmelon": return <><Stem d="M50 36 C 50 26 54 20 62 18" w={6} /><Leaf x={46} y={34} a={-160} s={1} /><Ellipse cx={32} cy={62} rx={18} ry={25} fill={t} /><Ellipse cx={68} cy={62} rx={18} ry={25} fill={t} /><Ellipse cx={50} cy={62} rx={20} ry={28} fill={crop.id === "muskmelon" ? "#D9A560" : "#E0953A"} /><Path d="M38 40 C 30 54 30 72 38 86 M62 40 C 70 54 70 72 62 86" stroke="#9C5B1E" strokeWidth={1.4} fill="none" opacity={0.55} /><Shine x={42} y={52} r={10} /></>;
    case "watermelon": return <><Path d="M10 40 C 20 88 80 88 90 40 Z" fill={LEAF_D} /><Path d="M15 40 C 25 80 75 80 85 40 Z" fill="#EFE6C4" /><Path d="M20 40 C 30 73 70 73 80 40 Z" fill="#C9473F" />{[[34, 48], [50, 54], [66, 48], [43, 60], [58, 61]].map(([x, y], i) => <Ellipse key={i} cx={x} cy={y} rx={1.8} ry={3} fill="#3B2418" />)}</>;
    case "summer-squash": return <><Leaf x={30} y={40} a={-120} s={1.1} /><Path d="M24 30 C 34 24 40 42 52 52 C 66 62 86 58 84 74 C 82 90 56 90 42 74 C 30 60 16 36 24 30 Z" fill={t} /><Stem d="M24 31 C 20 28 18 24 18 20" w={6} /><Shine x={62} y={70} r={9} /></>;
    case "sweet-corn": return <><Path d="M50 10 C 68 20 70 62 52 84 C 34 62 34 22 50 10 Z" fill={t} />{Array.from({ length: 28 }, (_, i) => <Circle key={i} cx={43 + (i % 4) * 5} cy={26 + Math.floor(i / 4) * 7} r={2.4} fill="#F2CF5B" />)}<Path d="M50 92 C 20 82 24 52 36 34 C 36 60 44 74 52 86 Z" fill={LEAF} /><Path d="M52 92 C 82 80 76 50 64 34 C 66 60 60 76 50 86 Z" fill={LEAF_L} /></>;
    case "carrot": return <><Stem d="M50 36 C 46 24 38 18 32 12 M50 36 C 50 22 52 14 52 6 M50 36 C 56 24 64 20 72 14" /><Leaf x={44} y={26} a={-150} s={0.6} /><Leaf x={56} y={26} a={-30} s={0.6} /><Leaf x={50} y={20} a={-90} s={0.5} /><Path d="M36 36 C 40 30 60 30 64 36 C 62 58 56 78 50 94 C 44 78 38 58 36 36 Z" fill={t} /><Path d="M42 48 h9 M50 62 h8 M45 74 h6" stroke="#9C5B1E" strokeWidth={1.3} strokeLinecap="round" /><Shine x={43} y={46} r={8} /></>;
    case "radish": case "beet": return <><Leaf x={50} y={40} a={-122} s={1} /><Leaf x={50} y={40} a={-62} s={1.05} fill={LEAF_L} /><Leaf x={50} y={40} a={-92} s={0.8} /><Path d="M50 38 C 74 38 78 62 62 74 C 56 79 52 80 50 94 C 48 80 44 79 38 74 C 22 62 26 38 50 38 Z" fill={crop.id === "beet" ? "#8E2F52" : t} /><Shine x={38} y={54} r={8} /></>;
    case "onion": case "leek": return <><Stem d="M50 44 C 46 26 40 18 34 10 M50 44 C 52 24 56 16 62 6 M50 44 C 48 30 50 20 48 8" w={4} />{crop.id === "leek" ? <><Path d="M42 36 h16 v46 c0 6 -16 6 -16 0 Z" fill="#E9E6CF" /><Path d="M42 36 h16 v18 c-5 -5 -11 -5 -16 0 Z" fill={LEAF_L} /></> : <><Path d="M50 40 C 56 50 78 56 76 70 C 74 86 60 88 50 88 C 40 88 26 86 24 70 C 22 56 44 50 50 40 Z" fill="#D9A44A" /><Path d="M50 42 C 38 56 36 72 44 86 M50 42 C 62 56 64 72 56 86" stroke="#9C6A22" strokeWidth={1.2} fill="none" /><Shine x={36} y={66} r={8} /></>}<Path d="M44 87 l-4 7 M50 88 v8 M56 87 l4 7" stroke="#B9A27A" strokeWidth={1.4} strokeLinecap="round" /></>;
    case "pea": case "bush-bean": case "pole-bean": case "okra": return <><Stem d="M18 16 C 40 12 62 18 80 34" /><Leaf x={40} y={16} a={-60} s={0.8} fill={LEAF_L} /><Leaf x={62} y={22} a={-30} s={0.7} />{crop.id === "okra" ? <><Path d="M46 20 C 60 22 58 60 50 88 C 38 62 34 26 46 20 Z" fill={t} /><Path d="M47 24 C 48 46 49 66 50 84" stroke={LEAF_D} strokeWidth={1.4} fill="none" /><Calyx x={47} y={22} /></> : <><Path d="M28 24 C 28 56 44 78 72 88 C 58 66 46 46 36 22 Z" fill={t} /><Path d="M56 24 C 62 46 72 60 86 68 C 80 52 72 38 64 24 Z" fill={LEAF_L} />{crop.id === "pea" && [[36, 40], [43, 54], [52, 68], [61, 78]].map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={4.6} fill="#A8C77E" />)}</>}</>;
    case "sunflower": return <><Stem d="M50 46 C 52 62 48 78 50 94" w={5} /><Leaf x={50} y={72} a={-25} s={0.9} /><Leaf x={49} y={80} a={-160} s={0.85} /><Bloom x={50} y={36} r={34} color="#E5AC1F" petals={18} /><Circle cx={50} cy={36} r={13} fill="#5B3A1C" /></>;
    case "snapdragon": return <><Stem d="M50 94 C 50 70 48 40 50 10" />{[[50, 14, 5], [43, 24, 7], [58, 30, 8], [42, 40, 9], [60, 48, 10], [42, 58, 10]].map(([x, y, r], i) => <G key={i}><Ellipse cx={x} cy={y} rx={r} ry={r * 0.8} fill={t} /><Ellipse cx={x} cy={y + r * 0.35} rx={r * 0.55} ry={r * 0.4} fill="#EBC3D8" /></G>)}<Leaf x={50} y={74} a={-30} s={0.8} /><Leaf x={50} y={82} a={-152} s={0.8} /></>;
    case "sweet-alyssum": return <><Stem d="M50 94 C 46 70 34 56 28 44 M50 94 C 50 66 50 44 50 32 M50 94 C 56 70 68 58 74 46" w={2.4} /><Leaf x={48} y={80} a={-150} s={0.7} /><Leaf x={52} y={76} a={-30} s={0.7} />{[[28, 40], [50, 28], [74, 42]].map(([x, y], j) => <G key={j}>{[[0, 0], [-9, 4], [9, 4], [-4, -8], [6, -7]].map(([dx, dy], i) => <Bloom key={i} x={x + dx} y={y + dy} r={7} color="#E8E4F0" petals={4} />)}</G>)}</>;
  }
  switch (crop.motif) {
    case "fruit": return <><Stem d="M20 12 C 40 14 52 18 54 34 M44 18 C 56 14 70 18 74 30" /><Leaf x={34} y={14} a={150} s={0.9} /><Leaf x={56} y={16} a={-30} s={0.7} fill={LEAF_L} /><Circle cx={46} cy={60} r={27} fill={t} /><Circle cx={76} cy={46} r={14} fill="#D9772F" /><Calyx x={46} y={37} /><Calyx x={75} y={35} /><Shine x={34} y={52} r={10} /></>;
    case "leaf": return <><Leaf x={50} y={88} a={-160} s={1.35} /><Leaf x={50} y={88} a={-20} s={1.35} /><Leaf x={50} y={88} a={-128} s={1.7} fill={LEAF_L} /><Leaf x={50} y={88} a={-52} s={1.7} fill={LEAF_L} /><Leaf x={50} y={88} a={-90} s={1.9} fill={crop.id === "swiss-chard" ? "#6E8A4A" : LEAF} />{crop.id === "swiss-chard" && <Path d="M50 88 V 22 M50 88 L 22 34 M50 88 L 78 34" stroke={t} strokeWidth={4} strokeLinecap="round" />}</>;
    case "brassica": return <><Leaf x={50} y={86} a={-164} s={1.3} fill="#6F9483" /><Leaf x={50} y={86} a={-16} s={1.3} fill="#6F9483" /><Leaf x={50} y={86} a={-130} s={1.3} /><Leaf x={50} y={86} a={-50} s={1.3} />{crop.id === "cabbage" || crop.id === "brussels-sprouts" ? <><Circle cx={50} cy={52} r={27} fill="#9DBA84" /><Path d="M30 44 C 44 60 54 64 70 46 M34 64 C 46 52 60 52 70 64 M50 26 C 40 40 40 54 50 78" stroke={LEAF_D} strokeWidth={1.4} fill="none" opacity={0.6} /></> : <>{[[36, 44], [50, 34], [64, 44], [42, 56], [58, 56], [50, 48]].map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={12} fill={crop.id === "cauliflower" ? "#EFE4C2" : i % 2 ? "#4E7A4E" : "#628C56"} />)}</>}</>;
    case "herb": return <><Stem d="M50 94 C 48 66 52 40 50 14 M50 70 C 40 60 32 50 28 36 M50 62 C 60 54 68 44 72 30" />{[[50, 20, -90], [50, 36, -150], [50, 36, -30], [50, 56, -160], [50, 56, -20], [30, 40, -140], [28, 38, -70], [70, 34, -40], [72, 32, -110], [50, 76, -155], [50, 76, -25]].map(([x, y, a], i) => <Leaf key={i} x={x} y={y} a={a} s={crop.id === "thyme" ? 0.35 : 0.58} fill={i % 3 ? LEAF : LEAF_L} />)}{(crop.id === "chives" || crop.id === "dill") && [[50, 12], [28, 34], [72, 28]].map(([x, y], i) => <Bloom key={i} x={x} y={y} r={9} color={t} petals={10} />)}</>;
    case "bloom": return <><Stem d="M40 94 C 42 70 36 56 34 42 M60 94 C 58 74 68 62 70 54" /><Leaf x={40} y={74} a={-150} s={0.8} /><Leaf x={58} y={80} a={-28} s={0.85} /><Bloom x={36} y={34} r={26} color={t} petals={crop.id === "cosmos" ? 8 : 13} /><Bloom x={72} y={52} r={17} color={crop.id === "marigold" ? "#E5AC1F" : "#D9772F"} petals={11} /></>;
    default: return <><Leaf x={50} y={80} a={-140} s={1.3} /><Leaf x={50} y={80} a={-40} s={1.3} fill={LEAF_L} /><Stem d="M50 92 V 60" /></>;
  }
}

export function Plant({ crop, size = 64, bg }: { crop: Pick<Crop, "id" | "motif" | "tint">; size?: number; bg?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {bg && <Circle cx={50} cy={50} r={50} fill={bg} />}
      <G transform={bg ? "translate(9 9) scale(0.82)" : undefined}>{drawing(crop)}</G>
    </Svg>
  );
}

export function Seedling({ size = 40, stage = 1 }: { size?: number; stage?: 0 | 1 | 2 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Ellipse cx={50} cy={84} rx={30} ry={9} fill={SOIL} />
      {stage === 0 ? <Ellipse cx={50} cy={78} rx={9} ry={6} fill="#C9A66B" transform="rotate(-18 50 78)" /> : <><Stem d="M50 82 C 48 68 52 58 50 46" w={5} /><Leaf x={50} y={48} a={-165} s={0.8} fill={LEAF_L} /><Leaf x={50} y={48} a={-15} s={0.8} fill={LEAF_L} />{stage === 2 && <><Leaf x={50} y={44} a={-120} s={0.9} /><Leaf x={50} y={44} a={-60} s={0.9} /></>}</>}
    </Svg>
  );
}

/** The seasonal header scene: sky, two hills, a furrowed bed and a windowsill row of seedlings. */
export function Scene({ season, width, height = 170 }: { season: Season; width: number; height?: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice">
      <Rect width={400} height={170} fill={season.sky} />
      <Circle cx={262} cy={52} r={24} fill="#F4C64E" opacity={0.95} />
      <Circle cx={262} cy={52} r={34} fill="#F4C64E" opacity={0.22} />
      <Path d="M0 98 C 70 60 130 76 190 96 C 260 66 330 70 400 92 V170 H0 Z" fill={season.far} />
      <Path d="M0 122 C 90 96 170 112 240 124 C 300 108 360 106 400 116 V170 H0 Z" fill={season.near} />
      <Path d="M0 140 C 120 128 280 128 400 140 V170 H0 Z" fill={season.ground} />
      <Path d="M40 170 C 90 150 130 140 190 134 M130 170 C 160 150 190 142 220 134 M260 170 C 250 152 248 142 250 134 M360 170 C 330 150 300 140 280 135" stroke="#000" strokeOpacity={0.12} strokeWidth={3} fill="none" />
      {[236, 270, 304, 338, 372].map((x, i) => (
        <G key={x} transform={`translate(${x} ${112 + (i % 2) * 4})`}>
          <Path d="M-11 18 H11 L8 36 H-8 Z" fill="#B8673F" /><Rect x={-13} y={14} width={26} height={6} rx={2} fill="#CC7B4C" />
          <Stem d="M0 15 C -1 8 1 4 0 -2" w={2.4} /><Leaf x={0} y={0} a={-160} s={0.34 + i * 0.03} fill={LEAF_L} /><Leaf x={0} y={0} a={-20} s={0.34 + i * 0.03} fill={LEAF} />
        </G>
      ))}
    </Svg>
  );
}

/** Roots in a clear reservoir, for the hydro screens. */
export function Reservoir({ size = 96 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M18 46 H82 L76 92 H24 Z" fill="#CFE0E4" /><Path d="M21 60 C 40 55 60 66 79 59 L76 92 H24 Z" fill="#8FB8C6" />
      <Rect x={14} y={40} width={72} height={9} rx={4} fill="#4A5A50" />
      <Path d="M50 46 C 48 62 40 70 38 86 M50 46 C 52 64 50 74 52 88 M50 46 C 58 58 62 70 64 80" stroke="#F4EEDA" strokeWidth={2} fill="none" strokeLinecap="round" />
      <Leaf x={50} y={40} a={-155} s={0.9} /><Leaf x={50} y={40} a={-25} s={0.9} /><Leaf x={50} y={40} a={-115} s={0.95} fill={LEAF_L} /><Leaf x={50} y={40} a={-65} s={0.95} fill={LEAF_L} />
      <Circle cx={32} cy={76} r={2.2} fill="#EEF6F7" /><Circle cx={68} cy={86} r={1.7} fill="#EEF6F7" /><Circle cx={70} cy={70} r={1.4} fill="#EEF6F7" />
    </Svg>
  );
}
