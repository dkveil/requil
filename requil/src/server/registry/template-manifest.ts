import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { z } from '../../shared/lib/zod-setup';

export const TEMPLATE_MANIFEST_FILE = 'template.yaml';
const TEMPLATE_TYPES = ['project', 'card'] as const;

const TEMPLATE_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
const SEMVER_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

const TemplateContentsSchema = z.strictObject({
  kinds: z.array(z.string().min(1)),
  views: z.array(z.string().min(1)),
  switches: z.boolean(),
  details: z.boolean(),
  plugins: z.array(z.string().min(1)),
  sample_entities: z.number().int().min(0),
});

export const TemplateManifestSchema = z
  .strictObject({
    schema: z.literal(1),
    id: z.string().regex(TEMPLATE_ID_PATTERN),
    type: z.enum(TEMPLATE_TYPES),
    name: z.string().min(1),
    description: z.string().min(1),
    version: z.string().regex(SEMVER_PATTERN),
    requil: z.string().min(1),
    tags: z.array(z.string().min(1)),
    license: z.string().min(1),
    contents: TemplateContentsSchema.optional(),
  })
  .refine((manifest) => (manifest.type === 'project') === Boolean(manifest.contents), {
    message: 'contents is required for a project template and not allowed for a card template',
    path: ['contents'],
  });

export type TemplateManifest = z.infer<typeof TemplateManifestSchema>;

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
