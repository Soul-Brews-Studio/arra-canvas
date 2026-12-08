// cv-css.mjs: the page's styles, scoped under .cv so the rest of Studio is not restyled. Spacing is 4 / 8 / 12 / 16 px only.
export const CSS = `
.cv{--fg:#e8e6df;--dim:#8a8a93;--panel:rgba(16,18,26,.92);--line:rgba(255,255,255,.09);--accent:#7cc4ff;color:var(--fg);font:13.5px/1.45 -apple-system,system-ui,sans-serif}
.cv *{box-sizing:border-box}
.cv-bar{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}
.cv-bar.float{position:absolute;top:12px;left:12px;z-index:2}
.cv-pills{display:flex;gap:4px;flex-wrap:wrap}
.cv-pills button{font:inherit;cursor:pointer;height:32px;padding:0 12px;background:var(--panel);border:1px solid var(--line);border-radius:8px;color:var(--dim)}
.cv-pills button:hover{color:var(--fg)}
.cv-pills button[aria-selected=true]{background:rgba(124,196,255,.14);border-color:rgba(124,196,255,.45);color:var(--accent)}
.cv-pills button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.cv-label{color:var(--dim);white-space:nowrap}
.cv-error{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;text-align:center;color:var(--dim);pointer-events:none}
`;
