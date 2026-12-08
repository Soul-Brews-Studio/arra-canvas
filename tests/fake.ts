// Stand-ins for what Studio's PluginScene hands a page module: a THREE that accepts anything (every class, method and
// property is another stand-in; arithmetic on one reads as 0), a scene that records its children, and a tiny DOM.
const any = (): any => new Proxy(function () {}, {
  get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === Symbol.iterator ? undefined : any()),
  set: () => true,
  construct: () => any(),
  apply: () => any(),
});
export const fakeThree = (): any => new Proxy({}, { get: (_t, k) => (k === 'then' ? undefined : any()) });

export function fakeScene() {
  const children = new Set<unknown>();
  return { children, background: null as unknown, add: (c: unknown) => children.add(c), remove: (c: unknown) => children.delete(c) };
}

export function fakeCtx(extra: Record<string, unknown> = {}) {
  return { scene: fakeScene(), camera: any(), renderer: any(), THREE: fakeThree(), options: {}, hooks: {}, api: (p: string) => p, ...extra } as any;
}

/** Just enough DOM for canvas.mjs: elements with attributes, children, listeners, hidden and textContent. */
export class FakeEl {
  attrs: Record<string, string> = {};
  children: FakeEl[] = [];
  listeners: Record<string, Array<() => void>> = {};
  className = '';
  hidden = false;
  textContent = '';
  parent: FakeEl | null = null;
  constructor(public tag: string, public ownerDocument: any) {}
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  addEventListener(type: string, fn: () => void) { (this.listeners[type] ??= []).push(fn); }
  append(...kids: unknown[]) { for (const k of kids) { if (k instanceof FakeEl) { k.parent = this; this.children.push(k); } else if (typeof k === 'string') this.textContent += k; } }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; }
  click() { for (const fn of this.listeners.click ?? []) fn(); }
  find(pred: (e: FakeEl) => boolean): FakeEl[] { return [...(pred(this) ? [this] : []), ...this.children.flatMap((c) => c.find(pred))]; }
}
export const fakeDocument = () => { const doc: any = { createElement: (tag: string) => new FakeEl(tag, doc) }; return doc; };
