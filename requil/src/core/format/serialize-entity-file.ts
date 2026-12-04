import type { EntityData, KindDef } from '@core/model';
import { joinBodyFile, splitBodyField } from './body-field';
import { joinFile } from './front-matter';
import { canMoveGroup, groupSections, groupSectionsInDataOrder, renderSection } from './sections';
import { stringifyYaml } from './yaml-style';

export const serializeEntityFile = (data: EntityData, kind: KindDef, notes?: string) => {
  if (kind.body) {
    const { front, value } = splitBodyField(data, kind.body);
    return joinBodyFile(stringifyYaml(front), value);
  }
  const groups = new Map(groupSections(kind).map((group) => [group.root, group]));
  const frontData: EntityData = {};
  const sectionBlocks: string[] = [];
  for (const [key, value] of Object.entries(data)) {
    const group = groups.get(key);
    if (!group || !canMoveGroup(group, value)) {
      frontData[key] = value;
      continue;
    }
    frontData[key] = null;
    for (const [section, item] of groupSectionsInDataOrder(group, value)) sectionBlocks.push(renderSection(section, item));
  }
  return joinFile(stringifyYaml(frontData), [notes ?? '', ...sectionBlocks]);
};
