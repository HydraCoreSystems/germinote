// Compact ZIP centroid table from the BSD licensed "zipcodes" package.
const fs = require("fs"), z = require("zipcodes");
const out = {};
for (const [k, v] of Object.entries(z.codes)) if (/^\d{5}$/.test(k) && v.country === "US" && v.latitude) out[k] = [+v.latitude.toFixed(3), +v.longitude.toFixed(3), `${v.city}, ${v.state}`];
fs.writeFileSync("assets/data/zips.json", JSON.stringify(out));
console.log(Object.keys(out).length, "ZIP codes");
