// What the arra loader (src/plugins/unified-loader.ts) does with this plugin: every handler plugin.json names is an
// export of index.ts, the routes are core's URLs and methods, and the Studio side (pages, ui, menu) names files that exist.
import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as plugin from '../index.ts';
import { manifest, root } from './helpers.ts';

describe('plugin.json against index.ts', () => {
  test('identity: the name stays `canvas` (the saved tab id is canvas:/canvas), standard tier, no Saved-canvases claim', () => {
    expect(manifest.name).toBe('canvas');
    expect(manifest.tier).toBe('standard');
    expect(manifest.entry).toBe('./index.ts');
    expect(manifest.description).not.toMatch(/saved/i);   // nothing saves a canvas: core's catalog description was wrong
  });

  test('the SDK block: sdk ^0.2.0 and host.needs empty (the registry is pure data: no db, tenant, token guard or HTTP hop)', () => {
    expect(manifest.sdk).toBe('^0.2.0');
    expect(manifest.host).toEqual({ needs: [] });
  });

  test('every handler named by an apiRoute or a CLI command is an exported function; the default export answers ok', () => {
    const handlers = [...manifest.apiRoutes.map((r: any) => r.handler), ...manifest.cliSubcommands.map((c: any) => c.handler)];
    expect(handlers.length).toBe(7);
    for (const h of handlers) expect(typeof (plugin as any)[h]).toBe('function');
    expect((plugin.default as () => unknown)()).toEqual({ ok: true });
  });

  test('routes: the six URLs core serves today (five of them core, /api/canvas/metadata is new), all GET only', () => {
    expect(manifest.apiRoutes.map((r: any) => `${r.methods.join(',')} ${r.path}`)).toEqual([
      'GET /api/canvas/plugins', 'GET /api/canvas/plugins/:id', 'GET /api/canvas/registry', 'GET /api/canvas/metadata',
      'GET /api/plugins/canvas', 'GET /api/plugins/canvas/:id',
    ]);
  });

  test('no MCP tool: core has none for canvas', () => {
    expect(manifest.mcpTools).toBeUndefined();
  });

  test('pages, menu and the CLI command are core\'s catalog entry (src/catalog/builtin.ts:63-65)', () => {
    expect(manifest.pages).toEqual([
      { path: '/canvas', mjs: 'canvas.mjs' },
      ...['cube', 'galaxy', 'solar', 'torus', 'wave'].map((s) => ({ path: `/canvas?plugin=${s}`, mjs: `${s}.mjs` })),
    ]);
    expect(manifest.menu).toEqual([{ section: 'memory', label: 'Canvas', path: '/canvas', order: 50 }]);
    expect(manifest.cliSubcommands.map((c: any) => c.command)).toEqual(['canvas-plugins']);
  });

  test('every module the manifest names exists in the folder, and every .mjs in the folder is named (the ui-file route serves only named files)', () => {
    const named = new Set<string>([...manifest.pages.map((p: any) => p.mjs), ...manifest.ui]);
    const files = readdirSync(root);
    for (const f of named) expect(files).toContain(f);
    expect(files.filter((f) => f.endsWith('.mjs')).sort()).toEqual([...named].sort());
    for (const f of named) expect(f).toMatch(/^[A-Za-z0-9_-][A-Za-z0-9_.-]*\.mjs$/);   // UI_FILE in core: no folders
  });

  test('canvas.mjs imports only siblings the manifest names', () => {
    const src = readFileSync(join(root, 'canvas.mjs'), 'utf8');
    const named = new Set<string>([...manifest.pages.map((p: any) => p.mjs), ...manifest.ui]);
    for (const m of src.matchAll(/from '\.\/([^']+)'/g)) expect(named.has(m[1]!)).toBe(true);
  });
});

describe('handlers as the loader calls them', () => {
  test('a 400 and a 404 are Responses (a throw would be a 500 { ok:false })', () => {
    expect((plugin.list({ source: 'api', query: { kind: 'nope' } }) as Response).status).toBe(400);
    expect((plugin.get({ source: 'api', params: { id: 'nope' } }) as Response).status).toBe(404);
  });

  test('a call with no query or params at all does not throw', () => {
    expect((plugin.list({}) as any).count).toBe(9);
    expect((plugin.registry({ source: 'api' }) as any).count).toBe(9);
    expect((plugin.get({}) as Response).status).toBe(404);
    expect((plugin.pluginsList({}) as any).count).toBe(9);
    expect((plugin.metadata() as any).count).toBe(9);
  });

  test('a 200 answer never uses the loader\'s own keys (ok, body, output), which it would unwrap', () => {
    for (const r of [plugin.list({}), plugin.get({ params: { id: 'cube' } }), plugin.metadata()] as any[]) {
      for (const k of ['ok', 'body', 'output']) expect(r[k]).toBeUndefined();
    }
  });
});
