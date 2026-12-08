# PHASE-B: take canvas out of core (after wave 0)

Phase A built this plugin and left core untouched (arra-oracle-v3 #3137). Phase B removes the feature from core.
Do it only when wave 0 is merged: #3132 (plugin-owned tables), #3133 (`ctx.host`, `timeoutMs`, sdk check), #3134 (plugin pages outside `/map`).
Line numbers are arra-oracle-v3 at `273b762c` (branch `feat/split-canvas-3137`); re-check with `rg` before each edit.

## What phase A decided

- **One scene list, two owners.** This plugin carries FIVE scenes: cube, galaxy, solar, torus, wave (`cv-registry.ts` `OWN_SCENES`). The registry still lists NINE descriptors, because the six URLs must answer as before: the other four (`graph3d`, `map3d`, `map`, `planets`, `VIEW_SCENES`) are owned by the map-views plugin, issue #3144 (W1-views). The list lives in three places today and must change together: `packages/canvas-plugins/src/index.ts:65-80` (the data), `frontend/src/pages/Canvas.tsx:5` (the pills: seven names, two of them `graph3d` and `map3d`), and `cv-registry.ts` here (a copy). When #3144 decides, pick one: (a) the four stay as links, nothing to do; (b) they leave the list, then re-record `tests/golden` (`just golden`) and change core's registry and package in the same PR.
- **`canvas.mjs` shows five pills, not seven.** `graph3d` and `map3d` open an error line pointing at `/map?view=graph3d` and `/map?view=map3d` (`cv-core.mjs` `MOVED`). If #3144 is not merged first, `/canvas?plugin=map3d` stops working at the moment this lands: merge #3144 first, or keep the two pills until it does.
- **`packages/canvas-plugins` and `src/workers/canvas` stay in core.** The Cloudflare worker (`src/workers/canvas/index.ts` 151, `render.ts` 136, deployed by `.github/workflows/deploy-canvas-worker.yml`) imports the package, answers `/api/canvas/plugins`, `/api/canvas/registry` and `/api/plugins/canvas` itself (`index.ts:103`) and is not a plugin surface. `canvas-serve` needs both. The plugin copies the descriptors; `tests/core-parity.test.ts` here fails when the copy drifts from core's routes. Revisit only if the worker moves.
- **`/api/plugins?kind=canvas` is core's route and cannot move.** The plugin offers `GET /api/canvas/metadata` (same bytes, no table write; the key order is `kind, count, plugins, standalone`, found by the live parity test). Core keeps the `kind=canvas` branch as a shim or drops it.

## Checklist

Each box is a change in arra-oracle-v3. Gates: `bunx tsc --noEmit`, `cd frontend && bun run build`, `bun test --isolate tests/build/ tests/http/plugins/ tests/http/menu/ tests/unit/routes/ tests/workers/`.

### Install and prove (before deleting anything)
- [ ] Publish the repo `Soul-Brews-Studio/arra-canvas`; add the index entry; `maw plugin install Soul-Brews-Studio/arra-canvas`.
- [ ] With the plugin installed and core unchanged, curl the 20 URLs in `tests/urls.ts` on a spare port (never :47790) and diff against `tests/golden/answers.json`. Routes of core and plugin collide on the same paths; the loader's order decides who answers, so prove who did (`/api/plugins/canvas/ui/canvas.mjs` is served only by the plugin).
- [ ] Open `/canvas` and each `/canvas?plugin=<scene>`; click every pill; check the console for errors. canvas.mjs is not run in a browser in phase A: only the stand-in DOM test covers it.
- [ ] Check `GET /api/v1/canvas/plugins` still answers (`tests/docs/readme-claims.test.ts:45` pins it): is the `/api/v1` alias applied to plugin-mounted routes?

### Core removals
- [ ] `src/routes/canvas/` (86 lines, 6 files incl. `routes.gen.ts`) and its mount: `src/extensions/canvas/{extension,routes}.ts` (8), `src/extensions/routes.ts:7,31`, `src/extensions/index.ts:11,33`. `ORACLE_DISABLE_EXTENSION=canvas` stops meaning anything: turning the plugin off replaces it (say so in the PR).
- [ ] `src/routes/plugins/canvas-list.ts` (8), `canvas-get.ts` (15), then regenerate `src/routes/plugins/routes.gen.ts` (lines 10-11 and 43-44) with `bun scripts/gen-routes.ts`.
- [ ] `src/routes/plugins/canvas-metadata-db.ts` (82): either keep for `?kind=canvas` or replace the branch at `src/routes/plugins/registry.ts:17,27-30` with a call to the plugin's `metadata` handler; then drop `plugin_metadata` rows with `surface = 'canvas'` (live: 0 rows) and decide with #3132 whether `src/db/plugin-schema.ts` (21) stays (it is generic by name).
- [ ] `src/canvas/` (194, 8 files). `src/canvas/standalone.ts` is used by `canvas-serve`: if `canvas-serve` stays, keep `standalone.ts`, `urls.ts`, `registry.ts` (they re-export the package) and delete `host.ts`, `plugin.ts`, `metadata.ts`, `plugins.ts`, `index.ts` only after `rg "@/canvas"` shows no user.
- [ ] CLI: `src/cli/commands/canvas-plugins.ts` (63) and `src/cli/index.ts:5,11,14,28` move to the plugin's `cliSubcommands` (already declared in `plugin.json`); `canvas-serve.ts` (31, `index.ts:6,15,29`) stays with the worker. First check that something runs plugin `cliSubcommands` (`rg cliSubcommands src/cli` finds no runner today); until it does, do not remove the core command.
- [ ] Studio: `frontend/src/pages/Canvas.tsx` (134), the `Canvas` import and row in `frontend/src/plugins/pages.tsx:7,33`, and `frontend/public/plugins/{cube,galaxy,solar,torus,wave}.mjs` (221). Keep `graph3d.mjs` and `map3d.mjs` (views). `PluginScene.tsx` and `plugins/host` stay.
- [ ] Catalog: delete the `canvas` entry `src/catalog/builtin.ts:63-65`. The plugin's own `plugin.json` replaces it: `pages`, `menu` (memory / Canvas / order 50) and tier `standard` are the same. The description changes on purpose ("Saved canvases" was never true).
- [ ] Menu seed: `src/menu/frontend.ts:7` (the `/canvas` row; `/planets` and `/map` at `:8-9` are the views'). Removing a seed row must not resurrect it: check `menu_items.deleted_at`. Also `src/db/seeders/menu-seeder.ts:133` (`'/map': '#canvas'`) and `src/openapi/index.ts:11` (the `canvas` tag text).
- [ ] `tsconfig.json:26-27` and `packages/canvas-plugins`: stay while the worker does.
- [ ] Docs: `docs/http-api-reference.md:127,130-134`, `docs/PLUGIN-TAXONOMY.md:33-51`; add the `docs/RETIRED.md` row (below).

### Tests
- [ ] Move to the plugin repo (or delete where this repo's `tests/` already covers it): `tests/unit/canvas/{host,metadata,plugin,registry,standalone,urls}.test.ts`, `tests/canvas/phase2.test.ts`, `tests/plugins/canvas-registry.test.ts`, `tests/http/canvas/full-flow.test.ts`, `tests/http/plugins/canvas-metadata-db.test.ts`, `tests/unit/routes/plugins/canvas-metadata.test.ts`, `tests/cli/canvas-plugins/validation.test.ts`. Stay with the worker: `tests/http/canvas-worker.test.ts`, `tests/workers/canvas-*.test.ts`.
- [ ] Edit: `tests/integration/http-contract/clusters.test.ts:53` (drop the `canvas` cluster), `tests/http/errors/route-cluster-error-paths.test.ts:21,74,78`, `tests/docs/readme-claims.test.ts:45`, `tests/e2e/frontend-pages.e2e.ts:33`, `tests/build/route-clusters-mounted.test.ts:57` (drop `'canvas'`), `.github/workflows/test.yml:87` (`tests/canvas/`), `tests/http/menu/{autoload,config,studio-tag}.test.ts` (they use `/canvas` as a sample row, not as a fact about core: swap the sample if the seed row goes).
- [ ] `tests/build/file-size.test.ts`: nothing canvas-specific is in the allowlist.

### Verify on a live server (spare port)
- [ ] Install, open `/canvas` and each scene, curl the 6 URLs plus `/api/canvas/metadata`, run `canvas-plugins`.
- [ ] The saved tab `canvas:/canvas` resolves with the plugin on; with it off the tab is absent, not broken.
- [ ] Core drops about 840 lines (86 routes, 194 `src/canvas`, 8 extension, 105 `routes/plugins/canvas-*`, 94 CLI if both commands move, 134 page, 221 scenes).

### docs/RETIRED.md row (write it in the removal PR)

```
| <date> | canvas: `src/routes/canvas/`, `src/extensions/canvas/`, `src/routes/plugins/canvas-*.ts`, `frontend/src/pages/Canvas.tsx`, 5 scene .mjs, the `canvas` catalog entry | stopped: the routes, page and scenes are served by the installed plugin `canvas` | `git show <last-commit-with-canvas>:<path>` per file; plugin_metadata rows with surface 'canvas' were 0 | `Soul-Brews-Studio/arra-canvas` (same URLs, same bytes: tests/golden) | one owner for the canvas surface; core keeps no feature code for it |
```

## Risks

- Route collision while both exist: the same path is registered by core and by the plugin loader. Prove the answering side before and after each removal.
- `canvas.mjs` has no browser run yet. Its mount contract (`{ name, mount(ctx) }`, `ctx.THREE`, `ctx.el`, `ctx.host.controls`) is read from `PluginScene.tsx`; verify the pills sit in the title row and the scene fills the box.
- The pages `/canvas` and `/canvas?plugin=<scene>` need #3134 (plugin pages outside `/map`); until then they cannot mount.
- The saved-nav migration: tab id `canvas:/canvas` must keep matching the plugin name `canvas`.
