# pollinator-garden

A public repo, published on the toys site at https://toys.paperhurts.com/pollinator-garden/.
Merging to `main` does not publish by itself: the toys site rebuilds daily, or run
`gh workflow run deploy.yml -R paperhurts/toys`. Work on a branch and open a PR.

## Privacy (this repo is public)

- No street address, house number, satellite or map imagery, or photos that
  show the house or the neighbors' yards. The location stays at the level of
  "zone 9a, Alachua County" and `latitude: 29.6`.
- No people's names other than plant and program names. No links to Claude
  sessions.

## Before committing

```
node tools/validate_data.js     # also refuses any plant on the do-not-plant list
node tools/format_data.js       # data.js in the exact format the page exports
node tools/check_page.js        # the page's inline script parses
```

## Rules for the garden itself

- Florida natives preferred. **Never add a species on the `avoid` list or on
  Florida's invasive plant list.** The validator enforces the first; check the
  second (FISC list) before adding anything new.
- Non-natives need a clear reason and `native: false` with a `nativeNote`
  (the bougainvillea is container-only for that reason).
- Keep tracking history honest: lost plants become `dead`, not deleted.
- The local preview is `node tools/serve.mjs` on port 5200, registered in
  `%APPDATA%\server-start\config.toml`.
