import { REPO_CHANGE_STATUSES } from '@core/model';
import { z } from '@shared/lib/zod-setup';
import { RegistryEntrySchema } from './project-api.schema';

const RepoInfoSchema = z.object({
  isRepo: z.literal(true),
  branch: z.string().nullable(),
  upstream: z.string().nullable(),
  remoteUrl: z.string().nullable(),
  ahead: z.number(),
  behind: z.number(),
  changed: z.array(z.object({ path: z.string(), status: z.enum(REPO_CHANGE_STATUSES) })),
  changedTotal: z.number(),
  lastCommit: z.object({ hash: z.string(), subject: z.string(), date: z.string() }).nullable(),
  fetchError: z.string().optional(),
});

export const RepoStatusSchema = z.discriminatedUnion('isRepo', [z.object({ isRepo: z.literal(false) }), RepoInfoSchema]);

export const CreatedFromRepositorySchema = z.object({ projects: z.array(RegistryEntrySchema), errors: z.array(z.string()) });
