import { fileURLToPath } from 'node:url';

import { runTypeScript } from '../../bin/run-ts.mjs';
import { localProjectDir, REFERENCE_HTML, skipWithoutLocalFixtures } from '../support/paths.mjs';

const entry = fileURLToPath(new URL('./engine-test.ts', import.meta.url));
const LOCAL_FIXTURES = [REFERENCE_HTML, localProjectDir('reference-project')];

if (skipWithoutLocalFixtures(LOCAL_FIXTURES)) process.exit(0);

runTypeScript(entry, process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
