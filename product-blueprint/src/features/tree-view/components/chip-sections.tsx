import type { TemplateScope } from '@core/template';
import { readItems } from '../model/read-value';
import { Chip } from './chip';
import { useTreeViewContext, type ChipTrigger } from './tree-view-context';

type ChipSectionsProps = { scope: TemplateScope; trigger: ChipTrigger };

export const ChipSections = ({ scope, trigger }: ChipSectionsProps) => {
  const { model } = useTreeViewContext();
  return model.config.chips.map((section, sectionIndex) => {
    const shown = readItems(scope.value, section.list).filter(model.isOn);
    if (!shown.length) return null;
    return [
      <h4 key={`${sectionIndex}:title`}>{section.title}</h4>,
      ...shown.map((item, index) => (
        <Chip key={`${sectionIndex}:${index}`} section={section} scope={model.itemScope(scope, section.list, item)} trigger={trigger} />
      )),
    ];
  });
};
