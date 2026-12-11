// Load data.js (a browser script that declares `const GARDEN_DATA`) into Node.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const DATA_PATH = path.join(__dirname, "..", "data.js");

function loadData(file = DATA_PATH) {
  const src = fs.readFileSync(file, "utf8");
  const ctx = {};
  vm.runInNewContext(src + "\n;this.GARDEN_DATA = GARDEN_DATA;", ctx, { filename: file });
  return ctx.GARDEN_DATA;
}

module.exports = { loadData, DATA_PATH };
