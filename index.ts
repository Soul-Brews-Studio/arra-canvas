// canvas: the server side. Six routes (the loader mounts a route's `path` as written), the same URLs and answers as
// core's /api/canvas/* and /api/plugins/canvas*, and `metadata` for what GET /api/plugins?kind=canvas answers. The
// Studio page (canvas.mjs, the five scenes and cv-core.mjs) is the rest of the plugin.
export { list, registry, get, pluginsList, pluginsGet, metadata, canvasPlugins } from './cv-handlers.ts';
export default () => ({ ok: true });
