import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchBrowser } from './browser.mjs';
import { BUNDLE_ROOT } from './paths.mjs';

const PARITY_DOCS_DIR = join(BUNDLE_ROOT, 'docs/parity');

const CHANNEL_TOLERANCE = 8;
const TAB_BAR = { right: 450, bottom: 52 };

const toDataUrl = (file) => `data:image/png;base64,${readFileSync(file).toString('base64')}`;

const comparePair = (page, reference, tool) =>
  page.evaluate(
    async ({ reference, tool, tolerance, tabBar }) => {
      const load = async (url) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height);
      };
      const [left, right] = await Promise.all([load(reference), load(tool)]);
      if (left.width !== right.width || left.height !== right.height) return { sizeMismatch: true };
      let different = 0;
      let outsideTabBar = 0;
      const outsideBox = { left: left.width, top: left.height, right: 0, bottom: 0 };
      const box = { left: left.width, top: left.height, right: 0, bottom: 0 };
      for (let index = 0; index < left.data.length; index += 4) {
        const delta = Math.max(Math.abs(left.data[index] - right.data[index]), Math.abs(left.data[index + 1] - right.data[index + 1]), Math.abs(left.data[index + 2] - right.data[index + 2]));
        if (delta <= tolerance) continue;
        different += 1;
        const pixel = index / 4;
        const x = pixel % left.width;
        const y = Math.floor(pixel / left.width);
        box.left = Math.min(box.left, x);
        box.top = Math.min(box.top, y);
        box.right = Math.max(box.right, x);
        box.bottom = Math.max(box.bottom, y);
        if (x <= tabBar.right && y <= tabBar.bottom) continue;
        outsideTabBar += 1;
        outsideBox.left = Math.min(outsideBox.left, x);
        outsideBox.top = Math.min(outsideBox.top, y);
        outsideBox.right = Math.max(outsideBox.right, x);
        outsideBox.bottom = Math.max(outsideBox.bottom, y);
      }
      return { width: left.width, height: left.height, different, share: different / (left.width * left.height), box: different ? box : null, outsideTabBar, outsideBox: outsideTabBar ? outsideBox : null };
    },
    { reference, tool, tolerance: CHANNEL_TOLERANCE, tabBar: TAB_BAR },
  );

const main = async () => {
  const referenceDir = join(PARITY_DOCS_DIR, 'reference');
  const toolDir = join(PARITY_DOCS_DIR, 'tool');
  const names = readdirSync(referenceDir).filter((name) => name.endsWith('.png'));
  const { browser } = await launchBrowser();
  const page = await browser.newPage();
  const rows = [];
  for (const name of names) {
    const result = await comparePair(page, toDataUrl(join(referenceDir, name)), toDataUrl(join(toolDir, name)));
    rows.push({ name, ...result });
    console.log(name, JSON.stringify(result));
  }
  await browser.close();
  writeFileSync(join(PARITY_DOCS_DIR, 'pixel-diff.json'), `${JSON.stringify(rows, null, 2)}\n`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
