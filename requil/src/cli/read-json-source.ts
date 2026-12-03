import { readFileSync } from 'node:fs';

const SCRIPT_PATTERN = (id: string) =>
  new RegExp(`<script\\b[^>]*\\bid=["']${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>([\\s\\S]*?)</script>`);

export const readJsonText = (source: string) => {
  const hash = source.lastIndexOf('#');
  if (hash < 0) return readFileSync(source, 'utf8');
  const file = source.slice(0, hash);
  const id = source.slice(hash + 1);
  const match = SCRIPT_PATTERN(id).exec(readFileSync(file, 'utf8'));
  if (!match?.[1]) throw new Error(`W ${file} nie ma <script id="${id}">.`);
  return match[1];
};

export const readJsonSource = (source: string): unknown => JSON.parse(readJsonText(source));
