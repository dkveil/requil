import { cleanCss, expandCardTemplate, isSafeAttributeValue, scopeCss } from '@shared/lib/html-card';
import { check, contains, element, PLAIN_ADAPTER, plainScope, text, type Check } from './template-tree';

const expand = (nodes: ReturnType<typeof element>[], value: Record<string, unknown>) => expandCardTemplate(nodes, plainScope(value), PLAIN_ADAPTER);

const placeholderChecks = (): Check[] => [
  check('placeholders: text is escaped', expand([element('h2', {}, text('{name}'))], { name: '<img src=x onerror=alert(1)> & co' }), '<h2>&lt;img src=x onerror=alert(1)&gt; &amp; co</h2>'),
  check('placeholders: attribute values are escaped', expand([element('span', { title: '{name}' })], { name: '"><script>' }), '<span title="&quot;&gt;&lt;script&gt;"></span>'),
  check('placeholders: literal text is escaped', expand([element('p', {}, text('a < b'))], {}), '<p>a &lt; b</p>'),
];

const eachChecks = (): Check[] => {
  const list = element('ul', {}, element('li', { 'data-each': 'parts', class: 'part' }, text('{label} of {^name}')));
  return [
    check(
      'data-each: repeats with the item scope and the parent scope',
      expand([list], { name: 'Card', parts: [{ label: 'A' }, { label: 'B' }] }),
      '<ul><li class="part">A of Card</li><li class="part bp-feature" data-feature="extra">B of Card</li></ul>',
    ),
    check('data-each: an empty or missing list renders nothing', expand([list], { name: 'Card' }), '<ul></ul>'),
    check(
      'data-each + data-if: the condition is read per item',
      expand([element('li', { 'data-each': 'parts', 'data-if': 'label' }, text('{label}'))], { parts: [{ label: 'A' }, { label: '' }, { label: 'C' }] }),
      '<li>A</li><li>C</li>',
    ),
  ];
};

const ifChecks = (): Check[] => {
  const nodes = [element('p', { 'data-if': 'summary' }, text('{summary}')), element('em', { 'data-if': 'tags' }, text('tags'))];
  return [
    check('data-if: present values render', expand(nodes, { summary: 'Hi', tags: ['x'] }), '<p>Hi</p><em>tags</em>'),
    check('data-if: missing, empty, false and [] are skipped', expand([...nodes, element('b', { 'data-if': 'flag' })], { summary: '', tags: [], flag: false }), ''),
  ];
};

const expanderSafetyChecks = (): Check[] => [
  check('expander: elements outside the allowlist are not rendered', expand([element('script', {}, text('alert(1)')), element('iframe', { src: 'x' })], {}), ''),
  check('expander: on* attributes are not rendered', expand([element('b', { onclick: 'alert(1)', class: 'x' })], {}), '<b class="x"></b>'),
  contains('expander: a javascript: URL filled from data is dropped', expand([element('a', { href: '{link}' }, text('go'))], { link: ' JaVa\tScRiPt:alert(1)' }), ['<a target="_blank" rel="noopener noreferrer">go</a>'], ['javascript']),
  contains('expander: an http link is kept', expand([element('a', { href: '{link}' })], { link: 'https://example.com/a?b=1&c=2' }), ['href="https://example.com/a?b=1&amp;c=2"'], []),
  check('expander: data-bp-* attributes are not rendered', expand([element('div', { 'data-bp-canvas-item': '', 'data-kind': 'x' })], {}), '<div data-kind="x"></div>'),
];

const attributeChecks = (): Check[] => {
  const cases: [string, string, string, boolean][] = [
    ['a', 'href', 'javascript:alert(1)', false],
    ['a', 'href', 'java\nscript:alert(1)', false],
    ['a', 'href', 'vbscript:x', false],
    ['a', 'href', 'data:text/html,<script>', false],
    ['a', 'href', '#section', true],
    ['a', 'href', 'mailto:team@example.com', true],
    ['img', 'src', 'https://example.com/pixel.png', false],
    ['img', 'src', 'data:image/png;base64,AAAA', true],
    ['div', 'style', 'width: expression(alert(1))', false],
    ['div', 'style', 'background: url(javascript:alert(1))', false],
    ['div', 'style', 'background: url(https://example.com/x.png)', false],
    ['div', 'style', 'color: red; padding: 4px', true],
  ];
  const wrong = cases.filter(([tag, name, value, expected]) => isSafeAttributeValue(tag, name, value) !== expected);
  return [{ label: `attribute values: ${cases.length - wrong.length}/${cases.length} cases`, ok: !wrong.length, detail: JSON.stringify(wrong) }];
};

const cssChecks = (): Check[] => [
  contains('css: @import is stripped', cleanCss('@import url("https://evil.example/x.css");\n.a { color: red; }'), ['.a { color: red; }'], ['@import', 'evil']),
  contains('css: remote url() becomes none, data: url() stays', cleanCss('.a { background: url(https://evil.example/x.png); } .b { background: url("data:image/png;base64,AA"); }'), ['background: none', 'data:image/png'], ['evil']),
  contains('css: expression() and javascript: declarations are removed', cleanCss('.a { width: expression(alert(1)); color: red; } .b { background: url(javascript:alert(1)) }'), ['color: red'], ['expression', 'javascript']),
  contains('css: escapes cannot hide url()', cleanCss('.a { background: \\75 rl(https://evil.example/x.png); }'), [], ['\\', 'url(https']),
  check('css: a stylesheet that closes the wrapper is dropped', cleanCss('.a { color: red; } } body { display: none; } .b {'), ''),
  check('css: scoped under the per-template attribute', scopeCss('.a { color: red; }', 'cards-endpoint'), '[data-bp-card-template="cards-endpoint"]{\n.a { color: red; }\n}'),
  check('css: no style element for an empty stylesheet', scopeCss('', 'cards-endpoint'), ''),
];

export const expanderChecks = (): Check[] => [...placeholderChecks(), ...eachChecks(), ...ifChecks(), ...expanderSafetyChecks(), ...attributeChecks(), ...cssChecks()];
