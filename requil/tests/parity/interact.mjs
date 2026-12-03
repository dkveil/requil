const PAN_STEPS = 6;
const PARK_POINT = { x: 2, y: 2 };

export const waitFrames = (page, frames) =>
  page.evaluate((count) => new Promise((resolve) => {
    let left = count;
    const tick = () => {
      left -= 1;
      if (left <= 0) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), frames);

export const inPage = (side, extractor, argument) => side.page.evaluate(extractor, argument);

export const clickDom = async (side, selector) => {
  const found = await side.page.evaluate((target) => window.__parity.click(target), selector);
  if (found) await side.settle();
  return found;
};

const locate = (side, selector) => side.page.evaluate((target) => window.__parity.locate(target), selector);

const panWithWheel = async (side, { center, spot }) => {
  await side.page.mouse.move(spot.x, spot.y);
  await side.page.mouse.wheel(center.x - spot.x, center.y - spot.y);
  await side.settle();
};

const panWithDrag = async (side, { center, spot }) => {
  const { mouse } = side.page;
  await mouse.move(spot.x, spot.y);
  await mouse.down();
  await mouse.move(spot.x - (center.x - spot.x), spot.y - (center.y - spot.y), { steps: PAN_STEPS });
  await mouse.up();
  await side.settle();
};

export const clickWorld = async (side, selector) => {
  let found = await locate(side, selector);
  if (!found.found) return false;
  for (const pan of [panWithWheel, panWithDrag]) {
    if (found.hit || !found.spot) break;
    await pan(side, found);
    found = await locate(side, selector);
  }
  if (!found.hit) return false;
  await side.page.mouse.click(found.hit.x, found.hit.y);
  await side.page.mouse.move(PARK_POINT.x, PARK_POINT.y);
  await side.settle();
  return true;
};
