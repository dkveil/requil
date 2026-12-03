import { openBoard } from './board-checks.mjs';
import { PWNED_KEY, TRAP_ORIGIN, UNSAFE_PROJECT_ID } from './unsafe-project.mjs';

const SETTLE_MS = 600;
const DROPPED_TAGS = ['script', 'iframe', 'object', 'embed', 'link', 'meta', 'form', 'input', 'button', 'svg'];

const readUnsafeCard = ({ droppedTags, pwnedKey, trapOrigin }) => {
  const card = document.querySelector('#bp-tables > [data-id="evil"]');
  if (!card) return null;
  const elements = [...card.querySelectorAll('*')];
  const style = document.querySelector('style[data-bp-card-style]')?.textContent ?? '';
  const probe = document.createElement('span');
  probe.className = 'safe';
  document.body.append(probe);
  const outsideColor = getComputedStyle(probe).color;
  probe.remove();
  return {
    dropped: droppedTags.filter((tag) => card.querySelector(tag)),
    eventAttributes: elements.flatMap((element) => element.getAttributeNames().filter((name) => name.startsWith('on'))),
    scriptLinks: [...card.querySelectorAll('[href]')].map((element) => element.getAttribute('href')).filter((href) => /script:/i.test(href ?? '')),
    dataLinkHref: card.querySelector('.data-link')?.getAttribute('href') ?? null,
    styledAttribute: card.querySelector('.styled')?.getAttribute('style') ?? null,
    spoofed: card.querySelector('.remote')?.getAttributeNames().filter((name) => name === 'id' || name.startsWith('data-bp-')) ?? ['missing'],
    images: card.querySelectorAll('img').length,
    title: card.querySelector('h2')?.textContent ?? '',
    items: [...card.querySelectorAll('li')].map((item) => item.textContent),
    style,
    insideColor: card.querySelector('.safe') ? getComputedStyle(card.querySelector('.safe')).color : '',
    outsideColor,
    pwned: window[pwnedKey] ?? null,
    trapInStyle: style.includes(trapOrigin),
  };
};

const problemsOf = (card, requests, dialogs) => {
  if (!card) return ['the card is missing'];
  return [
    ...card.dropped.map((tag) => `<${tag}> rendered`),
    ...card.eventAttributes.map((name) => `${name} attribute rendered`),
    ...card.scriptLinks.map((href) => `script link ${href}`),
    ...(card.dataLinkHref == null ? [] : [`javascript: from data kept: ${card.dataLinkHref}`]),
    ...(card.styledAttribute == null ? [] : [`unsafe style kept: ${card.styledAttribute}`]),
    ...card.spoofed.map((name) => `attribute ${name} kept`),
    ...(card.images === 1 ? [] : [`${card.images} images (expected only the inline one)`]),
    ...(card.title.includes('<img src=x') ? [] : [`the name is not shown as text: ${card.title}`]),
    ...(card.items.join(',') === 'first,second' ? [] : [`items: ${card.items.join(',')}`]),
    ...(card.style.includes('@import') || card.trapInStyle ? ['@import or a remote url() left in the style'] : []),
    ...(card.style.startsWith('[data-bp-card-template="cards-evil"]{') ? [] : ['the style is not scoped']),
    ...(card.insideColor === 'rgb(1, 2, 3)' ? [] : [`template CSS not applied inside the card (${card.insideColor})`]),
    ...(card.outsideColor === 'rgb(1, 2, 3)' ? ['template CSS leaks outside the card'] : []),
    ...(card.pwned == null ? [] : [`code executed: ${card.pwned}`]),
    ...requests.map((request) => `request to ${request}`),
    ...dialogs.map((dialog) => `dialog ${dialog}`),
  ];
};

export const unsafeTemplateCheck = async ({ browser, openPage, url, screenshot }) => {
  const { context, page, errors } = await openPage(browser);
  const requests = [];
  const dialogs = [];
  page.on('request', (request) => {
    if (request.url().startsWith(TRAP_ORIGIN)) requests.push(request.url());
  });
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.message());
    dialog.dismiss().catch(() => {});
  });
  try {
    await openBoard(page, url, UNSAFE_PROJECT_ID, 'classic');
    const card = page.locator('#bp-tables > [data-id="evil"]');
    await card.locator('h2').hover();
    await card.locator('h2').click();
    await card.locator('a.js-link').click();
    await page.waitForTimeout(SETTLE_MS);
    const read = await page.evaluate(readUnsafeCard, { droppedTags: DROPPED_TAGS, pwnedKey: PWNED_KEY, trapOrigin: TRAP_ORIGIN });
    if (screenshot) await page.screenshot({ path: screenshot });
    const problems = [...problemsOf(read, requests, dialogs), ...errors];
    return {
      label: 'malicious template: nothing executes, unsafe parts are gone, no remote requests, CSS stays inside the card',
      ok: !problems.length,
      detail: problems.join('; '),
    };
  } finally {
    await context.close();
  }
};
