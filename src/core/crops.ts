/**
 * The starter crop database. Values are mainstream United States extension and seed trade guidance,
 * rounded to what a home grower can act on. Weeks are measured from the average last spring freeze.
 */
export type Tender = "tender" | "half" | "hardy";
export type Kind = "vegetable" | "herb" | "flower";
export type Motif = "fruit" | "leaf" | "root" | "pod" | "bloom" | "herb" | "vine" | "bulb" | "brassica";
export type Crop = {
  id: string; name: string; kind: Kind; motif: Motif; tint: string; tender: Tender;
  /** Indoor sowing window, weeks BEFORE last freeze: [earliest, latest]. Null when it hates transplanting. */
  indoor: [number, number] | null;
  /** Transplant window, weeks AFTER last freeze (negative means before). */
  transplant: [number, number] | null;
  /** Direct sow window, weeks after last freeze. */
  direct: [number, number] | null;
  germDays: [number, number]; germTemp: [number, number];
  /** Days to maturity, counted from transplant when maturityFrom is "transplant". */
  maturity: [number, number]; maturityFrom: "seed" | "transplant";
  gddBase: number; gddCeil: number;
  spacing: number; perSqFt: number; depth: number; viability: number;
  /** Highest night and day comfort limit in Fahrenheit for heat alerts. */
  heatMax: number;
  fallSow: boolean;
  chill?: number;
  /** A night low at or below this hurts the crop, when its own note states one. Otherwise the class default applies. */
  coldHurts?: number;
  note: string;
};

type Row = [string, string, Kind, Motif, string, Tender, [number, number] | null, [number, number] | null, [number, number] | null,
  [number, number], [number, number], [number, number], "s" | "t", number, number, number, number, number, number, number, 0 | 1, string];

const T = "#C8503C", G = "#4F7A4A", O = "#D98A2B", P = "#8A5A83", Y = "#D9A81F", B = "#5C7C99", R = "#B04A6A";
const rows: Row[] = [
  ["tomato","Tomato","vegetable","fruit",T,"tender",[8,6],[1,4],null,[5,10],[65,80],[60,85],"t",50,86,24,0.25,0.25,4,92,0,"Bury the stem deep at transplant. Roots form all along it."],
  ["pepper","Pepper","vegetable","fruit",O,"tender",[10,8],[2,5],null,[8,20],[75,85],[60,90],"t",52,86,18,1,0.25,3,92,0,"Slow to sprout without bottom heat. A heat mat pays for itself here."],
  ["eggplant","Eggplant","vegetable","fruit",P,"tender",[10,8],[2,5],null,[7,14],[75,85],[65,85],"t",55,90,18,1,0.25,4,95,0,"Hold until nights stay above 55. Cold stalls it for weeks."],
  ["cucumber","Cucumber","vegetable","vine",G,"tender",[4,3],[1,3],[1,6],[3,10],[70,85],[50,70],"s",50,86,12,2,1,5,92,0,"Hates root disturbance. Use a pot you can plant whole."],
  ["summer-squash","Summer squash","vegetable","vine",Y,"tender",[4,3],[1,3],[1,8],[4,10],[70,85],[45,65],"s",50,90,24,0.25,1,4,92,0,"One or two plants feed a household."],
  ["winter-squash","Winter squash","vegetable","vine",O,"tender",[4,3],[1,3],[1,5],[4,10],[70,85],[80,110],"s",50,90,36,0.11,1,4,92,0,"Give vines room and count backward from fall freeze."],
  ["pumpkin","Pumpkin","vegetable","vine",O,"tender",[4,3],[2,4],[2,6],[4,10],[70,90],[90,120],"s",50,90,48,0.06,1,4,92,0,"Count back from the date you want them, not from spring."],
  ["muskmelon","Muskmelon","vegetable","vine",O,"tender",[4,3],[2,4],[2,5],[4,10],[75,90],[70,95],"s",50,90,24,0.25,0.75,5,95,0,"Warm soil first. Black mulch helps in the north."],
  ["watermelon","Watermelon","vegetable","vine",R,"tender",[4,3],[2,4],[2,5],[4,12],[75,90],[70,100],"s",55,95,36,0.11,1,4,100,0,"Needs real heat. Choose short season types up north."],
  ["bush-bean","Bush bean","vegetable","pod",G,"tender",null,null,[1,12],[6,10],[70,80],[50,60],"s",50,86,4,9,1,3,90,1,"Sow into warm soil. Cold wet ground rots the seed."],
  ["pole-bean","Pole bean","vegetable","pod",G,"tender",null,null,[1,8],[6,10],[70,80],[60,75],"s",50,86,6,6,1,3,90,0,"Set the trellis before you sow."],
  ["pea","Pea","vegetable","pod",G,"hardy",null,null,[-6,-2],[7,14],[50,75],[55,70],"s",40,75,2,16,1,3,80,1,"Sow as soon as the soil can be worked."],
  ["sweet-corn","Sweet corn","vegetable","pod",Y,"tender",null,null,[0,8],[6,10],[65,85],[65,95],"s",50,86,12,1,1.5,2,95,0,"Plant in blocks so the wind can pollinate."],
  ["lettuce","Lettuce","vegetable","leaf",G,"half",[7,5],[-3,1],[-4,2],[4,10],[60,70],[45,60],"s",40,75,8,4,0.125,3,80,1,"Seed needs light and will not sprout in hot soil."],
  ["spinach","Spinach","vegetable","leaf",G,"hardy",null,null,[-6,-2],[7,14],[45,70],[40,50],"s",36,75,4,9,0.5,2,75,1,"Bolts with long hot days. Fall crops are often the best."],
  ["swiss-chard","Swiss chard","vegetable","leaf",R,"half",[6,4],[-2,2],[-3,8],[7,14],[55,75],[50,60],"s",40,85,8,4,0.5,4,90,1,"Cut outer stalks and it keeps going."],
  ["kale","Kale","vegetable","leaf",G,"hardy",[6,4],[-4,-1],[-4,2],[5,10],[55,75],[50,65],"s",40,80,18,1,0.25,4,85,1,"Flavor sweetens after frost."],
  ["cabbage","Cabbage","vegetable","brassica",B,"hardy",[8,6],[-4,0],null,[5,10],[55,75],[65,90],"t",40,80,18,1,0.25,4,80,1,"Even water prevents split heads."],
  ["broccoli","Broccoli","vegetable","brassica",G,"hardy",[8,6],[-3,0],null,[5,10],[55,75],[55,80],"t",40,80,18,1,0.25,3,80,1,"Do not let transplants get old in the cell or they button."],
  ["cauliflower","Cauliflower","vegetable","brassica",Y,"half",[8,6],[-2,0],null,[5,10],[60,75],[55,80],"t",40,80,18,1,0.25,4,78,1,"The fussiest brassica. Never let it stall."],
  ["brussels-sprouts","Brussels sprouts","vegetable","brassica",G,"hardy",[8,6],[-3,0],null,[5,10],[55,75],[85,110],"t",40,80,24,0.25,0.25,4,80,1,"Best sown for a fall harvest in most places."],
  ["carrot","Carrot","vegetable","root",O,"half",null,null,[-3,8],[10,21],[55,75],[65,80],"s",40,80,2,16,0.25,3,85,1,"Keep the surface damp until they show."],
  ["beet","Beet","vegetable","root",R,"half",null,null,[-3,8],[5,14],[55,75],[50,65],"s",40,80,4,9,0.5,4,85,1,"Each seed ball gives several sprouts. Thin early."],
  ["radish","Radish","vegetable","root",R,"hardy",null,null,[-5,4],[3,7],[55,80],[22,35],"s",40,80,2,16,0.5,5,80,1,"The fastest reward in the garden."],
  ["onion","Onion","vegetable","bulb",Y,"hardy",[12,10],[-4,-1],[-4,-2],[7,14],[60,75],[90,120],"t",40,85,4,9,0.25,1,90,0,"Seed loses vigor fast. Buy fresh each year."],
  ["leek","Leek","vegetable","bulb",G,"hardy",[12,10],[-2,1],null,[8,14],[60,75],[100,130],"t",40,85,6,4,0.25,2,90,0,"Transplant into deep holes for long white shanks."],
  ["okra","Okra","vegetable","pod",G,"tender",[6,4],[3,5],[3,8],[7,14],[75,90],[55,70],"s",55,95,12,1,0.75,2,100,0,"Soak seed overnight."],
  ["basil","Basil","herb","herb",G,"tender",[8,6],[2,4],[2,8],[5,10],[70,80],[60,75],"s",50,90,10,4,0.125,5,95,0,"Blackens at 40 degrees. Cold hurts it well before frost."],
  ["parsley","Parsley","herb","herb",G,"half",[10,8],[-3,1],[-3,2],[14,28],[60,75],[70,90],"s",40,85,8,4,0.25,2,85,1,"Slow to sprout. Be patient for three weeks."],
  ["cilantro","Cilantro","herb","herb",G,"half",null,null,[-2,8],[7,14],[55,70],[45,60],"s",40,80,4,9,0.5,3,80,1,"Sow every few weeks. It bolts quickly."],
  ["dill","Dill","herb","herb",Y,"half",null,null,[-2,8],[7,21],[60,75],[40,60],"s",40,85,12,1,0.25,3,85,1,"Direct sow. The taproot resents moving."],
  ["chives","Chives","herb","herb",P,"hardy",[10,8],[-3,2],[-3,2],[10,21],[60,70],[80,90],"s",40,85,6,4,0.25,2,90,0,"Comes back for years."],
  ["thyme","Thyme","herb","herb",P,"hardy",[10,8],[0,3],null,[14,28],[65,75],[85,100],"s",40,90,10,1,0.125,3,95,0,"Tiny seed. Press it in and do not bury it."],
  ["oregano","Oregano","herb","herb",G,"half",[10,8],[0,3],null,[10,20],[65,75],[80,90],"s",45,90,12,1,0.125,3,95,0,"Surface sow and keep lightly moist."],
  ["marigold","Marigold","flower","bloom",O,"tender",[8,6],[1,3],[1,6],[4,10],[70,80],[50,65],"s",50,90,10,4,0.25,3,95,0,"Easy and generous. A fine first seed."],
  ["zinnia","Zinnia","flower","bloom",R,"tender",[5,4],[2,3],[1,8],[4,10],[70,85],[60,75],"s",50,92,10,4,0.25,3,95,0,"Direct sowing often catches up to transplants."],
  ["cosmos","Cosmos","flower","bloom",R,"tender",[6,4],[1,3],[1,6],[5,10],[65,80],[60,90],"s",50,90,12,1,0.25,3,95,0,"Rich soil gives leaves, not flowers."],
  ["sunflower","Sunflower","flower","bloom",Y,"half",[4,2],[1,3],[0,6],[7,14],[65,85],[60,100],"s",44,90,12,1,1,4,95,0,"Direct sow for the strongest stems."],
  ["snapdragon","Snapdragon","flower","bloom",P,"hardy",[10,8],[-3,0],null,[10,20],[65,75],[80,110],"t",40,80,8,4,0.0625,3,85,0,"Needs light to germinate."],
  ["petunia","Petunia","flower","bloom",P,"tender",[12,10],[1,3],null,[7,14],[70,80],[70,90],"t",45,90,10,1,0.0625,3,92,0,"Dust fine seed. Surface sow and water from below."],
  ["sweet-alyssum","Sweet alyssum","flower","bloom",B,"half",[8,6],[-1,2],[-2,4],[7,14],[60,75],[55,70],"s",40,85,6,4,0.0625,2,85,0,"Draws hoverflies that eat aphids."],
  ["nasturtium","Nasturtium","flower","bloom",O,"tender",null,null,[0,6],[7,14],[55,70],[50,65],"s",45,85,10,4,0.75,5,85,0,"Poor soil, more flowers."],
];

export const CROPS: Crop[] = rows.map(([id, name, kind, motif, tint, tender, indoor, transplant, direct, germDays, germTemp, maturity, mf,
  gddBase, gddCeil, spacing, perSqFt, depth, viability, heatMax, fall, note]) => ({
  id, name, kind, motif, tint, tender, indoor, transplant, direct, germDays, germTemp, maturity,
  maturityFrom: mf === "t" ? "transplant" : "seed", gddBase, gddCeil, spacing, perSqFt, depth, viability, heatMax, fallSow: !!fall, note,
  coldHurts: id === "basil" ? 40 : undefined,
}));

/** The night low at or below which a planting is worth an alert. The crop's own stated limit wins over its class. */
export const coldLimit = (c: Crop, sensitivity: number) => (c.coldHurts ?? (c.tender === "tender" ? 38 : c.tender === "half" ? 31 : 26)) + sensitivity * 3;

export const cropById = (id: string): Crop => CROPS.find((c) => c.id === id) ?? CROPS[0];

/** Chill hour needs for common fruit and perennials. Variety tags differ, so the grower can edit theirs. */
export const CHILL_CROPS: [string, number][] = [["Apple", 800], ["Pear", 700], ["Sweet cherry", 700], ["Tart cherry", 1000], ["Peach", 750], ["Plum", 700], ["Apricot", 600], ["Blueberry, northern highbush", 800], ["Raspberry", 800], ["Low chill apple", 400]];

/** Traditional companion guidance. Shown with that label because most of it is not controlled research. */
export const COMPANIONS: Record<string, { good: string[]; avoid: string[]; why: string }> = {
  tomato: { good: ["Basil", "Marigold", "Chives", "Carrot"], avoid: ["Cabbage family", "Dill when mature"], why: "Gardeners pair basil and marigold with tomatoes to confuse pests." },
  pepper: { good: ["Basil", "Onion", "Marigold"], avoid: ["Kohlrabi", "Fennel"], why: "Onions are said to discourage aphids." },
  cucumber: { good: ["Bush bean", "Dill", "Nasturtium", "Radish"], avoid: ["Sage", "Potato"], why: "Radish and nasturtium are the old trap crops for beetles." },
  "bush-bean": { good: ["Carrot", "Cucumber", "Marigold"], avoid: ["Onion", "Garlic"], why: "Alliums are said to stunt beans." },
  "sweet-corn": { good: ["Pole bean", "Winter squash"], avoid: ["Tomato"], why: "The Three Sisters planting. Corn and tomato share an earworm." },
  carrot: { good: ["Onion", "Leek", "Lettuce"], avoid: ["Dill"], why: "Onion scent is said to hide carrots from rust fly." },
  lettuce: { good: ["Radish", "Carrot", "Chives"], avoid: ["Parsley close in"], why: "Fast radishes mark the row and loosen the soil." },
  cabbage: { good: ["Dill", "Onion", "Sweet alyssum"], avoid: ["Strawberry", "Pole bean"], why: "Flowering herbs draw insects that hunt caterpillars." },
  broccoli: { good: ["Onion", "Dill", "Sweet alyssum"], avoid: ["Strawberry"], why: "Flowering herbs draw insects that hunt caterpillars." },
  basil: { good: ["Tomato", "Pepper"], avoid: ["Rue"], why: "A kitchen pairing that gardeners have long kept in the bed too." },
  onion: { good: ["Carrot", "Lettuce", "Beet"], avoid: ["Bean", "Pea"], why: "Alliums are said to stunt legumes." },
  pea: { good: ["Carrot", "Radish", "Spinach"], avoid: ["Onion", "Garlic"], why: "Cool season neighbors that finish at similar times." },
};
