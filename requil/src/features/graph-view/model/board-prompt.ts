import type { Bundle, ViewDef } from '@core/model';

export const boardPrompt = (bundle: Bundle, view: ViewDef, kinds: string[]) => {
  const names = kinds.map((kind) => `${bundle.kinds[kind]?.plural ?? bundle.kinds[kind]?.name ?? kind} (\`${kind}\`)`).join(', ');
  const file = `views/${view.id}.yaml`;
  return [
    `Fill the board “${view.name}” of the Requil project in \`${bundle.root}\` (view file \`${file}\`).`,
    '',
    `1. Read \`INDEX.md\` in that directory first, then \`FORMAT.md\` and \`index/format/<kind>.md\` for the kinds you write.`,
    `2. With the requil-edit skill, add or complete entities of the kinds this board shows: ${names}. Fill their reference fields, so the board draws them as cards linked by edges.`,
    `3. If the board needs another kind or edge, change \`${file}\` with the requil-views skill.`,
    `4. Finish with \`requil check ${bundle.root}\`: 0 errors and 0 warnings.`,
    '',
  ].join('\n');
};
