#!/usr/bin/env node
// Re-run the page's starter-layout generator against data.js and save it.
// Every *planned* placement is replaced; plants that are in the ground (or
// dead/removed, which keeps their history) are kept and the layout fills
// around them.
//
//   node tools/suggest_layout.js          rewrite data.js
//   node tools/suggest_layout.js --dry    print a summary only
//
// Uses the generator in index.html itself (run in a sandbox), so the page's
// "Suggest a starter layout" button and this tool always agree.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { loadData, DATA_PATH } = require("./load_data");
const { toDataJs } = require("../garden-format");

const D = loadData();
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const page = html.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/\binit\(\);\s*$/, "");

const keep = D.placements.filter(p => p.status !== "planned");
const ctx = { GARDEN_DATA: { ...D, placements: keep }, location: { hash: "" }, console };
vm.runInNewContext(page + `
;globalThis.__layout = (() => { D = JSON.parse(JSON.stringify(GARDEN_DATA)); return suggestLayout(); })();`, ctx);

const fresh = ctx.__layout;
const used = new Set(keep.map(p => p.id));
let n = 0;
const nextId = () => { let id; do id = "p" + String(++n).padStart(3, "0"); while (used.has(id)); return id; };
fresh.forEach(p => { p.id = nextId(); });

const counts = {};
fresh.forEach(p => counts[p.plantId] = (counts[p.plantId] || 0) + 1);
const milk = fresh.filter(p => /^Asclepias/.test(D.plants.find(q => q.id === p.plantId).botanical)).length;
console.log(`${fresh.length} planned plants (${keep.length} kept), ${Object.keys(counts).length} species, ${milk} milkweeds`);
console.log(Object.entries(counts).map(([k, v]) => `${v}× ${k}`).join(", "));

if (!process.argv.includes("--dry")) {
  D.placements = keep.concat(fresh);
  fs.writeFileSync(DATA_PATH, toDataJs(D));
  console.log("data.js updated");
}
