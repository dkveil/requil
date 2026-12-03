export const installPageHelpers = (prefix) => {
  const TRANSIENT_CLASSES = ['lit', 'dragging', 'panning'];
  const KEPT_ATTRIBUTES = ['role', 'type', 'title', 'value', 'text-anchor', 'for', 'name'];
  const GEOMETRY_ATTRIBUTES = ['d', 'cx', 'cy', 'r', 'x', 'y', 'width', 'height', 'rx', 'ry', 'x1', 'x2', 'y1', 'y2', 'points'];
  const GEOMETRY_STYLES = ['left', 'top', 'width', 'height'];
  const CONTENT_STYLES = ['--app', 'background-color', 'padding-left'];
  const KEY_DATA = ['id', 'node', 'heading', 'group', 'focus', 'option', 'migFilter', 'tab', 'mode', 'field', 'feature'];
  const IGNORED_DATA_PREFIX = 'data-bp-';
  const CHROME_PARTS = ['#model-layer', '#flows-layer', '#migration-layer', '#flow-index', '#node-detail', '#details', '#features', '#features-toggle', '#bar', '#auto-layout'];
  const WORLD_BLOCKERS = '.table, .node, .step, .thumb, .apps, h1, [data-table], [data-decision]';
  const SPOT_STEP_PX = 40;
  const SPOT_MARGIN_TOP_PX = 60;
  const SPOT_MARGIN_PX = 20;
  const ROUNDING = 100;

  const collapse = (text) => String(text ?? '').replace(/\s+/g, ' ').trim();
  const strip = (name) => (prefix && name.startsWith(prefix) ? name.slice(prefix.length) : name);

  const prefixSelector = (selector) => {
    if (!prefix) return selector;
    let output = '';
    let depth = 0;
    let quote = '';
    for (let index = 0; index < selector.length; index += 1) {
      const char = selector[index];
      if (quote) {
        output += char;
        if (char === quote) quote = '';
        continue;
      }
      if (char === '"' || char === "'") quote = char;
      if (char === '[') depth += 1;
      if (char === ']') depth -= 1;
      output += char;
      if (!depth && (char === '.' || char === '#') && /[a-zA-Z_]/.test(selector[index + 1] ?? '')) output += prefix;
    }
    return output;
  };

  const q = (selector, root = document) => root.querySelector(prefixSelector(selector));
  const qa = (selector, root = document) => [...root.querySelectorAll(prefixSelector(selector))];
  const hasClass = (element, name) => element.classList.contains(`${prefix}${name}`);

  const classesOf = (element) =>
    [...element.classList]
      .filter((name) => !prefix || name.startsWith(prefix))
      .map(strip)
      .filter((name) => !TRANSIENT_CLASSES.includes(name))
      .sort();

  const toNumber = (value) => {
    const parsed = parseFloat(value);
    return Number.isFinite(parsed) ? Math.round(parsed * ROUNDING) / ROUNDING : value;
  };

  const keyOf = (element) => {
    const data = element.dataset;
    if (!data) return null;
    if (data.from != null && data.to != null) return `${data.from}>${data.to}`;
    const name = KEY_DATA.find((item) => data[item] != null);
    return name ? `${name}:${data[name]}` : null;
  };

  const readAttributes = (element, output, geometry) => {
    const attributes = {};
    const isSvg = element instanceof SVGElement;
    for (const { name, value } of element.attributes) {
      if (name.startsWith(IGNORED_DATA_PREFIX)) continue;
      if (isSvg && GEOMETRY_ATTRIBUTES.includes(name)) {
        geometry[name] = name === 'd' || name === 'points' ? collapse(value) : toNumber(value);
        continue;
      }
      if (name.startsWith('data-') || name.startsWith('aria-') || KEPT_ATTRIBUTES.includes(name)) attributes[name] = collapse(value);
    }
    if (Object.keys(attributes).length) output.a = attributes;
  };

  const readStyles = (element, output, geometry) => {
    const style = element.style;
    if (!style) return;
    for (const name of GEOMETRY_STYLES) {
      const value = style.getPropertyValue(name);
      if (value) geometry[name] = toNumber(value);
    }
    const styles = {};
    for (const name of CONTENT_STYLES) {
      const value = style.getPropertyValue(name);
      if (value) styles[name] = collapse(value).toLowerCase();
    }
    if (Object.keys(styles).length) output.s = styles;
    if ((geometry.left != null || geometry.top != null) && element instanceof HTMLElement) {
      geometry.w = element.offsetWidth;
      geometry.h = element.offsetHeight;
    }
  };

  const readFlags = (element) => {
    const flags = {};
    if (element.hidden) flags.hidden = true;
    if (element instanceof HTMLInputElement) {
      flags.checked = element.checked;
      flags.disabled = element.disabled;
    }
    if (element instanceof HTMLDetailsElement) flags.open = element.open;
    return flags;
  };

  const readChildren = (element) => {
    const children = [];
    const isClosedDetails = element instanceof HTMLDetailsElement && !element.open;
    let text = '';
    const flush = () => {
      const value = collapse(text);
      if (value) children.push(value);
      text = '';
    };
    for (const child of element.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        text += child.textContent;
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      if (isClosedDetails && child.tagName !== 'SUMMARY') continue;
      flush();
      children.push(serialize(child));
    }
    flush();
    return children;
  };

  const serialize = (element) => {
    if (!element) return null;
    const output = { t: element.tagName.toLowerCase() };
    const key = keyOf(element);
    if (key) output.key = key;
    if (element.id) output.id = strip(element.id);
    const classes = classesOf(element);
    if (classes.length) output.c = classes.join(' ');
    const geometry = {};
    readAttributes(element, output, geometry);
    readStyles(element, output, geometry);
    if (Object.keys(geometry).length) output.geo = geometry;
    const flags = readFlags(element);
    if (Object.keys(flags).length) output.p = flags;
    if (element.hidden) return output;
    const children = readChildren(element);
    if (children.length) output.k = children;
    return output;
  };

  const chrome = () => ({
    tabs: qa('#tabs [data-tab]').map((button) => ({ key: `tab:${button.dataset.tab}`, selected: button.getAttribute('aria-selected'), text: collapse(button.textContent) })),
    hidden: Object.fromEntries(CHROME_PARTS.map((selector) => {
      const element = q(selector);
      return [selector, element ? element.hidden : true];
    })),
    body: classesOf(document.body).join(' '),
  });

  const centerOf = (element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };

  const isInWindow = (element) => {
    const { x, y } = centerOf(element);
    return x >= 0 && y >= 0 && x <= innerWidth && y <= innerHeight;
  };

  const hitPoint = (element) => {
    const rect = element.getBoundingClientRect();
    const fractions = [0.5, 0.3, 0.7, 0.15, 0.85];
    for (const fy of fractions) {
      for (const fx of fractions) {
        const x = rect.left + rect.width * fx;
        const y = rect.top + rect.height * fy;
        if (x < 1 || y < 1 || x > innerWidth - 1 || y > innerHeight - 1) continue;
        const hit = document.elementFromPoint(x, y);
        if (hit && (hit === element || element.contains(hit))) return { x, y };
      }
    }
    return null;
  };

  const freeSpot = () => {
    const viewport = q('#viewport');
    if (!viewport) return null;
    const blockers = prefixSelector(WORLD_BLOCKERS);
    const middle = { x: innerWidth / 2, y: innerHeight / 2 };
    let best = null;
    for (let y = SPOT_MARGIN_TOP_PX; y < innerHeight - SPOT_MARGIN_PX; y += SPOT_STEP_PX) {
      for (let x = SPOT_MARGIN_PX; x < innerWidth - SPOT_MARGIN_PX; x += SPOT_STEP_PX) {
        const hit = document.elementFromPoint(x, y);
        if (!hit || !viewport.contains(hit) || hit.closest(blockers)) continue;
        const distance = Math.hypot(x - middle.x, y - middle.y);
        if (!best || distance < best.distance) best = { x, y, distance };
      }
    }
    return best;
  };

  const locate = (selector) => {
    const element = q(selector);
    if (!element) return { found: false };
    return { found: true, hit: hitPoint(element), center: centerOf(element), spot: freeSpot() };
  };

  const overlapPairs = (selector) => {
    const boxes = qa(selector)
      .filter((element) => element.offsetParent !== null)
      .map((element) => ({ id: element.dataset.node || element.dataset.id, l: element.offsetLeft, t: element.offsetTop, r: element.offsetLeft + element.offsetWidth, b: element.offsetTop + element.offsetHeight }));
    const pairs = [];
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const [a, b] = [boxes[i], boxes[j]];
        if (a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b) pairs.push(`${a.id}/${b.id}`);
      }
    }
    return pairs;
  };

  const click = (selector) => {
    const element = q(selector);
    if (!element) return false;
    element.click();
    return true;
  };

  window.__parity = { prefix, collapse, prefixSelector, q, qa, hasClass, classesOf, serialize, chrome, isInWindow, hitPoint, freeSpot, locate, overlapPairs, click };
};

export const pageHelpersScript = (prefix) => `(${installPageHelpers.toString()})(${JSON.stringify(prefix)});`;
