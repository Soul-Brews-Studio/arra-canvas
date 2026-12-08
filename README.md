# arra-canvas

Memory > Canvas for arra Studio: five procedural Three.js scenes (cube, galaxy, solar, torus, wave) on one page, and the canvas registry API that lists them. It is the `canvas` plugin: the name, the `/canvas` page and the URLs below are the ones core serves today.

## Install

```
maw plugin install Soul-Brews-Studio/arra-canvas
maw canvas-plugins --help
```

Update: `maw plugin update canvas`

## Quick start

Nothing to configure: the registry is pure data, so the plugin reads no database, no file and no network.

```
curl -s localhost:47778/api/canvas/plugins?kind=three
curl -s localhost:47778/api/canvas/plugins/wave
curl -s localhost:47778/api/canvas/registry
maw canvas-plugins --kind three
open http://localhost:47778/canvas?plugin=galaxy
```

| Surface | What it does |
|---|---|
| `GET /api/canvas/plugins?kind=three\|react` | the registry: `{ plugins, count, kind, standalone }`; a bad kind is a 400 |
| `GET /api/canvas/plugins/:id` | one entry; an unknown id is a 404 `canvas plugin not found` |
| `GET /api/canvas/registry?kind=` | the standalone manifest (same answer as the list) |
| `GET /api/plugins/canvas`, `/api/plugins/canvas/:id` | the older routes; a bad kind lists everything, as before |
| `GET /api/canvas/metadata` | what `GET /api/plugins?kind=canvas` answers, computed (no table write) |
| `canvas-plugins [--json] [--kind three\|react] [--id <id>]` | the same list on the command line |
| `/canvas`, `/canvas?plugin=<scene>` | the page: seven pills as in core (cube, galaxy, torus, solar, wave, and `graph3d` and `map3d`, which open `/map?view=...` in Memory), `?plugin=` picks one (default cube) |

## Configuration

None. There are no environment variables and no `config` keys.

## Notes

- The answers are core's, byte for byte, recorded at arra-oracle-v3 `a43b2549` in `tests/golden/` and re-checked against `delta` at `12c57cf4`, just before core dropped its copy. The registry still lists nine descriptors: the five scenes of this plugin and `graph3d`, `map3d`, `map`, `planets`, which belong to the map-views plugin. Only the five have a module here.
- Nothing saves a canvas. Core's catalog said "Saved canvases"; there is no table, route or page for one, so the description here does not claim it.
- `canvas-serve` (the standalone app on its own host) and the Cloudflare worker stay in core: they serve the registry from the same package and are not a plugin surface.
- A query that Elysia would reject before the handler runs (for example `?kind=a&kind=b`, a 422 in core) reaches the handler here as given, and a non-string kind counts as no kind (every plugin).
- Scene modules are loaded only by their fixed names, never from a query string.
- The `canvas-plugins` command is declared in `plugin.json` (`cliSubcommands`); core has no runner for a plugin CLI subcommand yet, so core keeps its own `canvas-plugins` command and `bun run src/cli/index.ts canvas-plugins` is the one that is wired.

## Development

```
git clone https://github.com/Soul-Brews-Studio/arra-canvas
cd arra-canvas
just check      # server files and page modules parse, plugin.json is JSON
just test       # bun test --isolate tests/
just golden     # re-record tests/golden from a core checkout (only when core's answers change on purpose)
```

`tests/core-parity.test.ts` also asks core's own route handlers (set `ARRA_CORE=<arra-oracle-v3 checkout>`); it skips when there is none.

Versioning: CalVer `yy.m.d-alpha.HMM`, `just calver` to bump.
