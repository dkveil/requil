import { fileURLToPath } from 'node:url';
import { loadCachedMain } from './cli-cache.mjs';
import { createLazyRuntime, runTypeScript, TOOL_ROOT } from './run-ts.mjs';

const cliEntry = fileURLToPath(new URL('../src/cli/main.ts', import.meta.url));
const args = process.argv.slice(2);

const runCached = async (main) => {
  const { runtime, close } = createLazyRuntime();
  try {
    return (await main(args, runtime)) ?? 0;
  } finally {
    await close();
  }
};

const run = async () => {
  const main = await loadCachedMain(TOOL_ROOT, cliEntry);
  return main ? runCached(main) : runTypeScript(cliEntry, args);
};

run().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
