/*
  Shared by index.html (the "Export data.js" button) and tools/*.js, so the
  file the page exports and the file the tools write are byte-identical.
  Small arrays and flat objects stay on one line, which keeps git diffs short:
  moving one plant changes one line.
*/
(function (root) {
  const HEADER = `/*
═══════════════════════════════════════════════════════════════════
  GARDEN DATA: the single source of truth for the pollinator garden.
  Schema and field meanings: see README.md → "Data model".

  Edit in the page (index.html), then "Export data.js", replace this
  file with the download, and commit. Or hand-edit and run
  \`node tools/validate_data.js\`.
═══════════════════════════════════════════════════════════════════
*/
`;

  // Keys are quoted so everything after "const GARDEN_DATA =" is strict JSON:
  // importing a data.js file can then parse it instead of running it.
  const key = k => JSON.stringify(k);
  const isPrim = v => v === null || typeof v !== "object";

  function ser(v, ind) {
    ind = ind || "";
    if (Array.isArray(v)) {
      if (!v.length) return "[]";
      if (v.every(isPrim)) return "[" + v.map(x => JSON.stringify(x)).join(", ") + "]";
      const i2 = ind + "  ";
      const items = v.map(x => i2 + ser(x, i2));
      return "[\n" + items.join(",\n") + "\n" + ind + "]";
    }
    if (v && typeof v === "object") {
      const keys = Object.keys(v).filter(k => v[k] !== undefined);
      if (!keys.length) return "{}";
      const flat = keys.every(k => isPrim(v[k]) || (Array.isArray(v[k]) && v[k].every(isPrim)));
      if (flat) {
        const one = "{ " + keys.map(k => key(k) + ": " + ser(v[k], ind)).join(", ") + " }";
        if (one.length + ind.length <= 170) return one;
      }
      const i2 = ind + "  ";
      return "{\n" + keys.map(k => i2 + key(k) + ": " + ser(v[k], i2)).join(",\n") + "\n" + ind + "}";
    }
    return JSON.stringify(v);
  }

  function toDataJs(data) {
    return HEADER + "const GARDEN_DATA = " + ser(data, "") + ";\n";
  }

  // Read a data.js (or plain JSON) file without executing it.
  function parseDataJs(text) {
    const t = String(text).trim();
    if (t.startsWith("{")) return JSON.parse(t);
    const m = t.match(/const\s+GARDEN_DATA\s*=\s*/);
    if (!m) throw new Error("no GARDEN_DATA in this file");
    const body = t.slice(m.index + m[0].length).replace(/;\s*$/, "");
    return JSON.parse(body);
  }

  const api = { ser, toDataJs, parseDataJs, HEADER };
  root.GardenFormat = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
