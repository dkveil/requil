import { fileURLToPath } from 'node:url';
import { runTypeScript } from './run-ts.mjs';

const cliEntry = fileURLToPath(new URL('../src/cli/main.ts', import.meta.url));

runTypeScript(cliEntry, process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
