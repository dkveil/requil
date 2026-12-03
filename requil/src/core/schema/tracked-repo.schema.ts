import { z } from '@shared/lib/zod-setup';

export const REPO_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,47}$/;

export const TrackedRepoSchema = z.object({
  id: z.string().regex(REPO_ID_PATTERN, 'a repository id is letters, digits, -, _, . (up to 48 characters)'),
  role: z.string().optional(),
  path: z.string().min(1).optional(),
  url: z.string().min(1).optional(),
  branch: z.string().min(1).optional(),
  mapped: z.string().min(1).optional(),
});
