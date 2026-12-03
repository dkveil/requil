export const NAVIGATE_MESSAGE = 'bp:navigate';

export type FrameTokens = {
  scheme: 'light' | 'dark';
  bg: string;
  surface: string;
  text: string;
  muted: string;
  line: string;
  accent: string;
};

const baseStyle = (tokens: FrameTokens) => `:root{color-scheme:${tokens.scheme};--bp-bg:${tokens.bg};--bp-surface:${tokens.surface};--bp-text:${tokens.text};--bp-muted:${tokens.muted};--bp-line:${tokens.line};--bp-accent:${tokens.accent}}
html{background:var(--bp-bg)}
body{margin:0;padding:72px 32px 48px;font:14px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--bp-text)}
main{max-width:760px}
h1{font-size:22px;line-height:1.3;margin:0 0 12px}
h2{font-size:16px;margin:28px 0 8px}
h3{font-size:13px;margin:20px 0 6px}
p,ul,ol{margin:0 0 12px}
small{color:var(--bp-muted)}
a,[data-entity]{color:var(--bp-accent);cursor:pointer}
code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.92em;padding:1px 5px;border-radius:4px;background:var(--bp-surface)}
table{border-collapse:collapse}
th,td{padding:6px 10px;border-bottom:1px solid var(--bp-line);text-align:left}
hr{border:0;border-top:1px solid var(--bp-line);margin:20px 0}`;

const BRIDGE_SCRIPT = `document.addEventListener('click',function(event){var link=event.target.closest('[data-entity]');if(!link)return;event.preventDefault();parent.postMessage({type:'${NAVIGATE_MESSAGE}',entity:link.getAttribute('data-entity')},'*');});`;

export const buildFrameDocument = (html: string, tokens: FrameTokens) =>
  `<!doctype html><html><head><meta charset="utf-8"><style>${baseStyle(tokens)}</style></head><body>${html}<script>${BRIDGE_SCRIPT}</script></body></html>`;
