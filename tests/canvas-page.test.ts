// canvas.mjs mounted against a stand-in DOM and THREE, with the real scene files beside it: pills, the URL, swapping a
// scene in place, the error line, the race of two quick clicks, dispose.
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { FakeEl, fakeCtx, fakeDocument } from './fake.ts';
import { mountCanvas } from '../canvas.mjs';

const g = globalThis as any;
let assigned: string[], pushed: string[], popListeners: Array<() => void>, saved: Record<string, unknown>;
const settle = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 3)); };

beforeEach(() => {
  pushed = []; assigned = []; popListeners = [];
  saved = { location: g.location, history: g.history, addEventListener: g.addEventListener, removeEventListener: g.removeEventListener, error: console.error };
  g.location = { pathname: '/canvas', search: '', hash: '', assign: (u: string) => { assigned.push(u); } };
  g.history = { state: null, pushState: (_s: unknown, _t: string, url: string) => { pushed.push(url); g.location.search = url.slice(url.indexOf('?')); } };
  g.addEventListener = (t: string, fn: () => void) => { if (t === 'popstate') popListeners.push(fn); };
  g.removeEventListener = (t: string, fn: () => void) => { popListeners = popListeners.filter((f) => f !== fn); };
  console.error = () => {};
});
afterEach(() => { Object.assign(g, saved); console.error = saved.error as typeof console.error; });

function page(search = '', extra: Record<string, unknown> = {}) {
  g.location.search = search;
  const doc = fakeDocument();
  const el = new FakeEl('div', doc);
  const ctx = fakeCtx({ el, ...extra });
  const view = mountCanvas(ctx);
  const pills = () => el.find((e) => e.tag === 'button');
  const label = () => el.find((e) => e.className === 'cv-label')[0]!;
  const error = () => el.find((e) => e.className.includes('cv-error'))[0]!;
  return { el, ctx, view, pills, label, error, scene: ctx.scene };
}

describe('the page', () => {
  test('opens on cube: seven pills, cube selected, the scene mounted, "plugin: cube", the scene painted black', async () => {
    const p = page();
    await settle();
    expect(p.pills().map((b) => b.textContent)).toEqual(['cube', 'galaxy', 'torus', 'graph3d', 'solar', 'wave', 'map3d']);
    expect(p.pills().map((b) => b.attrs['aria-selected'])).toEqual(['true', 'false', 'false', 'false', 'false', 'false', 'false']);
    expect(p.label().textContent).toBe('plugin: cube');
    expect(p.scene.children.size).toBe(1);
    expect(p.error().hidden).toBe(true);
    expect(p.pills().every((b) => b.attrs.role === 'tab' && b.attrs.type === 'button')).toBe(true);
    p.view.dispose();
  });

  test('?plugin=galaxy opens on galaxy', async () => {
    const p = page('?plugin=galaxy');
    await settle();
    expect(p.pills().map((b) => b.attrs['aria-selected'])).toEqual(['false', 'true', 'false', 'false', 'false', 'false', 'false']);
    expect(p.label().textContent).toBe('plugin: galaxy');
    p.view.dispose();
  });

  test('a click swaps the scene in place: the old one is disposed, the new one mounted, the URL pushed, the label follows', async () => {
    const p = page();
    await settle();
    expect(p.scene.children.size).toBe(1);
    p.pills()[5]!.click();                    // wave
    await settle();
    expect(pushed).toEqual(['/canvas?plugin=wave']);
    expect(p.label().textContent).toBe('plugin: wave');
    expect(p.pills().map((b) => b.attrs['aria-selected'])).toEqual(['false', 'false', 'false', 'false', 'false', 'true', 'false']);
    expect(p.scene.children.size).toBe(1);    // cube's mesh left, wave's came (wave mounts one object)
    p.pills()[5]!.click();                    // the same scene again: nothing happens
    expect(pushed.length).toBe(1);
    p.view.dispose();
  });

  test('two quick clicks: only the last scene ends up mounted (a slow first load must not mount over it)', async () => {
    const p = page();
    await settle();
    p.pills()[4]!.click(); p.pills()[2]!.click();   // solar, then torus
    await settle();
    expect(p.label().textContent).toBe('plugin: torus');
    expect(p.scene.children.size).toBe(1);
    p.view.dispose();
    expect(p.scene.children.size).toBe(0);
  });

  test('back/forward (popstate) follows the URL', async () => {
    const p = page();
    await settle();
    g.location.search = '?plugin=torus';
    popListeners.forEach((f) => f());
    await settle();
    expect(p.label().textContent).toBe('plugin: torus');
    p.view.dispose();
  });

  test('an unknown name says what core said, mounts nothing, and imports nothing from the query string', async () => {
    const p = page('?plugin=../etc/passwd');
    await settle();
    expect(p.error().hidden).toBe(false);
    expect(p.error().textContent).toBe("Could not load plugin '../etc/passwd'");
    expect(p.scene.children.size).toBe(0);
    expect(p.label().textContent).toBe('');
    p.pills()[1]!.click();                    // a good scene afterwards clears the error
    await settle();
    expect(p.error().hidden).toBe(true);
    expect(p.label().textContent).toBe('plugin: galaxy');
    p.view.dispose();
  });

  test('graph3d and map3d are pills that open the Memory page (they select nothing and push no state)', async () => {
    const p = page();
    await settle();
    p.pills()[3]!.click();
    p.pills()[6]!.click();
    expect(assigned).toEqual(['/map?view=graph3d', '/map?view=map3d']);
    expect(pushed).toEqual([]);
    expect(p.pills().map((b) => b.attrs['aria-selected'])).toEqual(['true', 'false', 'false', 'false', 'false', 'false', 'false']);
    p.view.dispose();
  });

  test('a base path is kept: /studio/canvas opens /studio/map?view=map3d', async () => {
    g.location.pathname = '/studio/canvas';
    const p = page();
    await settle();
    p.pills()[6]!.click();
    expect(assigned).toEqual(['/studio/map?view=map3d']);
    p.view.dispose();
  });

  test('?plugin=map3d typed by hand points to Memory instead of failing silently', async () => {
    const p = page('?plugin=map3d');
    await settle();
    expect(p.error().textContent).toBe("'map3d' now lives in Memory: /map?view=map3d");
    p.view.dispose();
  });

  test('tick goes to the mounted scene; dispose removes the bar and the scene, and a late load mounts nothing', async () => {
    const p = page();
    await settle();
    p.view.tick();
    p.pills()[1]!.click();                    // a load starts...
    p.view.dispose();                         // ...and the page goes away before it lands
    await settle();
    expect(p.scene.children.size).toBe(0);
    expect(p.el.children.filter((c) => c.className.includes('cv')).length).toBe(0);
    expect(popListeners.length).toBe(0);
  });

  test('with Studio\'s title row: the pills go in the controls slot, the title is set, and the page adds no float', async () => {
    const doc = fakeDocument();
    const controls = new FakeEl('div', doc);
    const titles: unknown[] = [];
    const p = page('', { host: { controls, title: (t: unknown) => titles.push(t) } });
    await settle();
    expect(controls.find((e) => e.tag === 'button').length).toBe(7);
    expect(p.el.find((e) => e.tag === 'button').length).toBe(0);
    expect(titles).toEqual([{ title: 'Canvas', meta: 'Three.js host for visual plugins' }]);
    p.view.dispose();
    expect(controls.children.length).toBe(0);
  });

  test('without a title row the bar floats on the page itself', async () => {
    const p = page();
    expect(p.el.find((e) => e.className.includes('float')).length).toBe(1);
    p.view.dispose();
  });
});
