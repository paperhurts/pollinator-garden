#!/usr/bin/env node
// Syntax-check the inline <script> in index.html (a typo there blanks the whole page).
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (!scripts.length) { console.error("no inline <script> found"); process.exit(1); }
scripts.forEach((src, i) => {
  try { new vm.Script(src, { filename: `index.html <script #${i + 1}>` }); }
  catch (e) { console.error(e.stack.split("\n").slice(0, 3).join("\n")); process.exit(1); }
});
console.log(`ok: ${scripts.length} inline script(s) parse`);
