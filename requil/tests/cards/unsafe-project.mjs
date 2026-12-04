import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export const UNSAFE_PROJECT_ID = 'cards-unsafe';
export const PWNED_KEY = '__cardsPwned';
export const TRAP_ORIGIN = 'http://127.0.0.1:9';

const TEMPLATE = `<style>
@import url("${TRAP_ORIGIN}/import.css");
.safe { color: rgb(1, 2, 3); }
.remote { background: url(${TRAP_ORIGIN}/background.png); }
.expr { width: expression(alert(1)); }
</style>
<script>window.${PWNED_KEY} = 'script';</script>
<h2 onclick="window.${PWNED_KEY}='onclick'" onmouseover="window.${PWNED_KEY}='hover'">{name}</h2>
<div class="safe">template color</div>
<a class="js-link" href="javascript:window.${PWNED_KEY}='href'">js link</a>
<a class="data-link" href="{link}">data link</a>
<img src="${TRAP_ORIGIN}/pixel.png" onerror="window.${PWNED_KEY}='img'">
<img class="inline-image" alt="dot" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">
<iframe srcdoc="<script>parent.${PWNED_KEY}='iframe'</script>"></iframe>
<object data="${TRAP_ORIGIN}/object"></object><embed src="${TRAP_ORIGIN}/embed">
<link rel="stylesheet" href="${TRAP_ORIGIN}/link.css"><meta http-equiv="refresh" content="0;url=javascript:alert(1)">
<form action="javascript:alert(1)"><input autofocus onfocus="window.${PWNED_KEY}='focus'"><button>go</button></form>
<svg onload="window.${PWNED_KEY}='svg'"><script>window.${PWNED_KEY}='svg-script'</script></svg>
<div class="styled" style="background:url(javascript:alert(1))">styled</div>
<div class="remote" data-bp-canvas-item="" id="bp-edges">remote</div>
<ul><li data-each="parts">{$item}</li></ul>
`;

const FILES = {
  'project.yaml': `id: ${UNSAFE_PROJECT_ID}\nname: Unsafe cards\nviews: [board]\n`,
  'kinds/item.yaml': [
    'id: item',
    'name: Item',
    'fields:',
    '  name: { type: string }',
    '  link: { type: string }',
    '  parts: { type: list, of: { type: string } }',
    '  x: { type: number }',
    '  y: { type: number }',
    '',
  ].join('\n'),
  'entities/item/evil.md': [
    '---',
    'id: evil',
    `name: "<img src=x onerror=window.${PWNED_KEY}='name'>"`,
    `link: "javascript:window.${PWNED_KEY}='link'"`,
    'parts: [first, second]',
    'x: 40',
    'y: 40',
    '---',
    '',
  ].join('\n'),
  'cards/evil.html': TEMPLATE,
  'views/board.yaml': ['id: board', 'name: Board', 'type: graph', 'onCardClick: details', 'nodes:', '  - kind: item', '    card: { type: html, template: cards/evil.html }', ''].join('\n'),
};

export const writeUnsafeProject = async (projectsDir) => {
  for (const [file, text] of Object.entries(FILES)) {
    const target = join(projectsDir, UNSAFE_PROJECT_ID, file);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, text, 'utf8');
  }
};
