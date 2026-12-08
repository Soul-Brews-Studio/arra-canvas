// cv-core.mjs: what the Canvas page decides, as plain functions (no DOM, no THREE) so tests can pin it.
// The page is core's frontend/src/pages/Canvas.tsx at a43b2549: pills for the scenes, ?plugin=<name> picks one (default
// cube), the label reads "plugin: <name>", a scene that will not load says "Could not load plugin '<name>'".

/** The five scenes this plugin carries, in the order of the pills. graph3d and map3d (two more pills in core's page) are the map views'. */
export const SCENES = ['cube', 'galaxy', 'solar', 'torus', 'wave'];
export const DEFAULT_SCENE = 'cube';
/** Names core's page lists that live in the Memory page (the map views, #3144): a pill that opens the page, never loaded here. */
export const MOVED = { graph3d: '/map?view=graph3d', map3d: '/map?view=map3d' };
/** The seven pills in core's order (core's Canvas.tsx PLUGINS): the five scenes and the two that open /map?view=. */
export const PILLS = ['cube', 'galaxy', 'torus', 'graph3d', 'solar', 'wave', 'map3d'];

/** Where a moved pill goes: the Memory page beside this page (keeps a base path: /base/canvas -> /base/map?view=...). */
export const movedHref = (name, pathname) => (MOVED[name] ? `${String(pathname ?? '/').replace(/canvas\/?$/, '')}${MOVED[name].slice(1)}` : null);

/** ?plugin=<name> of a search string; a missing one is the default scene. The name is returned as given. */
export const sceneFromSearch = (search) => new URLSearchParams(search ?? '').get('plugin') ?? DEFAULT_SCENE;

/** The search string with ?plugin=<name> set, every other parameter kept. */
export function searchWith(search, name) {
  const params = new URLSearchParams(search ?? '');
  params.set('plugin', name);
  return `?${params}`;
}

/** The module of a scene, beside canvas.mjs; null for a name that is not one of ours (never built from user input). */
export const sceneUrl = (name, base) => (SCENES.includes(name) ? new URL(`./${name}.mjs`, base).href : null);

/** What the page says when `name` cannot be mounted. */
export const loadError = (name) => (MOVED[name] ? `'${name}' now lives in Memory: ${MOVED[name]}` : `Could not load plugin '${name}'`);

export const labelOf = (mod) => `plugin: ${mod.name}`;
