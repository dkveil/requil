import { fileURLToPath } from 'node:url';
import { runTypeScript } from '../../bin/run-ts.mjs';

const suite = fileURLToPath(new URL('./concepts-test.ts', import.meta.url));

runTypeScript(suite, process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
