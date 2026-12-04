import { fileURLToPath } from 'node:url';
import { runTypeScript } from '../../bin/run-ts.mjs';
import { localProjectDir, skipWithoutLocalFixtures } from '../support/paths.mjs';
import { startToolServer } from '../support/tool-server.mjs';

const suite = fileURLToPath(new URL('./editor-test.ts', import.meta.url));
const LOCAL_FIXTURES = [localProjectDir('product-model')];

if (skipWithoutLocalFixtures(LOCAL_FIXTURES)) process.exit(0);

const run = async () => {
  const server = await startToolServer();
  try {
    return await runTypeScript(suite, [server.registry, server.url]);
  } finally {
    await server.close();
  }
};

run().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
