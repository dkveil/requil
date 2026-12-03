const CONCEPT_KEY_PREFIX = 'concept:';
const GROUP_KEY_SEPARATOR = '/';

export const LOOSE_SCOPE = '';

export const conceptKey = (conceptId: string) => `${CONCEPT_KEY_PREFIX}${conceptId}`;

export const groupKey = (scope: string, groupName: string) => `${scope}${GROUP_KEY_SEPARATOR}${groupName}`;
