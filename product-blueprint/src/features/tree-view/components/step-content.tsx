import type { TreeNode } from '../model/build-tree-nodes';
import { readItems } from '../model/read-value';
import { ChipSections } from './chip-sections';
import { EffectBlock } from './effect-block';
import { ScreenPreview } from './screen-preview';
import { useTreeViewContext, type ChipTrigger } from './tree-view-context';

type StepContentProps = { node: TreeNode; trigger: ChipTrigger };

export const StepContent = ({ node, trigger }: StepContentProps) => {
  const { model } = useTreeViewContext();
  const { notes, effects } = model.config;
  const scope = model.nodeScope(node);
  const shownNotes = notes ? readItems(node.data, notes.list).filter(model.isOn) : [];
  const shownEffects = effects ? readItems(node.data, effects.list).filter(model.isOn) : [];
  return (
    <>
      <p>{model.text(node)}</p>
      {shownNotes.map((note, index) => {
        const condition = model.conditionOf(note);
        return (
          <p key={index} className="bp-note" data-feature={condition || undefined}>
            {notes ? model.renderText(notes.text, model.itemScope(scope, notes.list, note)) : ''}
          </p>
        );
      })}
      <ScreenPreview node={node} />
      <ChipSections scope={scope} trigger={trigger} />
      {effects && shownEffects.length > 0 && (
        <>
          <h4>{effects.title}</h4>
          {shownEffects.map((effect, index) => (
            <EffectBlock key={index} scope={model.itemScope(scope, effects.list, effect)} trigger={trigger} />
          ))}
        </>
      )}
    </>
  );
};
