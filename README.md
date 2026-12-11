# Pollinator Garden

A designer and tracker for a native pollinator bed: a 56 ft strip along a
west-facing back fence in North-central Florida (zone 9a), on the old rabbit
hutch ground. Plan it, plant it, then track what thrives, what struggles, and
what to water. It's built the same way as filament-tracker: one HTML page, one
data file, no build step.

## Use it

- **Double-click `index.html`.** That's it.
- Or serve it (for the Claude browser pane, or a phone on the network):
  `node tools/serve.mjs` → <http://127.0.0.1:5200/>. Set `HOST=0.0.0.0` to let
  other devices on the network reach it. Port 5200 is registered in
  server-start's port registry.

### Tabs

| Tab | What it does |
|---|---|
| **Design** | A plan view drawn to scale (1 unit = 1 inch), split into two rows so 56 ft fits. Click a plant on the left, then click the bed to place it. Drag to move. Below it: the bed as seen from the yard (checks your tall-to-short layering) and **design checks**: crowding, a taller plant in front of a shorter one, too little sun, bloom gaps, thirsty plants next to dry-lovers, and anything on the do-not-plant list. |
| **Month slider** (header) | Recolors everything by what's in bloom that month. ▶ plays the year. |
| **Bloom calendar** | Species × month grid, with the number in flower each month. |
| **Sun & shade** | The fence's shadow at any date and time, plus hours of direct sun by distance from the fence through the year. Only the fence is modeled (no trees or house). |
| **Tracker** | Planned, in ground, thriving, struggling and lost counts, survival rate, and spend. A **watering today** list based on how long each plant has been in the ground. A table of every plant. |
| **Plants** | The catalog, the do-not-plant list, and a form to add plants (checked against the do-not-plant list). |
| **Sanctuary** | Live checklists for NWF Certified Wildlife Habitat, Monarch Watch Waystation, and the Xerces pledge, plus habitat features and practices to tick off and application status. |
| **Tasks & journal** | To-dos (soil test, measurements…) and a dated garden journal. |
| **Settings** | Bed length, depth measurements, fence, soil test results, export and import. |

### Saving

Edits save in your browser (localStorage) as you work. To keep them in git:
**Export data.js** (banner or Settings), replace `data.js` in the repo with
the download, and commit. If `data.js` changes underneath the browser copy (say
you committed from another machine), the page asks which one to keep.

## Data model (`data.js`)

`GARDEN_DATA` is the single source of truth. Units are inches; months are
1–12.

- **`bed`**: `lengthIn`; `stations` (`[{x, d}]`, the bed depth `d` at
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
- **`sanctuary`**: `features` and `practices` (booleans), and
  `applications [{program: nwf|waystation|xerces, status, date, ref}]`.
- **`journal`** `[{date, note, tags}]` and **`tasks`** `[{id, title, done, due, notes}]`.

## Checks

| Command | Catches |
|---|---|
| `node tools/validate_data.js` | Bad data: unknown plant ids, out-of-range months, missing fields, **any catalog plant on the do-not-plant list**. Non-natives are warned. |
| `node tools/format_data.js --check` | `data.js` not in the exact format the page exports (run without `--check` to fix it). Keeps diffs to one line per plant. |
| `node tools/check_page.js` | A syntax error in the page script (which would blank the page). |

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
  and yellow, swamp, whorled, pinewoods), and the starter plan has 19
  plants. That's enough for a Monarch Waystation (10+ plants, 2+
  species). Never tropical milkweed.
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
