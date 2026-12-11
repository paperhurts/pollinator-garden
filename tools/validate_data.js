#!/usr/bin/env node
// Checks data.js for mistakes that would break the page or the garden's rules.
// Exit 1 on any error. Warnings print but don't fail.
const { loadData } = require("./load_data");

const D = loadData();
const errors = [], warns = [];
const err = m => errors.push(m), warn = m => warns.push(m);

const TIERS = ["vine", "back", "mid", "front", "ground"];
const LIGHT = ["full", "full-part", "part"];
const WATER = ["low", "moderate", "high"];
const FROST = ["hardy", "dieback", "tender"];
const STATUS = ["planned", "planted", "thriving", "ok", "struggling", "dead", "removed"];
const PROVIDES = ["nectar", "pollen", "seeds", "berries", "fruit", "foliage", "cover"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

if (!DATE.test(D.lastUpdated || "")) err("lastUpdated must be YYYY-MM-DD");

// bed
const b = D.bed || {};
if (!(b.lengthIn > 0)) err("bed.lengthIn must be > 0");
if (!(b.fenceHeightIn >= 0)) err("bed.fenceHeightIn must be >= 0");
if (!Array.isArray(b.stations) || b.stations.length < 2) err("bed.stations needs at least 2 points");
else b.stations.forEach((s, i) => {
  if (!(s.x >= 0 && s.x <= b.lengthIn)) err(`bed.stations[${i}].x outside 0..lengthIn`);
  if (!(s.d > 0)) err(`bed.stations[${i}].d must be > 0`);
});

if (b.paths) {
  if (!(b.paths.fenceIn >= 0)) err("bed.paths.fenceIn must be >= 0");
  (b.paths.crossings || []).forEach((c, i) => {
    if (!(c.x > 0 && c.x < b.lengthIn)) err(`bed.paths.crossings[${i}].x outside the bed`);
    if (!(c.w > 0)) err(`bed.paths.crossings[${i}].w must be > 0`);
  });
}

// yard map
if (D.yard) {
  const y = D.yard;
  if (!(y.widthIn > 0 && y.depthIn > 0)) err("yard.widthIn and yard.depthIn must be > 0");
  if (!(y.bedStartIn >= 0) || y.bedStartIn + b.lengthIn > y.widthIn + 1) warn("yard.bedStartIn puts the bed past the end of the back fence");
  const yids = new Set();
  for (const o of y.objects || []) {
    const where = `yard object "${o.id}"`;
    if (!o.id || yids.has(o.id)) err(`${where}: missing or duplicate id`);
    yids.add(o.id);
    if (!["tree", "structure", "area"].includes(o.kind)) err(`${where}: kind must be tree, structure or area`);
    if (!Number.isFinite(o.u) || !Number.isFinite(o.v)) err(`${where}: u and v must be numbers`);
    if (o.kind === "tree" && !(o.r > 0 && o.hTop > o.hBottom && o.hBottom >= 0)) err(`${where}: needs r > 0 and hTop > hBottom >= 0`);
    if (o.kind === "structure" && !(o.w > 0 && o.d > 0 && o.h > 0)) err(`${where}: needs w, d, h > 0`);
    if (o.kind === "area" && !(o.shape === "circle" ? o.r > 0 : o.w > 0 && o.d > 0)) err(`${where}: needs a size`);
    if (o.density != null && !(o.density >= 0 && o.density <= 1)) err(`${where}: density must be 0..1`);
  }
}

// avoid list: match on genus + species
const avoidKeys = (D.avoid || []).map(a => a.botanical.toLowerCase().split(/[\s/(),]+/).filter(w => w.length > 3).slice(0, 2));
const isAvoided = bot => avoidKeys.find(k => k.every(w => bot.toLowerCase().includes(w)));

// plants
const ids = new Set();
for (const p of D.plants || []) {
  const where = `plant "${p.id}"`;
  if (!p.id || ids.has(p.id)) err(`${where}: missing or duplicate id`);
  ids.add(p.id);
  for (const f of ["common", "botanical", "color"]) if (!p[f]) err(`${where}: missing ${f}`);
  if (!TIERS.includes(p.tier)) err(`${where}: tier must be one of ${TIERS}`);
  if (!LIGHT.includes(p.light)) err(`${where}: light must be one of ${LIGHT}`);
  if (!WATER.includes(p.water)) err(`${where}: water must be one of ${WATER}`);
  if (!FROST.includes(p.frost)) err(`${where}: frost must be one of ${FROST}`);
  if (!Array.isArray(p.heightIn) || p.heightIn.length !== 2 || !(p.heightIn[0] > 0) || p.heightIn[0] > p.heightIn[1]) err(`${where}: heightIn must be [min, max]`);
  if (!(p.spreadIn > 0)) err(`${where}: spreadIn must be > 0`);
  if (!Array.isArray(p.bloom) || p.bloom.some(m => !(m >= 1 && m <= 12))) err(`${where}: bloom months must be 1..12`);
  if (!/^#[0-9a-f]{6}$/i.test(p.color || "")) err(`${where}: color must be #rrggbb`);
  if (typeof p.native !== "boolean") err(`${where}: native must be true/false`);
  (p.provides || []).forEach(x => { if (!PROVIDES.includes(x)) err(`${where}: provides "${x}" not one of ${PROVIDES}`); });
  if (isAvoided(p.botanical)) err(`${where}: ${p.botanical} is on the do-not-plant list`);
  if (!p.native) warn(`${where}: not native (${p.botanical})`);
}

// placements
const pids = new Set();
for (const pl of D.placements || []) {
  const where = `placement "${pl.id}"`;
  if (!pl.id || pids.has(pl.id)) err(`${where}: missing or duplicate id`);
  pids.add(pl.id);
  if (!ids.has(pl.plantId)) err(`${where}: unknown plantId "${pl.plantId}"`);
  if (!STATUS.includes(pl.status)) err(`${where}: status must be one of ${STATUS}`);
  if (!(pl.x >= 0 && pl.x <= b.lengthIn)) err(`${where}: x outside the bed`);
  if (!(pl.y >= 0)) err(`${where}: y must be >= 0`);
  if (pl.planted != null && !DATE.test(pl.planted)) err(`${where}: planted must be YYYY-MM-DD or null`);
  if (["planted", "thriving", "ok", "struggling"].includes(pl.status) && !pl.planted) warn(`${where}: in the ground but no planted date`);
  (pl.log || []).forEach((l, i) => {
    if (!DATE.test(l.date || "")) err(`${where}: log[${i}].date must be YYYY-MM-DD`);
    if (l.status != null && !STATUS.includes(l.status)) err(`${where}: log[${i}].status invalid`);
  });
}

for (const j of D.journal || []) if (!DATE.test(j.date || "")) err(`journal entry "${(j.note || "").slice(0, 30)}": bad date`);
for (const t of D.tasks || []) if (!t.title) err(`task "${t.id}": missing title`);

warns.forEach(w => console.log("warn: " + w));
if (errors.length) { errors.forEach(e => console.error("ERROR: " + e)); process.exit(1); }
console.log(`ok: ${ids.size} plants, ${pids.size} placements, ${(D.tasks || []).length} tasks`);
