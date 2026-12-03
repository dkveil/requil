import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import type { KindDef } from '@core/model';
import { KINDS_DIR } from '@core/bundle';
import { KindDefSchema } from '@core/schema';

export const readKind = (dir: string, kind: string): KindDef => {
  const path = join(dir, KINDS_DIR, `${kind}.yaml`);
  if (!existsSync(path)) throw new Error(`Nieznany rodzaj „${kind}” (brak ${KINDS_DIR}/${kind}.yaml).`);
  const parsed = KindDefSchema.safeParse(parse(readFileSync(path, 'utf8')));
  if (!parsed.success) throw new Error(`${KINDS_DIR}/${kind}.yaml: ${parsed.error.issues.map((issue) => issue.message).join('; ')}`);
  return parsed.data;
};
