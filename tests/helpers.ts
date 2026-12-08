// A stand-in for the arra loader (src/plugins/unified-loader.ts apiRoute + plugin-result.ts), so a test can ask for a
// URL and get what a client would get: the manifest's route table picks the handler, the handler is called with
// { source:'api', params, query }, and its result is turned into a status, a content type and a body the way the
// loader and Elysia do (a Response as it is; { ok:false } as a 500 { ok, error }; any other object as JSON, 200).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as plugin from '../index.ts';

export const root = join(import.meta.dir, '..');
export const manifest = JSON.parse(readFileSync(join(root, 'plugin.json'), 'utf8'));
export type Answer = { status: number; type: string | null; body: string };

/** core's GET /api/plugins?kind=canvas is the plugin's /api/canvas/metadata (the plugin cannot own GET /api/plugins). */
const ALIAS: Record<string, string> = { '/api/plugins?kind=canvas': '/api/canvas/metadata' };

function match(pathname: string) {
  for (const route of manifest.apiRoutes as Array<{ path: string; handler: string }>) {
    const names: string[] = [];
    const re = new RegExp(`^${route.path.replace(/:(\w+)/g, (_, n) => { names.push(n); return '([^/]+)'; })}$`);
    const m = re.exec(pathname);
    if (m) return { handler: route.handler, params: Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}

export async function respond(result: unknown): Promise<Answer> {
  if (result instanceof Response) return { status: result.status, type: result.headers.get('content-type'), body: await result.text() };
  if (result && typeof result === 'object' && (result as { ok?: unknown }).ok === false) {
    return respond(Response.json({ ok: false, error: String((result as { error?: unknown }).error ?? 'plugin failed') }, { status: 500 }));
  }
  return { status: 200, type: 'application/json;charset=utf-8', body: JSON.stringify(result) };
}

/** GET `url` against the plugin's handlers; null when no route of the plugin owns it. */
export async function get(url: string): Promise<Answer | null> {
  const target = new URL(`http://local${ALIAS[url] ?? url}`);
  const hit = match(target.pathname);
  if (!hit) return null;
  const query = Object.fromEntries(target.searchParams);
  return respond(await (plugin as any)[hit.handler]({ source: 'api', plugin: 'canvas', params: hit.params, query, args: query }));
}
