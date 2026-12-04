import { pathToFileURL } from 'node:url';
import { relative, isAbsolute } from 'node:path';
import { build } from 'vite';
import { toolAliases } from './run-ts.mjs';

const IMPORT_META_URL = 'import.meta.url';

const isInside = (root, file) => {
  const rel = relative(root, file);
  return !!rel && !rel.startsWith('..') && !isAbsolute(rel);
};

const pinImportMetaUrl = (sourceRoot) => ({
  name: 'requil-pin-import-meta-url',
  transform: (code, id) => {
    if (!code.includes(IMPORT_META_URL) || !isInside(sourceRoot, id)) return null;
    return { code: code.replaceAll(IMPORT_META_URL, JSON.stringify(pathToFileURL(id).href)), map: null };
  },
});

export const buildCliBundle = async (toolRoot, entry, sourceRoot) => {
  const result = await build({
    configFile: false,
    root: toolRoot,
    logLevel: 'silent',
    resolve: { alias: toolAliases() },
    plugins: [pinImportMetaUrl(sourceRoot)],
    build: {
      ssr: entry,
      write: false,
      minify: false,
      sourcemap: false,
      reportCompressedSize: false,
      rolldownOptions: { output: { format: 'esm', codeSplitting: false } },
    },
  });
  const outputs = Array.isArray(result) ? result : [result];
  const chunk = outputs.flatMap((output) => output.output ?? []).find((item) => item.type === 'chunk' && item.isEntry);
  if (!chunk) throw new Error('requil: the CLI bundle has no entry chunk');
  return chunk.code;
};
