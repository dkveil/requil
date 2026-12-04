import { z } from '@shared/lib/zod-setup';

export const VIEW_TAB_GROUP_MAX_LENGTH = 40;

export const TabGroupSchema = z
  .string()
  .refine((value) => value.trim().length > 0, 'a tab group needs a name')
  .refine((value) => value.trim().length <= VIEW_TAB_GROUP_MAX_LENGTH, `a tab group name has at most ${VIEW_TAB_GROUP_MAX_LENGTH} characters`);
