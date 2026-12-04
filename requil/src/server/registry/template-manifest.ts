import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { z } from '../../shared/lib/zod-setup';

export const TEMPLATE_MANIFEST_FILE = 'template.yaml';

const TEMPLATE_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
const SEMVER_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

const IdListSchema = z.array(z.string().min(1));

const TemplateContentsSchema = z.strictObject({
  kinds: IdListSchema,
  views: IdListSchema,
  switches: z.boolean(),
  details: z.boolean(),
  plugins: IdListSchema,
  sample_entities: z.number().int().min(0),
});

const PackContentsSchema = z.strictObject({
  kinds: IdListSchema,
  cards: IdListSchema,
  views: IdListSchema,
  details: z.boolean(),
  plugins: IdListSchema,
  sample_entities: z.number().int().min(0),
});

const PackRequiresSchema = z.strictObject({ kinds: IdListSchema });

const COMMON_FIELDS = {
  schema: z.literal(1),
  id: z.string().regex(TEMPLATE_ID_PATTERN),
  name: z.string().min(1),
  description: z.string().min(1),
  version: z.string().regex(SEMVER_PATTERN),
  requil: z.string().min(1),
  tags: z.array(z.string().min(1)),
  license: z.string().min(1),
};

const ProjectTemplateManifestSchema = z.strictObject({ ...COMMON_FIELDS, type: z.literal('project'), contents: TemplateContentsSchema });

const CardTemplateManifestSchema = z.strictObject({ ...COMMON_FIELDS, type: z.literal('card') });

const PackManifestSchema = z.strictObject({ ...COMMON_FIELDS, type: z.literal('pack'), contents: PackContentsSchema, requires: PackRequiresSchema, includes: z.array(z.string().regex(TEMPLATE_ID_PATTERN)).default([]) });

export const TemplateManifestSchema = z.discriminatedUnion('type', [ProjectTemplateManifestSchema, CardTemplateManifestSchema, PackManifestSchema]);

export type TemplateManifest = z.infer<typeof TemplateManifestSchema>;

export type PackManifest = z.infer<typeof PackManifestSchema>;

export type TemplateManifestResult = { manifest: TemplateManifest; error: null } | { manifest: null; error: string };

export const parseTemplateManifest = (dir: string): TemplateManifestResult => {
  const file = path.join(dir, TEMPLATE_MANIFEST_FILE);
  if (!fs.existsSync(file)) return { manifest: null, error: `${TEMPLATE_MANIFEST_FILE} is missing` };
  try {
    const parsed = TemplateManifestSchema.safeParse(parse(fs.readFileSync(file, 'utf8')) ?? {});
    if (!parsed.success) return { manifest: null, error: parsed.error.message };
    return { manifest: parsed.data, error: null };
  } catch (error) {
    return { manifest: null, error: String(error) };
  }
};

export const readTemplateManifest = (dir: string): TemplateManifest | null => parseTemplateManifest(dir).manifest;

export const readPackManifest = (dir: string): PackManifest | null => {
  const manifest = readTemplateManifest(dir);
  return manifest?.type === 'pack' ? manifest : null;
};
