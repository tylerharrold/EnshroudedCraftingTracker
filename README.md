# Ember Ledger

A local-first crafting material tracker for **Enshrouded**. Build a queue of recipes, adjust quantities, and record the materials you already own. Combined totals and gathering progress update automatically.

## Download

For the easiest Windows setup, download the current [Ember Ledger Windows ZIP](https://github.com/tylerharrold/EnshroudedCraftingTracker/releases/latest/download/Ember-Ledger-Windows.zip), extract it, and double-click `Start Ember Ledger.cmd`.

The download is rebuilt automatically whenever the `main` branch is updated.

## Run it

### Easiest Windows option

Double-click `Start Ember Ledger.cmd`. It opens the app and prints both the local and LAN browser addresses. Keep its terminal window open while using the app. If Windows Firewall prompts, allow **Private networks** only.

Plans and inventory are stored per browser, so browsers on two devices do not automatically share progress.

### Other options

Open `index.html` directly for single-device use, or serve the folder with any static file server:

```powershell
python -m http.server 4173
```

Then visit `http://localhost:4173`.

## Included

- Responsive desktop/mobile interface
- Searchable, filterable database of 1,785 recipes and 5,227 ingredient rows
- Combined material totals across crafting plans
- Recursive sub-material breakdown with inventory-aware crafting steps
- Selectable recipe paths when an intermediate item has multiple recipes
- Typeable crafting quantities with optional −/+ controls
- Click-to-cross-off gathering list with inline partial inventory counts
- Local inventory and progress tracking
- Every Flame-strengthening tier through level 9
- Per-altar building-area upgrades through level 4
- Custom recipe creation
- LocalStorage persistence and JSON backup export

## Development

This checkout uses the versioned `.githooks/post-commit` hook. Once enabled through `core.hooksPath`, every successful local commit automatically pushes its current branch to `origin`. If a push cannot complete, the commit remains safely stored locally and Git prints a reminder to push later.

## Refresh game data

The generated database comes from the Official Enshrouded Wiki's structured `Ingredients` table. To refresh it after a game update:

```powershell
python tools/update_recipes.py
```

Recipe and Flame Altar data was refreshed in August 2026. Wiki-derived data is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) and is attributed to the [Official Enshrouded Wiki](https://enshrouded.wiki.gg/). Enshrouded is © Keen Games GmbH; this project is unofficial and unaffiliated.
