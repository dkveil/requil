import { fileURLToPath } from 'node:url';

import { runTypeScript } from '../../bin/run-ts.mjs';

const entry = fileURLToPath(new URL('./engine-test.ts', import.meta.url));

runTypeScript(entry, process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
