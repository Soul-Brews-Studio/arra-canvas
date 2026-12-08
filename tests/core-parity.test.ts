// Live parity: the same URL asked of core's own route handlers and of this plugin, bytes compared. It keeps the
// goldens honest (they cannot go stale unseen) and covers the database-backed /api/plugins?kind=canvas answer, which
// core fills from the plugin_metadata table and the plugin computes. Skipped when no core checkout is found:
// ARRA_CORE=<arra-oracle-v3 checkout> (default: the sibling folder). Core dropped its canvas routes after 12c57cf4, so
// this only runs against a checkout at or before that commit; on current core it skips and tests/golden is the record.
import { describe, expect, test } from 'bun:test';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { metadata } from '../index.ts';
import { get } from './helpers.ts';
import { GOLDEN_URLS } from './urls.ts';

const core = process.env.ARRA_CORE ?? join(import.meta.dir, '../../arra-oracle-v3');
const has = existsSync(join(core, 'src/routes/canvas/routes.gen.ts')) && existsSync(join(core, 'node_modules/elysia'));
const run = has ? describe : describe.skip;

run(`against core at ${core}`, () => {
  const state: { app?: { handle(r: Request): Promise<Response> }; db?: unknown; dir?: string; registered?: (db: unknown) => unknown } = {};

  test('set up core in process (no server, a throwaway database)', async () => {
    state.dir = mkdtempSync(join(tmpdir(), 'arra-canvas-parity-'));
    process.env.ORACLE_DATA_DIR = state.dir;
    process.env.ORACLE_DB_PATH = join(state.dir, 'oracle.db');
    const { Elysia } = await import(join(core, 'node_modules/elysia/dist/index.mjs'));
    const { createRoutes: canvas } = await import(join(core, 'src/routes/canvas/routes.gen.ts'));
    const { createRoutes: plugins } = await import(join(core, 'src/routes/plugins/routes.gen.ts'));
    const { createDrizzleSqliteBackend } = await import(join(core, 'src/storage/drizzle-sqlite.ts'));
    const { registeredCanvasPluginMetadataRegistry } = await import(join(core, 'src/routes/plugins/canvas-metadata-db.ts'));
    const storage = createDrizzleSqliteBackend({ dbPath: process.env.ORACLE_DB_PATH });
    state.db = storage.db;
    state.registered = registeredCanvasPluginMetadataRegistry;
    state.app = new Elysia().use(canvas()).use(plugins({
      registry: () => { throw new Error('not the canvas metadata route'); },
      canvasMetadataRegistry: () => registeredCanvasPluginMetadataRegistry(storage.db),   // the real, database-backed one
    }));
    expect(state.app).toBeDefined();
  });

  for (const url of GOLDEN_URLS) {
    test(`GET ${url}`, async () => {
      const res = await state.app!.handle(new Request(`http://local${url}`));
      const want = { status: res.status, type: res.headers.get('content-type'), body: await res.text() };
      expect(await get(url)).toEqual(want);
    });
  }

  test('the database-backed metadata (seeded on read, read back in position order) equals the computed one', () => {
    const fromDb = state.registered!(state.db);
    expect(JSON.stringify(metadata())).toBe(JSON.stringify(fromDb));
  });

  test('clean up', () => { if (state.dir) rmSync(state.dir, { recursive: true, force: true }); });
});
