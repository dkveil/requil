import { fileURLToPath } from 'node:url';
import { runTypeScript } from '../../bin/run-ts.mjs';
import { localProjectDir, skipWithoutLocalFixtures } from '../support/paths.mjs';

const suite = fileURLToPath(new URL('./index-test.ts', import.meta.url));
const LOCAL_FIXTURES = [localProjectDir('reference-project'), localProjectDir('product-model')];

if (skipWithoutLocalFixtures(LOCAL_FIXTURES)) process.exit(0);

runTypeScript(suite, process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
