# Medieval Dynasty

A browser-based settlement and dynasty management game built with React, TypeScript, and Vite.

## Run locally

1. Install Node.js 20 or newer.
2. Open this folder in a terminal.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the local URL printed by Vite.

To create a production build, run `npm run build`. The output is written to `dist/`.

## Upload to the existing GitHub repository

This ZIP is structured with the repository files at its root.

1. Download and extract the ZIP.
2. Open `https://github.com/Walswick/Medieval-Dynasty`.
3. Back up the current repository contents first.
4. Upload/replace the project files from the extracted folder. Keep the `.github/workflows/deploy.yml` file and the `src/` folder.
5. Commit the changes to the `main` branch.
6. In GitHub, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
7. Open the **Actions** tab and wait for **Deploy Medieval Dynasty** to complete.

The Vite base path is configured for `https://walswick.github.io/Medieval-Dynasty/`.

## Save compatibility

The game continues to use the existing browser storage key `medieval-dynasty-save`. The migration reads the previous prototype's `resources`, `skills`, `built`, `homes`, `population`, founder name, activity, and game-time fields. Previous `food` is migrated to `rawFood`; previous `meals` remain meals. Existing browser saves are not erased by deploying the new site. Back up important saves before testing a new build.

## Current implemented systems

- Versioned save data and migration from the original single-founder save.
- Local settlement inventories, resident population, housing capacity, named specialists, and a collection log.
- Kingdom-wide 1–99 skills and XP progression.
- Manual founder gathering with a spinning gather indicator and assigned villager production for wood, stone, raw food, meat/hides, fish, ore, clay, farming, cooking, and industrial processing.
- Food consumption, meal production, food reserve estimates, and happiness pressure during shortages.
- Housing, resource buildings, workshops, trade buildings, and civic buildings, with timed construction projects that complete while offline.
- Recipe crafting, staffed sawmill/brickyard/mill/charcoal/smelting/tanning/tailoring chains, and permanent tool bonuses from Smithing.
- Timed expeditions with one-time rewards, specialist discoveries, and offline completion.
- Recruitment and specialist encounter events.
- Market exchanges for gold, multiple settlements, and handcart shipments.
- Family members, real-time child life-stage progression, heir selection, and succession.
- A unified offline simulation with a configurable 365-day catch-up ceiling and a 30-minute in-game year.
- Responsive desktop and mobile layouts, plus a GitHub Pages deployment workflow.

## Important scope notes

This is a substantial playable foundation, not yet a fully balanced final release of every design discussed. Construction has timed projects, but crafting recipes still resolve immediately rather than using the full queued production system; storage capacity is displayed but not yet enforced by weighted reservations; shipment routes are manual (automated recurring routes and vehicle upgrades remain); the full multi-stage happiness/health/illness/death model, policy system, complete regional map, combat, and all dynasty Chronicle details still need further implementation and playtesting. Some specialist bonuses are active on gathering and trade, while several profession-specific effects remain to be completed.

The connected economy and progression should be treated as an early playable implementation. Test a fresh save and a migrated save before relying on it as the only copy.

## Playtesting update — December 2026

This version incorporates the latest playtesting changes:

- The founder is a resident in the workforce and can be assigned to ongoing jobs from the Villagers page.
- Resource sites are constructed once per settlement. Gathering jobs have no worker-slot cap.
- The building list reveals a small set of relevant projects as prerequisites are met, and completed one-time projects disappear.
- Expeditions reveal progressively; visible expeditions show their requirements.
- Rare specialist encounters are much less frequent and require an explicit invitation before the specialist joins. Exploration discoveries remain recruitable from the specialist collection.
- The Overview page includes a confirmed **Reset save and start fresh** action for the current browser.

A small founding stockpile is provided so the player can construct the first shelter, woodcutter camp, and quarry before ongoing gathering begins. Existing version 3 saves are migrated to version 4 and retain their settlements and progress; an empty, pre-building first settlement receives the same bootstrap stockpile.
