// canvas.mjs: the Canvas page module (/canvas). The same contract as core's Canvas.tsx: a Three.js host for visual
// scenes; ?plugin=<name> swaps the scene, each scene is an ESM module that exports { name, mount(ctx) } returning an
// optional { tick, dispose }. Mounted by Studio's PluginScene with { scene, camera, renderer, THREE, el, host }, which
// owns the canvas, the camera and the render loop; this module draws the pills and swaps the scene in place.
// The scenes are siblings (cube.mjs, galaxy.mjs, solar.mjs, torus.mjs, wave.mjs), named in plugin.json. Server side: index.ts.
import { CSS } from './cv-css.mjs';
import { PILLS, labelOf, loadError, movedHref, sceneFromSearch, searchWith, sceneUrl } from './cv-core.mjs';

export function mountCanvas(ctx) {
  const doc = ctx.el.ownerDocument ?? document;
  const el = (tag, attrs = {}, ...kids) => {
    const node = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2).toLowerCase(), v);
      else node.setAttribute(k, String(v));
    }
    node.append(...kids);
    return node;
  };

  let name = sceneFromSearch(location.search), instance = {}, token = 0, disposed = false;
  ctx.scene.background = new ctx.THREE.Color(0x000000);   // core's page painted its scene black

  const label = el('span', { class: 'cv-label', 'aria-live': 'polite' });
  // graph3d and map3d are pills too, as in core's page: they open the Memory page that owns those scenes
  const pills = PILLS.map((n) => el('button', { type: 'button', role: 'tab', onclick: () => (movedHref(n, location.pathname) ? location.assign(movedHref(n, location.pathname)) : select(n)) }, n));
  const slot = ctx.host?.controls ?? null;
  const bar = el('div', { class: `cv cv-bar${slot ? '' : ' float'}` }, el('style', {}, CSS), el('div', { class: 'cv-pills', role: 'tablist', 'aria-label': 'Plugin' }, ...pills), label);
  const error = el('div', { class: 'cv cv-error', role: 'alert', hidden: '' });
  (slot ?? ctx.el).append(bar);
  ctx.el.append(error);
  ctx.host?.title?.({ title: 'Canvas', meta: 'Three.js host for visual plugins' });

  const paint = () => pills.forEach((p, i) => p.setAttribute('aria-selected', String(PILLS[i] === name)));
  const stop = () => { try { instance.dispose?.(); } catch (e) { console.error('plugin dispose failed:', e); } instance = {}; };

  async function load() {
    const mine = ++token;
    stop();
    label.textContent = '';
    error.hidden = true;
    paint();
    const url = sceneUrl(name, import.meta.url);
    try {
      if (!url) throw new Error(loadError(name));
      const mod = (await import(/* @vite-ignore */ url)).default;
      if (mine !== token || disposed) return;
      instance = mod.mount(ctx) ?? {};
      label.textContent = labelOf(mod);
    } catch (err) {
      if (mine !== token || disposed) return;
      console.error('plugin load failed:', err);
      error.textContent = loadError(name);
      error.hidden = false;
    }
  }

  function select(next) {
    if (next === name) return;
    name = next;
    history.pushState(history.state, '', `${location.pathname}${searchWith(location.search, name)}${location.hash}`);
    load();
  }
  const onPop = () => { const next = sceneFromSearch(location.search); if (next !== name) { name = next; load(); } };
  addEventListener('popstate', onPop);
  load();

  return {
    tick() { instance.tick?.(); },
    dispose() {
      disposed = true; token++; removeEventListener('popstate', onPop);
      stop(); bar.remove(); error.remove();
    },
  };
}

export default { name: 'canvas', mount: (ctx) => mountCanvas(ctx) };
