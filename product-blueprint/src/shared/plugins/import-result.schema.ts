import { ENTITY_ID_PATTERN } from '@core/bundle';
import type { Finding, ImportResult } from '@core/model';
import { z } from '@shared/lib/zod-setup';

const EntityIdSchema = z.string().regex(ENTITY_ID_PATTERN, 'id: letters, digits, -, _, ., up to 96 characters');

const KindIdSchema = z.string().min(1);

const EvidenceSchema = z
  .object({ file: z.string().min(1).optional(), commit: z.string().min(1).optional(), endpoint: z.string().min(1).optional(), note: z.string().optional() })
  .strict()
  .refine((entry) => !!entry.file || !!entry.commit || !!entry.endpoint, { message: 'an evidence entry needs file, commit or endpoint' });

const ImportedDataSchema = z.looseObject({
  state: z.literal('built'),
  evidence: z.array(EvidenceSchema).min(1),
});

const ImportedBuiltEntitySchema = z.object({ kind: KindIdSchema, id: EntityIdSchema, data: ImportedDataSchema });

const ImportMissingSchema = z.object({ kind: KindIdSchema, id: EntityIdSchema, reason: z.string().optional() });

const FindingSchema = z.custom<Finding>(
  (value) => typeof value === 'object' && value != null && 'level' in value && 'code' in value && 'message' in value,
  { message: 'a finding needs { level, code, message }' },
);

export const ImportResultSchema = z.object({
  entities: z.array(ImportedBuiltEntitySchema),
  missing: z.array(ImportMissingSchema).default([]),
  findings: z.array(FindingSchema).default([]),
});

export const parseImportResult = (value: unknown): { result: ImportResult; error: null } | { result: null; error: string } => {
  const parsed = ImportResultSchema.safeParse(value);
  if (!parsed.success) return { result: null, error: parsed.error.issues.map((issue) => `${issue.path.map(String).join('.') || 'result'}: ${issue.message}`).join('; ') };
  return { result: parsed.data, error: null };
};
