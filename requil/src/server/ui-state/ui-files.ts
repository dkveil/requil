import fs from 'node:fs';
import path from 'node:path';
import { UI_DIR } from '@core/bundle';
import type { LayoutState, UiState } from '@core/model';
import type { ZodType } from '@shared/lib/zod-setup';
import { LayoutFileSchema, UiStateFileSchema } from './ui-state.schema';

const UI_FILES = { state: 'state.json', layout: 'layout.json' } as const;

export type UiFileKind = keyof typeof UI_FILES;

const JSON_INDENT_SPACES = 2;

const uiFilePath = (projectDir: string, kind: UiFileKind) => path.join(projectDir, UI_DIR, UI_FILES[kind]);

const readJsonFile = <T>(file: string, schema: ZodType<T>, fallback: T): T => {
  if (!fs.existsSync(file)) return fallback;
  try {
    const parsed = schema.safeParse(JSON.parse(fs.readFileSync(file, 'utf8')));
    return parsed.success ? parsed.data : fallback;
  } catch (error) {
    return fallback;
  }
};

export const readUiState = (projectDir: string): Partial<UiState> =>
  readJsonFile<Partial<UiState>>(uiFilePath(projectDir, 'state'), UiStateFileSchema, {});

export const readLayout = (projectDir: string): LayoutState => readJsonFile<LayoutState>(uiFilePath(projectDir, 'layout'), LayoutFileSchema, {});

export const UI_FILE_SCHEMAS: Record<UiFileKind, ZodType<unknown>> = { state: UiStateFileSchema, layout: LayoutFileSchema };

export const writeUiFile = (projectDir: string, kind: UiFileKind, data: unknown) => {
  const file = uiFilePath(projectDir, kind);
  const temporary = `${file}.${process.pid}.tmp`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  try {
    fs.writeFileSync(temporary, `${JSON.stringify(data, null, JSON_INDENT_SPACES)}\n`);
    fs.renameSync(temporary, file);
  } catch (error) {
    fs.rmSync(temporary, { force: true });
    throw error;
  }
};

export const isUiFileKind = (value: string): value is UiFileKind => Object.hasOwn(UI_FILES, value);
