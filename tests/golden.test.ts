// The plugin answers every canvas URL as core did at a43b2549: same status, same content type, same bytes.
// tests/golden/answers.json was recorded from core's own route handlers by scripts/record-golden.ts.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { get, root } from './helpers.ts';
import { GOLDEN_URLS } from './urls.ts';

const golden = JSON.parse(readFileSync(join(root, 'tests/golden/answers.json'), 'utf8')) as Record<string, { status: number; type: string; body: string }>;

describe('golden answers from core', () => {
  test('there is a golden for every URL, and nothing else', () => {
    expect(Object.keys(golden).sort()).toEqual([...GOLDEN_URLS].sort());
  });

  for (const url of GOLDEN_URLS) {
    test(`GET ${url}`, async () => {
      const got = await get(url);
      expect(got).toEqual(golden[url]!);
    });
  }

  test('the three error shapes, spelled out', async () => {
    expect(await get('/api/canvas/plugins?kind=bad')).toMatchObject({ status: 400, body: '{"error":"Invalid canvas plugin kind","kind":"bad","allowed":["three","react"]}' });
    expect(await get('/api/canvas/registry?kind=bad')).toMatchObject({ status: 400 });
    expect(await get('/api/canvas/plugins/missing')).toMatchObject({ status: 404, body: '{"error":"canvas plugin not found","id":"missing"}' });
    expect(await get('/api/plugins/canvas/missing')).toMatchObject({ status: 404 });
  });

  test('the older /api/plugins/canvas route ignores a bad kind and lists every plugin (core does the same)', async () => {
    const all = JSON.parse((await get('/api/plugins/canvas'))!.body);
    const bad = JSON.parse((await get('/api/plugins/canvas?kind=bad'))!.body);
    expect(bad).toEqual(all);
    expect(all.count).toBe(9);
    expect(all.kind).toBe('all');
  });

  test('a kind filter keeps the right entries: 7 three, 2 react', async () => {
    expect(JSON.parse((await get('/api/canvas/plugins?kind=three'))!.body).count).toBe(7);
    expect(JSON.parse((await get('/api/canvas/plugins?kind=react'))!.body).count).toBe(2);
  });
});
