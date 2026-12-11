#!/usr/bin/env node
// Rewrite data.js in the canonical format the page exports (stable, short diffs).
//   node tools/format_data.js          rewrite in place
//   node tools/format_data.js --check  exit 1 if data.js isn't formatted
const fs = require("fs");
const { loadData, DATA_PATH } = require("./load_data");
const { toDataJs } = require("../garden-format");

const out = toDataJs(loadData());
const cur = fs.readFileSync(DATA_PATH, "utf8").replace(/\r\n/g, "\n");
if (process.argv.includes("--check")) {
  if (cur !== out) { console.error("data.js is not formatted: run node tools/format_data.js"); process.exit(1); }
  console.log("data.js is formatted");
} else if (cur !== out) {
  fs.writeFileSync(DATA_PATH, out);
  console.log("data.js reformatted");
} else console.log("data.js already formatted");
