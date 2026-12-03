const LIB_URL = '/src/shared/lib/html-card/index.ts';

const CASES = [
  { label: 'script elements are removed', html: '<p>a</p><script>window.x = 1</script>', present: ['<p>a</p>'], absent: ['<script', 'window.x'] },
  { label: 'on* attributes are removed', html: '<b class="k" onclick="x()" ONMOUSEOVER="y()">t</b>', present: ['<b class="k">t</b>'], absent: ['onclick', 'onmouseover'] },
  {
    label: 'javascript: links lose href, https links keep it',
    html: '<a href="javascript:alert(1)">a</a><a href=" JAVASCRIPT:alert(1)">b</a><a href="java&#x09;script:alert(1)">c</a><a href="https://example.com/">d</a>',
    present: ['href="https://example.com/"', 'rel="noopener noreferrer"'],
    absent: ['javascript', 'alert'],
  },
  {
    label: 'iframe, object, embed, link, meta, form controls, svg, template, base are removed',
    html: '<iframe src="https://x"></iframe><object data="x"></object><embed src="x"><link rel="stylesheet" href="x"><meta http-equiv="refresh" content="0"><form><input><button>b</button><select><option>o</option></select><textarea></textarea></form><svg onload="x()"><circle/></svg><template><p>t</p></template><base href="https://x/"><p>kept</p>',
    present: ['<p>kept</p>'],
    absent: ['<iframe', '<object', '<embed', '<link', '<meta', '<form', '<input', '<button', '<select', '<textarea', '<svg', '<template', '<base'],
  },
  { label: 'remote images are removed, inline data:image pictures stay', html: '<img src="https://x/p.png"><img alt="i" src="data:image/gif;base64,R0lGOD">', present: ['src="data:image/gif;base64,R0lGOD"'], absent: ['https://x/p.png'] },
  { label: 'style attributes with expression(), javascript: or remote url() are removed', html: '<i style="width:expression(alert(1))">1</i><i style="background:url(javascript:x)">2</i><i style="background:url(https://x/y.png)">3</i><i style="color:red">4</i>', present: ['<i>1</i>', '<i>2</i>', '<i>3</i>', 'style="color:red"'], absent: ['expression', 'javascript', 'https://x'] },
  { label: 'id and data-bp-* attributes are removed, data-* and aria-* stay', html: '<div id="bp-edges" data-bp-canvas-item="" data-kind="k" aria-label="l" role="note">x</div>', present: ['data-kind="k"', 'aria-label="l"', 'role="note"'], absent: ['id=', 'data-bp-'] },
  { label: 'tables keep their spans', html: '<table><tr><td colspan="2" rowspan="1">c</td></tr></table>', present: ['<td colspan="2" rowspan="1">c</td>'], absent: [] },
  { label: '@import and remote url() are stripped from the template CSS', html: '<style>@import url("https://evil.example/x.css");\n.a{color:red}\n.b{background:url(https://evil.example/b.png)}</style><p>x</p>', css: true, present: ['.a{color:red}', 'background:none'], absent: ['@import', 'evil.example'] },
  { label: 'a style element anywhere in the template is collected, not rendered', html: '<div><style>.inner{color:red}</style><p>x</p></div>', present: ['<div><p>x</p></div>'], absent: ['<style'] },
];

const runCases = async (page) =>
  page.evaluate(
    async ({ libUrl, cases }) => {
      const lib = await import(libUrl);
      const adapter = { fill: (_scope, text) => text, items: () => [], isPresent: () => true };
      return cases.map((html) => {
        const template = lib.parseCardTemplate(html);
        return { html: lib.expandCardTemplate(template.nodes, null, adapter), css: template.css };
      });
    },
    { libUrl: LIB_URL, cases: CASES.map((testCase) => testCase.html) },
  );

export const sanitizerChecks = async (page) => {
  const results = await runCases(page);
  return CASES.map((testCase, index) => {
    const result = results[index] ?? { html: '', css: '' };
    const output = testCase.css ? result.css : result.html;
    const missing = testCase.present.filter((part) => !output.includes(part));
    const found = testCase.absent.filter((part) => output.toLowerCase().includes(part.toLowerCase()));
    const leaked = testCase.css ? [] : ['<style', '@import'].filter((part) => result.html.includes(part));
    return {
      label: `sanitizer (browser): ${testCase.label}`,
      ok: !missing.length && !found.length && !leaked.length,
      detail: `missing ${JSON.stringify(missing)}, found ${JSON.stringify([...found, ...leaked])} in ${JSON.stringify(output)}`,
    };
  });
};
