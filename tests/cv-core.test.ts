// cv-core.mjs: the decisions of core's Canvas.tsx, as functions.
import { describe, expect, test } from 'bun:test';
import { DEFAULT_SCENE, MOVED, PILLS, SCENES, movedHref, labelOf, loadError, sceneFromSearch, sceneUrl, searchWith } from '../cv-core.mjs';

describe('which scene', () => {
  test('five scenes, in core\'s pill order (graph3d and map3d belong to the views plugin)', () => {
    expect(SCENES).toEqual(['cube', 'galaxy', 'solar', 'torus', 'wave']);
    expect(DEFAULT_SCENE).toBe('cube');
  });
  test('seven pills in core\'s order (core\'s Canvas.tsx PLUGINS); the two moved ones are links', () => {
    expect(PILLS).toEqual(['cube', 'galaxy', 'torus', 'graph3d', 'solar', 'wave', 'map3d']);
    expect(PILLS.filter((n) => !SCENES.includes(n))).toEqual(Object.keys(MOVED));
    expect(movedHref('map3d', '/canvas')).toBe('/map?view=map3d');
    expect(movedHref('graph3d', '/base/canvas/')).toBe('/base/map?view=graph3d');
    expect(movedHref('cube', '/canvas')).toBeNull();
  });
  test('?plugin= picks the scene; none means cube; the name is returned as given (core tried to load it as is)', () => {
    expect(sceneFromSearch('')).toBe('cube');
    expect(sceneFromSearch(undefined)).toBe('cube');
    expect(sceneFromSearch('?plugin=wave')).toBe('wave');
    expect(sceneFromSearch('?a=1&plugin=torus&b=2')).toBe('torus');
    expect(sceneFromSearch('?plugin=nope')).toBe('nope');
    expect(sceneFromSearch('?plugin=')).toBe('');
  });
  test('searchWith sets plugin and keeps the other parameters', () => {
    expect(searchWith('', 'galaxy')).toBe('?plugin=galaxy');
    expect(searchWith('?plugin=cube&host=x', 'solar')).toBe('?plugin=solar&host=x');
  });
});

describe('what may be loaded', () => {
  const base = 'http://localhost/api/plugins/canvas/ui/canvas.mjs';
  test('a scene resolves beside canvas.mjs', () => {
    expect(sceneUrl('wave', base)).toBe('http://localhost/api/plugins/canvas/ui/wave.mjs');
  });
  test('anything that is not one of the five is never turned into a URL (no path walking from a query string)', () => {
    for (const bad of ['../x', '..%2Fx', 'cube.mjs', 'map3d', '', 'CUBE', 'cube/../wave', 'http://evil/x']) expect(sceneUrl(bad, base)).toBeNull();
  });
});

describe('what the page says', () => {
  test('the label and the two kinds of error', () => {
    expect(labelOf({ name: 'cube' })).toBe('plugin: cube');
    expect(loadError('nope')).toBe("Could not load plugin 'nope'");
    expect(loadError('map3d')).toBe("'map3d' now lives in Memory: /map?view=map3d");
    expect(Object.keys(MOVED)).toEqual(['graph3d', 'map3d']);
  });
});
