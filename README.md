# Pollinator Garden

A designer and tracker for a native pollinator bed: a 56 ft strip along a
west-facing back fence in North-central Florida (zone 9a), on the old rabbit
hutch ground, 6–10 ft deep. Plan it, plant it, then track what thrives, what
struggles, and what to water. It's built the same way as filament-tracker: one
HTML page, one data file, no build step.

**Live:** <https://toys.paperhurts.com/pollinator-garden/>

## Use it

- **Online:** <https://toys.paperhurts.com/pollinator-garden/>. Each browser keeps
  its own edits until you export.
- **Double-click `index.html`.** That's it.
- Or serve it (for the Claude browser pane, or a phone on the network):
  `node tools/serve.mjs` → <http://127.0.0.1:5200/>. Set `HOST=0.0.0.0` to let
  other devices on the network reach it. Port 5200 is registered in
  server-start's port registry.

### Tabs

| Tab | What it does |
|---|---|
| **Design** | A plan view drawn to scale (1 unit = 1 inch), split into two rows so 56 ft fits. Click a plant on the left, then click the bed to place it. Drag to move. Below it: the bed as seen from the yard (checks your tall-to-short layering) and **design checks**: crowding, a taller plant in front of a shorter one, too little sun, bloom gaps, thirsty plants next to dry-lovers, and anything on the do-not-plant list. |
| **Yard** | The whole lot, north up like a satellite view: the house, patio, gravel strip, trampoline, the bed, and the neighbor trees beyond the back fence. Drag anything to move it; click it to set its size, height, and how dense its shade is. Add trees, buildings, a pond, or a bird enclosure. Overlays show **hours of sun** across the yard for any date, or **shadows** at any time of day. |
| **Month slider** (header) | Recolors everything by what's in bloom that month. ▶ plays the year. |
| **Bloom calendar** | Species × month grid, with the number in flower each month. |
| **Sun & shade** | Shade on the bed at any date and time, plus hours of direct sun by distance from the fence through the year. It counts the fence, the trees and the buildings on the Yard tab. |
| **Tracker** | Planned, in ground, thriving, struggling and lost counts, survival rate, and spend. A **watering today** list based on how long each plant has been in the ground. A table of every plant. |
| **Plants** | The catalog, the do-not-plant list, and a form to add plants (checked against the do-not-plant list). |
| **Sanctuary** | Live checklists for NWF Certified Wildlife Habitat, Monarch Watch Waystation, and the Xerces pledge, plus habitat features and practices to tick off and application status. |
| **Tasks & journal** | To-dos (soil test, measurements…) and a dated garden journal. |
| **Settings** | Bed length, depth measurements, fence, soil test results, export and import. |

### Saving

Edits save in your browser (localStorage) as you work. To keep them in git:
**Export data.js** (banner or Settings), replace `data.js` in the repo with
the download, and commit. The browser copy remembers a fingerprint of the
`data.js` it came from. When the file changes (a commit from another machine,
a tool run), a browser with nothing unexported quietly loads the new file. A
browser that has unexported edits asks which one to keep.

It installs as an app: **Add to Home Screen** on iPhone, or **Install** in
Chrome or Edge.

## Data model (`data.js`)

`GARDEN_DATA` is the single source of truth. Units are inches; months are
1–12.

- **`bed`**: `lengthIn`; `paths` (`fenceIn`, the width of a stepping-stone
  path along the fence, and `crossings [{x, w}]` running from it to the yard;
  the layout keeps plants off them); `stations` (`[{x, d}]`, the bed depth `d` at
  distance `x` along the fence, smoothly interpolated); `fenceHeightIn`,
  `fenceType` (`solid` | `chain-link` | `picket`; chain-link casts no shade
  in the model), `fenceMaterial`; `fenceFacing` (compass bearing the bed
  faces, 270 = west); `northAt` (`left`/`right` when standing in the yard
  facing the fence); `latitude` (for the sun model only); `irrigation`;
  `soil` (`texture`, `history`, `testDate`, `results`).
- **`plants`**: the catalog.
  `id, common, botanical, tier (vine|back|mid|front|ground), heightIn [min,max],
  spreadIn, bloom [months], color, colorName, light (full|full-part|part),
  water (low|moderate|high, once established), native, nativeNote?,
  pollinators [bees|butterflies|hummingbirds|moths],
  provides [nectar|pollen|seeds|berries|fruit|foliage|cover],
  hostFor [caterpillars], frost (hardy|dieback|tender), notes, cautions`.
- **`avoid`**: plants not to plant (`common, botanical, why`). The validator and
  the add-plant form both refuse catalog entries whose genus and species
  match.
- **`placements`**: plants in the bed.
  `id, plantId, x (along the fence from the left end), y (out from the fence),
  status (planned|planted|thriving|ok|struggling|dead|removed), planted
  (YYYY-MM-DD), source, cost, notes, log [{date, status|null, note}]`.
  Changing a status in the page adds a log line automatically. Set a lost
  plant to **dead** rather than deleting it, so the survival rate and its
  history stay honest.
- **`yard`**: `widthIn` (along the back fence), `depthIn` (fence to house),
  `bedStartIn` (where the bed's x = 0 sits along the fence), `note`, and
  `objects`. These are in the *yard frame*: `u` along the fence (same direction
  as the bed's `x`), `v` out from the fence (same as the bed's `y`; negative is
  beyond the fence). Each object has `id, kind, name, u, v, notes` and:
  - `tree`: `r` (canopy radius), `hBottom`, `hTop`, `density` (0–1, the share
    of sunlight the canopy blocks), `owner`.
  - `structure`: `w` (along the fence), `d`, `h`, `density` (1 solid, about
    0.25 for an aviary's mesh), `planned` (planned ones cast no shade yet).
  - `area`: `surface` (patio, gravel, pond, lawn, mulch, trampoline, garden,
    other), `shape` (`rect` uses `w`/`d`, `circle` uses `r`), `planned`.
    A pond that isn't planned counts as the NWF water source.
- **`sanctuary`**: `features` and `practices` (booleans), and
  `applications [{program: nwf|waystation|xerces, status, date, ref}]`.
- **`journal`** `[{date, note, tags}]` and **`tasks`** `[{id, title, done, due, notes}]`.

## Checks

| Command | Catches |
|---|---|
| `node tools/validate_data.js` | Bad data: unknown plant ids, out-of-range months, missing fields, **any catalog plant on the do-not-plant list**. Non-natives are warned. |
| `node tools/format_data.js --check` | `data.js` not in the exact format the page exports (run without `--check` to fix it). Keeps diffs to one line per plant. |
| `node tools/check_page.js` | A syntax error in the page script (which would blank the page). |

`python tools/mkicons.py` (needs Pillow) redraws the home-screen icons in
`icons/` from the favicon's flower mark. It also redraws `og-image.jpg`, the
link preview, from the current plan in July bloom. Re-run it after big design
changes so shared links show the real garden.

`node tools/suggest_layout.js` re-runs the page's starter-layout generator and
writes it into `data.js`. It replaces every *planned* plant and keeps anything
already in the ground. Use `--dry` to preview the counts.

CI runs all three on every push and PR.

## Choices worth knowing

- **Natives only, no invasives.** The one exception in the catalog is magenta
  bougainvillea, flagged *container only*. It isn't native and isn't
  invasive, but a Gainesville freeze kills it in the ground. Keep it in a big
  pot and roll it into the garage on freeze nights.
- **The "cassia" along the fence is native senna** (privet senna, Maryland
  senna). The cassia nurseries usually sell, *Senna pendula*, is on Florida's
  invasive list. Privet senna is at its cold edge here, so expect freeze
  dieback in a hard winter; Maryland senna is the hardier backup.
- **Milkweed, lots of it.** Five native species (butterfly milkweed in orange
  and yellow, swamp, whorled, pinewoods), and the starter plan has 28
  plants. That's enough for a Monarch Waystation (10+ plants, 2+
  species). Never tropical milkweed.
- **Deep bed, so paths.** You can reach about 2½–3 ft into a bed. A 1½ ft
  stepping-stone path runs along the fence (for the vines, the back row, and
  fence repairs), with crossings every ~19 ft, so every plant is within reach.
  Change or remove them in Settings.
- **Sun is modeled, not guessed.** For every 5-minute step of the day the
  page traces a ray from the ground toward the sun. It checks the back fence
  and each tree canopy (an ellipsoid; dappled shade blocks only its
  `density`) and building (a box). The yard's sizes start as estimates from a
  satellite view, so measure and fix them.
- **West-facing.** The fence shades the bed in the morning, then it bakes all
  afternoon. Tall plants at the back can't shade the short ones, because the
  hot sun comes from the yard side.
- **Sandy soil.** Dry-loving natives (butterfly milkweed, blanketflower,
  garberia, horsemint) will love it. The few thirsty plants (swamp milkweed,
  scarlet rosemallow) need a hose nearby; the design checks flag them.

## Sources

- UF/IFAS EDIS [EP391](https://edis.ifas.ufl.edu/publication/EP391), *Establishing Shrubs in Florida Landscapes* (watering schedule).
- UF/IFAS [Extension Soil Testing Laboratory](https://soilslab.ifas.ufl.edu/extension-soil-testing-laboratory), form SL136.
- Florida Invasive Species Council (formerly FLEPPC) [plant list](https://www.floridainvasives.org/).
- FNPS [plant database](https://www.fnps.org/plants) and the [Atlas of Florida Plants](https://florida.plantatlas.usf.edu/) for native status and range.
- [NWF Certified Wildlife Habitat](https://www.nwf.org/CERTIFY), [Monarch Watch Waystations](https://monarchwatch.org/waystations/), [Xerces pledge](https://xerces.org/pollinator-conservation/pollinator-protection-pledge).

## Publishing

Merging to `main` does not publish by itself. The toys site rebuilds daily and picks up `main` then; to
publish now, run:

```
gh workflow run deploy.yml -R paperhurts/toys
```
