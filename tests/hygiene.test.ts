// Repo rules: files stay under 250 lines, nothing in the repo names an address or a tunnel host, the page modules never
// write markup from a string, and the plugin imports nothing from core (it must run from any folder).
import { describe, expect, test } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './helpers.ts';

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.name === '.git' || e.name === 'node_modules' ? [] : e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]);
const all = files(root);
const text = all.filter((f) => !/\.(png|jpg|webp)$/.test(f) && !f.includes('/golden/'));

describe('hygiene', () => {
  test('no file over 250 lines (goldens are data and exempt)', () => {
    for (const f of text) expect([f, readFileSync(f, 'utf8').split('\n').length - 1 <= 250]).toEqual([f, true]);
  });
  test('no IP address, tailnet name or secret-looking string anywhere (tests included)', () => {
    const bad = new RegExp(['\\b\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\b', 'ts\\.net', 'netbird', 'wireguard', 'PrivateKey', 'sk-[A-Za-z0-9]{20}'].join('|'), 'i');
    for (const f of all.filter((x) => !x.includes('/golden/') && !x.endsWith('hygiene.test.ts'))) expect([f, bad.test(readFileSync(f, 'utf8'))]).toEqual([f, false]);
    for (const f of all.filter((x) => x.includes('/golden/'))) expect([f, /ts\.net|\b\d{1,3}(\.\d{1,3}){3}\b/.test(readFileSync(f, 'utf8'))]).toEqual([f, false]);
  });
  test('page modules set no innerHTML and use no eval', () => {
    for (const f of all.filter((x) => x.endsWith('canvas.mjs') || x.endsWith('cv-core.mjs') || x.endsWith('cv-css.mjs'))) {
      expect([f, /innerHTML|outerHTML|insertAdjacentHTML|eval\(|new Function/.test(readFileSync(f, 'utf8'))]).toEqual([f, false]);
    }
  });
  test('the server files import nothing from core (@/ aliases or ../src)', () => {
    for (const f of all.filter((x) => /\/(index|cv-[a-z]+)\.ts$/.test(x))) expect([f, /from '(@\/|\.\.\/src|arra-oracle)/.test(readFileSync(f, 'utf8'))]).toEqual([f, false]);
  });
  test('the handlers are pure: they read no file, no database and no network, and use no environment', () => {
    for (const f of all.filter((x) => /\/cv-(handlers|registry)\.ts$/.test(x))) expect([f, /node:fs|bun:sqlite|fetch\(|Bun\.file|process\.env/.test(readFileSync(f, 'utf8'))]).toEqual([f, false]);
  });
});
