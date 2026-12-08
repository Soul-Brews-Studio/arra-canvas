// cv-handlers.ts: one function per route, answering exactly like core's src/routes/canvas/* and src/routes/plugins/canvas-*.
// The loader calls a handler with { source, plugin, args, request, params, query, body, config } and sends a returned
// object as JSON with status 200. A 400 or 404 must carry core's exact body, so those are returned as a Response
// (a thrown error would be { ok:false, error } with status 500). The registry itself is pure data (cv-registry.ts):
// no database, no network, no file read.
import { canvasPluginEntry, canvasPluginMetadataRegistry, canvasRegistry, listCanvasPlugins, findCanvasPlugin, parseCanvasKind } from './cv-registry.ts';
import type { CanvasPlugin, CanvasPluginKind } from './cv-registry.ts';

export type Ctx = { source?: string; args?: unknown; params?: Record<string, unknown>; query?: Record<string, unknown> };

const queryOf = (c: Ctx, key: string): unknown => (c.query && typeof c.query === 'object' ? c.query[key] : undefined);
const json = (body: unknown, status: number) => Response.json(body, { status });

/** core src/routes/canvas/model.ts: a blank kind is "all"; a word that is not a kind is a 400. */
function registryForKind(value: unknown) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return canvasRegistry(undefined);
  const kind = parseCanvasKind(value);
  if (!kind) return json({ error: 'Invalid canvas plugin kind', kind: value, allowed: ['three', 'react'] }, 400);
  return canvasRegistry(kind);
}

function entryFor(c: Ctx) {
  const id = String(c.params?.id ?? '');
  const entry = canvasPluginEntry(id);
  return entry ?? json({ error: 'canvas plugin not found', id }, 404);
}

/** GET /api/canvas/plugins?kind=three|react */
export const list = (c: Ctx) => registryForKind(queryOf(c, 'kind'));
/** GET /api/canvas/registry?kind= (the standalone manifest: the same answer as list) */
export const registry = (c: Ctx) => registryForKind(queryOf(c, 'kind'));
/** GET /api/canvas/plugins/:id */
export const get = (c: Ctx) => entryFor(c);

/** GET /api/plugins/canvas?kind=: core's older route ignores a bad kind and answers with every plugin. */
export const pluginsList = (c: Ctx) => canvasRegistry(parseCanvasKind(queryOf(c, 'kind')));
/** GET /api/plugins/canvas/:id */
export const pluginsGet = (c: Ctx) => entryFor(c);

/**
 * What GET /api/plugins?kind=canvas answers. Core fills the plugin_metadata table on that GET and reads it back in
 * position order; the rows are these descriptors one for one, so this answers the same without a database write.
 */
export const metadata = (_c: Ctx = {}) => {
  const { kind, plugins, standalone } = canvasPluginMetadataRegistry();
  return { kind, count: plugins.length, plugins, standalone };   // the key order of core's database-backed answer
};

// ---- CLI: core's `canvas-plugins [--json] [--kind three|react] [--id <id>]` (src/cli/commands/canvas-plugins.ts)
const KINDS = new Set<CanvasPluginKind>(['three', 'react']);
type Opts = { json: boolean; kind?: CanvasPluginKind; id?: string };

function value(args: string[], i: number, name: string): string {
  const v = args[i + 1]?.trim();
  if (!v || v.startsWith('--')) throw new Error(`${name} requires a value`);
  return v;
}
function kindOf(raw: string): CanvasPluginKind {
  const kind = raw.trim() as CanvasPluginKind;
  if (!KINDS.has(kind)) throw new Error(`--kind must be one of: ${[...KINDS].join(', ')}`);
  return kind;
}
function textOf(raw: string, name: string): string {
  const v = raw.trim();
  if (!v) throw new Error(`${name} requires a value`);
  return v;
}

function parseArgs(args: string[]): Opts {
  const o: Opts = { json: false };
  const from = args[0] === 'canvas-plugins' ? 1 : 0;   // core's parser skips the command word
  for (let i = from; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--json') o.json = true;
    else if (arg === '--kind') o.kind = kindOf(value(args, i++, '--kind'));
    else if (arg.startsWith('--kind=')) o.kind = kindOf(arg.slice('--kind='.length));
    else if (arg === '--id') o.id = textOf(value(args, i++, '--id'), '--id');
    else if (arg.startsWith('--id=')) o.id = textOf(arg.slice('--id='.length), '--id');
    else if (arg) throw new Error(`unknown canvas-plugins option: ${arg}`);
  }
  return o;
}

const row = (p: CanvasPlugin) => `${p.id}\t${p.kind}\t${p.label}\t${p.path}?plugin=${p.query.plugin}`;

/**
 * CLI canvas-plugins. `output` is what core prints to stdout, `stderr` what it prints to stderr, `exitCode` its return
 * value (a missing --id prints nothing and exits 1, as core does). `ok` is exitCode === 0; `error` carries the stderr line.
 */
export function canvasPlugins(c: Ctx) {
  try {
    const o = parseArgs(Array.isArray(c.args) ? c.args.map(String) : []);
    const found = o.id ? [findCanvasPlugin(o.id)].filter(Boolean) as CanvasPlugin[] : listCanvasPlugins(o.kind);
    const output = o.json ? JSON.stringify({ plugins: found, count: found.length }, null, 2) : found.map(row).join('\n');
    const exitCode = found.length || !o.id ? 0 : 1;
    return exitCode ? { ok: false, error: `canvas plugin not found: ${o.id}`, output, stderr: '', exitCode } : { ok: true, output, stderr: '', exitCode };
  } catch (error) {
    const stderr = error instanceof Error ? error.message : String(error);
    return { ok: false, error: stderr, output: '', stderr, exitCode: 1 };
  }
}
