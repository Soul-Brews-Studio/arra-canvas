// The five scenes and canvas.mjs against the real three.js (from a core checkout's node_modules), no WebGL: a scene
// graph is plain objects, so mount, tick and dispose run for real. Skipped when no core checkout with three is found
// (ARRA_CORE=<arra-oracle-v3 checkout>).
import { describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { FakeEl, fakeDocument } from './fake.ts';
import { mountCanvas } from '../canvas.mjs';
import { PILLS, SCENES } from '../cv-core.mjs';

const core = process.env.ARRA_CORE ?? join(import.meta.dir, '../../arra-oracle-v3');
const entry = join(core, 'node_modules/three/build/three.module.js');
const run = existsSync(entry) ? describe : describe.skip;

run('with the real three.js', () => {
  test('every scene mounts into a real Scene, ticks, and disposes back to an empty Scene', async () => {
    const THREE = await import(entry);
    const g = globalThis as any;
    const saved = { location: g.location, history: g.history, addEventListener: g.addEventListener, removeEventListener: g.removeEventListener };
    g.location = { pathname: '/canvas', search: '', hash: '' };
    g.history = { state: null, pushState: (_s: unknown, _t: string, url: string) => { g.location.search = url.slice(url.indexOf('?')); } };
    g.addEventListener = () => {}; g.removeEventListener = () => {};
    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);
      const el = new FakeEl('div', fakeDocument());
      const view = mountCanvas({ scene, camera, renderer: {}, THREE, el, options: {}, hooks: {}, api: (p: string) => p });
      expect(scene.background.getHex()).toBe(0x000000);
      const seen: string[] = [];
      for (const name of SCENES) {
        el.find((e) => e.tag === 'button')[PILLS.indexOf(name)]!.click();
        for (let i = 0; i < 10 && el.find((e) => e.className === 'cv-label')[0]!.textContent !== `plugin: ${name}`; i++) await new Promise((r) => setTimeout(r, 5));
        expect(el.find((e) => e.className === 'cv-label')[0]!.textContent).toBe(`plugin: ${name}`);
        expect(scene.children.length).toBeGreaterThan(0);
        view.tick(); view.tick();
        seen.push(name);
      }
      expect(seen).toEqual(SCENES);
      view.dispose();
      expect(scene.children.filter((c: any) => !c.isLight).length).toBe(0);
    } finally { Object.assign(g, saved); }
  });
});
