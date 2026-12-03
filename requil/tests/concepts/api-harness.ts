import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { handleApiRequest } from '@server/api/runtime';
import { registryAt } from '@server/registry';

const LOCALHOST = '127.0.0.1';
const JSON_HEADERS = { 'content-type': 'application/json' };

export type Reply = { status: number; body: { id?: string; text?: string; error?: string } };

export const call = async (url: string, method: string, body?: unknown, headers: Record<string, string> = JSON_HEADERS): Promise<Reply> => {
  const response = await fetch(url, body == null ? { method } : { method, headers, body: JSON.stringify(body) });
  return { status: response.status, body: await response.json() };
};

export const withApi = async <T>(dir: string, run: (base: string) => Promise<T>): Promise<T> => {
  const registryDir = mkdtempSync(join(tmpdir(), 'blueprint-concepts-registry-'));
  const registryPath = join(registryDir, 'registry.yaml');
  writeFileSync(registryPath, `projects:\n  - path: ${dir.replaceAll('\\', '/')}\n`, 'utf8');
  const host = { toolRoot: process.cwd(), registry: registryAt(registryPath), refreshWatchRoots: () => {} };
  const server = createServer((request, response) => void handleApiRequest(host, request, response));
  await new Promise<void>((resolve) => server.listen(0, LOCALHOST, resolve));
  const { port } = server.address() as AddressInfo;
  try {
    return await run(`http://${LOCALHOST}:${port}/api/projects`);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    rmSync(registryDir, { recursive: true, force: true });
  }
};
