import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runTypeScript } from '../../bin/run-ts.mjs';
import { launchBrowser, openPage } from '../parity/browser.mjs';
import { TEMPLATES_DIR } from '../parity/paths.mjs';
import { startLibServer } from './lib-server.mjs';

const suite = fileURLToPath(new URL('./templates-test.ts', import.meta.url));
const CARDS_DIR = join(TEMPLATES_DIR, 'cards');
const CARD_FILE = 'card.html';
const LIB_URL = '/src/shared/lib/html-card/index.ts';

const readCards = () =>
  readdirSync(CARDS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => ({ id: entry.name, html: readFileSync(join(CARDS_DIR, entry.name, CARD_FILE), 'utf8') }));

const compareInPage = async ({ libUrl, cards }) => {
  const lib = await import(libUrl);
  const describe = (tag, attributes) => `${tag}[${attributes.map(({ name, value }) => `${name}=${value}`).sort().join(' ')}]`;
  const rawElements = (document) =>
    [...document.body.querySelectorAll('*')]
      .filter((element) => !element.closest('style'))
      .map((element) => describe(element.localName, [...element.attributes].map((attribute) => ({ name: attribute.name.toLowerCase(), value: attribute.value }))));
  const keptElements = (nodes) =>
    nodes.flatMap((node) => (node.type === 'element' ? [describe(node.tag, node.attributes), ...keptElements(node.children)] : []));
  const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').trim();
  return cards.map(({ id, html }) => {
    const document = new DOMParser().parseFromString(html, 'text/html');
    const rawCss = [...document.querySelectorAll('style')].map((style) => style.textContent ?? '').join('\n');
    const template = lib.parseCardTemplate(html);
    const before = rawElements(document);
    const after = keptElements(template.nodes);
    const removed = before.filter((element, index) => after[index] !== element);
    const cssKept = template.css === stripComments(rawCss);
    return { id, ok: before.length === after.length && !removed.length && cssKept, detail: `${removed.length} elements changed (${removed.slice(0, 3).join(', ')}), css kept: ${cssKept}` };
  });
};

const cardChecks = async () => {
  const cards = readCards();
  const server = await startLibServer();
  const { browser } = await launchBrowser();
  try {
    const { context, page, errors } = await openPage(browser);
    try {
      await page.goto(`${server.url}${LIB_URL}`);
      const results = await page.evaluate(compareInPage, { libUrl: LIB_URL, cards });
      return [
        ...results.map(({ id, ok, detail }) => ({ label: `templates/cards/${id}: the card sanitizer keeps every element, attribute and style rule`, ok, detail })),
        { label: 'card sanitizer page: no browser errors', ok: !errors.length, detail: errors.join('; ') },
      ];
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }
};

const run = async () => {
  const checks = [...(await runTypeScript(suite, [])), ...(await cardChecks())];
  for (const check of checks) console.log(`${check.ok ? 'OK  ' : 'FAIL'} ${check.label}${check.ok || !check.detail ? '' : ` (${check.detail})`}`);
  const failed = checks.filter((check) => !check.ok).length;
  console.log(`RESULT: ${checks.length - failed}/${checks.length}`);
  return failed ? 1 : 0;
};

run().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
