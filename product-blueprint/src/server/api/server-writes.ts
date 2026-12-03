import path from 'node:path';

const RECENT_WRITE_MS = 1500;

const recentWrites = new Map<string, number>();

const fileKey = (file: string) => {
  const resolved = path.resolve(file);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
};

const forgetExpired = (now: number) => {
  for (const [file, writtenAt] of recentWrites) if (now - writtenAt > RECENT_WRITE_MS) recentWrites.delete(file);
};

export const markServerWrite = (files: string[]) => {
  const now = Date.now();
  for (const file of files) recentWrites.set(fileKey(file), now);
};

export const wasWrittenByServer = (file: string) => {
  forgetExpired(Date.now());
  return recentWrites.has(fileKey(file));
};
