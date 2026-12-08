// Record the golden answers from core: bun scripts/record-golden.ts [path-to-arra-oracle-v3]
// Calls core's own route handlers (src/routes/canvas, src/routes/plugins/canvas-*) in process: no server, and the
// metadata route reads a throwaway database in a temp dir (never the live one). Writes tests/golden/answers.json: url -> { status, type, body }.
// The goldens in this repo were recorded from arra-oracle-v3 at a43b2549 and re-checked at 12c57cf4, the last commit that
// still carried core's canvas routes (core dropped them after). Re-recording needs a checkout at or before that commit.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CLI_ARGS, GOLDEN_URLS } from '../tests/urls.ts';

const core = process.argv[2] ?? process.env.ARRA_CORE ?? join(import.meta.dir, '../../arra-oracle-v3');
const tmp = mkdtempSync(join(tmpdir(), 'arra-canvas-golden-'));
process.env.ORACLE_DATA_DIR = tmp;
process.env.ORACLE_DB_PATH = join(tmp, 'oracle.db');
const { Elysia } = await import(join(core, 'node_modules/elysia/dist/index.mjs'));
const { createRoutes: canvas } = await import(join(core, 'src/routes/canvas/routes.gen.ts'));
const { createRoutes: plugins } = await import(join(core, 'src/routes/plugins/routes.gen.ts'));
const { createDrizzleSqliteBackend } = await import(join(core, 'src/storage/drizzle-sqlite.ts'));
const { registeredCanvasPluginMetadataRegistry } = await import(join(core, 'src/routes/plugins/canvas-metadata-db.ts'));
const storage = createDrizzleSqliteBackend({ dbPath: process.env.ORACLE_DB_PATH });

const app = new Elysia().use(canvas()).use(plugins({
  registry: () => { throw new Error('not the canvas metadata route'); },
  canvasMetadataRegistry: () => registeredCanvasPluginMetadataRegistry(storage.db),
}));
const out: Record<string, { status: number; type: string | null; body: string }> = {};
for (const url of GOLDEN_URLS) {
  const res = await app.handle(new Request(`http://local${url}`));
  out[url] = { status: res.status, type: res.headers.get('content-type'), body: await res.text() };
}

// the CLI: core's canvas-plugins command with console.log / console.error captured
const { canvasPluginsCommand } = await import(join(core, 'src/cli/commands/canvas-plugins.ts'));
const cli: Record<string, { code: number; stdout: string; stderr: string }> = {};
for (const args of CLI_ARGS) {
  const stdout: string[] = [], stderr: string[] = [];
  const log = console.log, err = console.error;
  console.log = (...a: unknown[]) => { stdout.push(a.join(' ')); };
  console.error = (...a: unknown[]) => { stderr.push(a.join(' ')); };
  let code: number;
  try { code = await canvasPluginsCommand(['canvas-plugins', ...args]); } finally { console.log = log; console.error = err; }
  cli[JSON.stringify(args)] = { code, stdout: stdout.join('\n'), stderr: stderr.join('\n') };
}
mkdirSync(join(import.meta.dir, '../tests/golden'), { recursive: true });
writeFileSync(join(import.meta.dir, '../tests/golden/answers.json'), JSON.stringify(out, null, 2) + '\n');
writeFileSync(join(import.meta.dir, '../tests/golden/cli.json'), JSON.stringify(cli, null, 2) + '\n');
rmSync(tmp, { recursive: true, force: true });
console.log(`recorded ${Object.keys(out).length} answers and ${Object.keys(cli).length} CLI runs from ${core}`);
